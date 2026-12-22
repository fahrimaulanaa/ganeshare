begin;
-- Existing bookings keep their original total, including QR images already downloaded.
alter table public.group_bookings add column base_amount integer;
-- NULL identifies legacy bookings. No UPDATE to closed bookings.
grant select(base_amount) on public.group_bookings to authenticated;

create table ganeshare_private.payment_intents(
 booking_id uuid primary key references public.group_bookings(id) on delete cascade,
 total integer not null, opened_at timestamptz not null, closed_at timestamptz
);
create unique index unique_open_total on ganeshare_private.payment_intents(total) where closed_at is null;
create index merchant_amount on public.group_bookings(amount,status);

-- Runs after record_booking has locked the group and assigned the trusted base price.
create function ganeshare_private.allocate_total() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 new.base_amount:=new.amount;
 perform pg_advisory_xact_lock(321012008);
 select n into new.amount from generate_series(new.base_amount::bigint+1,
   least(new.base_amount::bigint+999,10000000)) n
 where not exists(select from public.group_bookings b where b.amount=n and
  (b.status='booked' or b.resolved_at>now()-interval '24 hours'))
 order by exists(select from public.group_bookings old_booking where old_booking.amount=n), n limit 1;
 if new.amount is null then raise exception 'no available total' using errcode='P1006'; end if;
 return new;
end $$;
create trigger set_unique_total before insert on public.group_bookings
 for each row execute function ganeshare_private.allocate_total();

create function ganeshare_private.track_intent() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into ganeshare_private.payment_intents values(new.id,new.amount,new.booked_at,null);
 else
  update ganeshare_private.payment_intents set closed_at=now() where booking_id=new.id;
 end if;
 return new;
end $$;
create trigger track_intent after insert or update of status on public.group_bookings
 for each row execute function ganeshare_private.track_intent();

create table ganeshare_private.merchant_devices(
 id uuid primary key default gen_random_uuid(), name text not null, token_hash text unique,
 paired_at timestamptz not null default now(), last_seen timestamptz, revoked_at timestamptz
);
create table ganeshare_private.device_pairing_codes(
 digest text primary key, issued_by uuid not null, expires_at timestamptz not null,
 target uuid references ganeshare_private.merchant_devices
);
create table ganeshare_private.merchant_payment_events(
 device_id uuid not null references ganeshare_private.merchant_devices,
 event_id uuid not null, amount bigint not null check(amount>0), notification_at timestamptz not null,
 received_at timestamptz not null default now(), booking_id uuid references public.group_bookings on delete set null,
 status text not null check(status in ('matched','unmatched','requires_review','confirmed','dismissed')),
 reviewed_by uuid, reviewed_at timestamptz, reference text unique,
 primary key(device_id,event_id)
);
create index merchant_rate on ganeshare_private.merchant_payment_events(device_id,received_at);
create index merchant_history on ganeshare_private.merchant_payment_events(received_at desc);
create index merchant_candidates on ganeshare_private.merchant_payment_events(booking_id);
revoke all on ganeshare_private.merchant_devices,ganeshare_private.device_pairing_codes,
 ganeshare_private.merchant_payment_events,ganeshare_private.payment_intents from public,anon,authenticated;

