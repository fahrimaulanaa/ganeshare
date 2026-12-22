begin;
-- Cutover excludes earlier notifications, including offline deliveries.
create table ganeshare_private.auto_payment_policy (
 singleton boolean primary key default true check (singleton),
 enabled boolean not null default true,
 starts_at timestamptz not null default clock_timestamp()
);
revoke all on ganeshare_private.auto_payment_policy from public, anon, authenticated;
alter table ganeshare_private.auto_payment_policy enable row level security;
alter table ganeshare_private.merchant_payment_events
 drop constraint merchant_payment_events_status_check,
 add constraint merchant_payment_events_status_check check(status in
 ('matched','unmatched','requires_review','confirmed','dismissed','auto_paid'));
create unique index merchant_one_auto_payment on ganeshare_private.merchant_payment_events(booking_id)
 where status='auto_paid';
create index merchant_signal_time on ganeshare_private.merchant_payment_events(amount,notification_at);
alter table public.payment_proofs drop constraint payment_proofs_status_check,
 add constraint payment_proofs_status_check check(status in ('pending','approved','rejected','superseded'));

-- Only a server RPC writing its audit record in this transaction can settle.
create function ganeshare_private.auto_settling(booking uuid)
returns boolean language sql volatile security invoker set search_path='' as $$
 select current_setting('role')='service_role' and exists(
  select from ganeshare_private.merchant_payment_events m
   where m.booking_id=booking and m.status='auto_paid' and m.received_at=now()
     and m.xmin::text=pg_current_xact_id()::xid::text)
$$;
revoke all on function ganeshare_private.auto_settling(uuid) from public,anon,authenticated;

create or replace function ganeshare_private.record_booking() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and old.status='booked' and new.status='paid'
    and ganeshare_private.auto_settling(old.id) then
    new.resolved_at:=now();
    new.paid_at:=now();
    new.resolved_by:=null;
    return new;
  end if;
  if not ganeshare_private.is_admin() then
    if tg_op<>'INSERT' or not ganeshare_private.active_student() then raise insufficient_privilege; end if;
    select email into new.email from auth.users where id=auth.uid();
  end if;
  if tg_op='INSERT' then
    new.email := lower(trim(new.email));
    select u.id into new.student_id from auth.users u
      where lower(u.email)=new.email and u.email_confirmed_at is not null
      and u.email ~* '^[^@[:space:]]+@mahasiswa[.]itb[.]ac[.]id$'
      and u.deleted_at is null and u.is_anonymous is not true
      and (u.banned_until is null or u.banned_until <= now());
    if new.student_id is null then raise exception 'unknown student' using errcode='P1001'; end if;
    if new.student_id<>auth.uid() and not ganeshare_private.is_admin() then raise insufficient_privilege; end if;
    update public.sharing_groups set occupied=occupied+1
      where id=new.group_id and occupied<capacity returning price_idr into new.amount;
    if not found then raise exception 'no slots' using errcode='P1002'; end if;
  else
    if old.status<>'booked' or new.status not in ('cancelled','paid') then raise insufficient_privilege; end if;
    new.resolved_at:=now();
    new.resolved_by:=auth.uid();
    if new.status='cancelled' then
      update public.sharing_groups set occupied=occupied-1 where id=new.group_id;
    else
      new.paid_at:=now();
    end if;
  end if;
  return new;
end $$;

create or replace function ganeshare_private.guard_proof() returns trigger language plpgsql
security definer set search_path='' as $$
declare student uuid;
begin
  if tg_op='UPDATE' and old.status='pending' and new.status='superseded'
    and ganeshare_private.auto_settling(old.booking_id) then
    return new;
  end if;
  if not ganeshare_private.active_student() then raise insufficient_privilege; end if;
  select student_id into student from public.group_bookings
    where id=new.booking_id and status='booked' for update;
  if not found then raise exception 'booking closed' using errcode='P1004'; end if;
  if tg_op='INSERT' or old.status='rejected' then
    if student<>auth.uid() then raise insufficient_privilege; end if;
    new.status:='pending';
    new.reason:=null;
    new.reviewed_at:=null;
    new.reviewed_by:=null;
    new.submitted_at:=now();
    new.revision:=gen_random_uuid();
  else
    if old.status<>'pending' or not ganeshare_private.is_admin()
      or new.sealed_image<>old.sealed_image or new.status not in ('approved','rejected')
    then raise insufficient_privilege; end if;
    if new.status='rejected' and nullif(trim(new.reason),'') is null then
      raise exception 'reason required' using errcode='23514';
    end if;
    new.reviewed_at:=now();
    new.reviewed_by:=auth.uid();
  end if;
  return new;
end $$;

create or replace function public.merchant_device(op text, secret text, payload jsonb)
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
    or not exists(select from ganeshare_private.auto_payment_policy where enabled and starts_at<=t)
    or not exists(select from ganeshare_private.merchant_devices where id=d and paired_at<=t)
    or exists(select from ganeshare_private.merchant_payment_events where amount=a and notification_at=t)
    or exists(select from ganeshare_private.merchant_payment_events where booking_id=b)
    or exists(select from public.group_bookings where amount=a and id<>b and status='booked') then
   result:='requires_review';
  else result:='matched'; end if;
 end if;
 if result='matched' then
  insert into ganeshare_private.merchant_payment_events
   (device_id,event_id,amount,notification_at,booking_id,status,reviewed_at)
   values(d,e,a,t,b,'auto_paid',now());
  update public.payment_proofs set status='superseded' where booking_id=b and status='pending';
  update public.group_bookings set status='paid' where id=b and status='booked' and amount=a;
  if not found then raise exception 'booking changed'; end if;
 else
  insert into ganeshare_private.merchant_payment_events(device_id,event_id,amount,notification_at,booking_id,status)
   values(d,e,a,t,b,result);
 end if;
 return jsonb_build_object('status',result);
end $$;

insert into ganeshare_private.auto_payment_policy default values;
commit;
