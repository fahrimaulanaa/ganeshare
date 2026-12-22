begin;
create or replace function ganeshare_private.record_booking() returns trigger
language plpgsql security definer set search_path='' as $$
begin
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
-- Direct INSERT remains admin-only. Students can only book through this RPC.
create function ganeshare_private.join_group(g uuid, expected_price integer, expected_provider text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  booking uuid;
  current_price integer;
  service text;
begin
  if not ganeshare_private.active_student() or not exists (
    select 1 from public.student_profiles where user_id=auth.uid() and role='student'
  ) then raise insufficient_privilege; end if;

  select price_idr,provider into current_price,service
    from public.sharing_groups where id=g for update;
  if not found then raise exception 'unavailable' using errcode='P1002'; end if;
  select id into booking from public.group_bookings
    where group_id=g and student_id=auth.uid() and status<>'cancelled';
  if found then return booking; end if;
  if current_price is distinct from expected_price or service is distinct from expected_provider then
    raise exception 'offer changed' using errcode='P1003';
  end if;
  -- record_booking resolves the authenticated student, snapshots price and allocates one slot.
  insert into public.group_bookings(group_id) values(g) returning id into booking;
  return booking;
end $$;

create function public.join_group(g uuid, expected_price integer, expected_provider text)
returns uuid language sql security invoker set search_path='' as $$
  select ganeshare_private.join_group(g,expected_price,expected_provider)
$$;
revoke all on function public.join_group(uuid,integer,text),ganeshare_private.join_group(uuid,integer,text)
 from public,anon,authenticated;
grant execute on function public.join_group(uuid,integer,text),ganeshare_private.join_group(uuid,integer,text)
 to authenticated;
commit;