-- Only the Next.js server can call this function. No booking write operation.
create function public.merchant_device(op text, secret text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d uuid; e uuid; t timestamptz; a bigint; b uuid; result text;
 prev ganeshare_private.merchant_payment_events%rowtype;
begin
 if op='pair' then
  delete from ganeshare_private.device_pairing_codes where digest=payload->>'digest'
    and expires_at>clock_timestamp() returning target into d;
  if not found then return '{"error":401}'; end if;
  if d is null then
   insert into ganeshare_private.merchant_devices(name,token_hash) values(payload->>'name',secret) returning id into d;
  else
   update ganeshare_private.merchant_devices set name=payload->>'name',token_hash=secret,
    paired_at=now(),last_seen=null,revoked_at=null where id=d;
  end if;
  return jsonb_build_object('device_id',d);
 end if;
 select id into d from ganeshare_private.merchant_devices where token_hash=secret and revoked_at is null for update;
 if not found then return '{"error":401}'; end if;
 update ganeshare_private.merchant_devices set last_seen=now() where id=d;
 if op='revoke' then
  update ganeshare_private.merchant_devices set revoked_at=now(),token_hash=null where id=d;
  delete from ganeshare_private.device_pairing_codes where target=d;
  return '{}';
 elsif op='check' then return '{}'; end if;
 if op<>'event' or d is distinct from (payload->>'device_id')::uuid then return '{"error":403}'; end if;
 e:=(payload->>'event_id')::uuid;
 t:=(payload->>'notification_at')::timestamptz;
 a:=(payload->>'amount')::bigint;
 if t>now()+interval '5 minutes' then return '{"error":422}'; end if;
 select * into prev from ganeshare_private.merchant_payment_events where device_id=d and event_id=e;
 if found then
  if prev.amount<>a or prev.notification_at<>t then return '{"error":409}'; end if;
  return '{"status":"duplicate"}';
 end if;
 if (select count(*) from ganeshare_private.merchant_payment_events
     where device_id=d and received_at>now()-interval '1 minute')>=60 then return '{"error":429}'; end if;
 select g.id into b from public.group_bookings g where g.amount=a and g.status='booked'
  and g.booked_at<=t order by g.id limit 1 for update;
 result:='unmatched';
 if b is not null and exists(select from public.group_bookings where amount=a and status='booked' and id<>b) then
  b:=null;
  result:='requires_review';
 end if;
 if b is not null then
  if not exists(select from ganeshare_private.payment_intents where booking_id=b and closed_at is null)
    or t<now()-interval '24 hours' or t>now()
    or exists(select from ganeshare_private.merchant_payment_events where booking_id=b)
    or exists(select from public.group_bookings where amount=a and id<>b) then
   result:='requires_review';
  else result:='matched'; end if;
 end if;
 insert into ganeshare_private.merchant_payment_events(device_id,event_id,amount,notification_at,booking_id,status)
 values(d,e,a,t,b,result);
 return jsonb_build_object('status',result);
end $$;
revoke all on function public.merchant_device(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.merchant_device(text,text,jsonb) to service_role;

create function public.merchant_admin(op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d uuid; item ganeshare_private.merchant_payment_events%rowtype; ref text;
begin
 if ganeshare_private.is_admin() is not true then raise insufficient_privilege; end if;
 d:=nullif(payload->>'device','')::uuid;
 if op='list' then
  return jsonb_build_object(
   'devices',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
    select id,name,paired_at,last_seen,revoked_at from ganeshare_private.merchant_devices order by paired_at desc
   ) x),
   'events',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
    select m.device_id,m.event_id,m.notification_at,m.amount,m.status,m.booking_id,g.email,g.status as booking_status,
      p.status='pending' as pending,dv.name
    from ganeshare_private.merchant_payment_events m
    join ganeshare_private.merchant_devices dv on dv.id=m.device_id
    left join public.group_bookings g on g.id=m.booking_id
    left join public.payment_proofs p on p.booking_id=g.id
    order by m.received_at desc,m.event_id limit 25 offset greatest(0,coalesce((payload->>'offset')::int,0))
   ) x));
 elsif op='issue' then
  delete from ganeshare_private.device_pairing_codes where expires_at<=now() or target=d or issued_by=auth.uid();
  insert into ganeshare_private.device_pairing_codes values(payload->>'digest',auth.uid(),now()+interval '5 minutes',d);
 elsif op='revoke' then
  update ganeshare_private.merchant_devices set revoked_at=now(),token_hash=null where id=d;
  delete from ganeshare_private.device_pairing_codes where target=d;
 elsif op in ('confirm','dismiss') then
  select * into strict item from ganeshare_private.merchant_payment_events where device_id=d
    and event_id=(payload->>'event')::uuid and reviewed_at is null for update;
  if op='confirm' then
   ref:=upper(trim(payload->>'reference'));
   if ref is null or ref !~ '^[A-Z0-9-]{6,80}$' or item.status<>'matched'
     or item.booking_id is distinct from (payload->>'booking')::uuid then raise insufficient_privilege; end if;
   update public.group_bookings set status='paid'
    where id=item.booking_id and status='booked' and amount=item.amount;
   if not found then raise exception 'booking closed'; end if;
  end if;
  update ganeshare_private.merchant_payment_events set reviewed_by=auth.uid(),reviewed_at=now(),
   reference=ref,status=case when op='confirm' then 'confirmed' else 'dismissed' end
   where device_id=d and event_id=item.event_id;
 else raise insufficient_privilege; end if;
 return '{}';
end $$;
revoke all on function public.merchant_admin(text,jsonb) from public,anon,authenticated;
grant execute on function public.merchant_admin(text,jsonb) to authenticated;
revoke all on function ganeshare_private.track_intent(),ganeshare_private.allocate_total() from public,anon,authenticated;
commit;


