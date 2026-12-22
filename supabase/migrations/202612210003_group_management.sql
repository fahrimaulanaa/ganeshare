begin;
alter table public.sharing_groups add column revision uuid not null default gen_random_uuid();
grant select(revision), update(provider,price_idr,capacity,sealed_account,account_tag), delete
on public.sharing_groups to authenticated;
create policy edit_group on public.sharing_groups for update to authenticated
using ((select ganeshare_private.is_admin())) with check ((select ganeshare_private.is_admin()));
create policy delete_empty on public.sharing_groups for delete to authenticated
using (occupied=0 and (select ganeshare_private.is_admin()));

create function ganeshare_private.group_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.provider <> old.provider and
    (old.occupied > 0 or new.sealed_account = old.sealed_account or new.account_tag = old.account_tag) then
    raise exception 'provider locked' using errcode='23514';
  end if;
  new.revision := gen_random_uuid();
  return new;
end $$;
revoke all on function ganeshare_private.group_revision() from public,anon,authenticated;
create trigger group_revision before update on public.sharing_groups
for each row execute function ganeshare_private.group_revision();

create table public.group_bookings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.sharing_groups(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id),
  email text not null,
  amount integer not null check(amount>0),
  status text not null default 'booked' check(status in ('booked','paid','cancelled')),
  booked_at timestamptz not null default now(),
  paid_at timestamptz,
  recorded_by uuid not null default auth.uid(),
  resolved_by uuid,
  resolved_at timestamptz
);
create unique index one_active_booking on public.group_bookings(group_id,student_id) where status <> 'cancelled';
create index bookings_group on public.group_bookings(group_id,booked_at desc);
create index bookings_student on public.group_bookings(student_id);
alter table public.group_bookings enable row level security;
revoke all on public.group_bookings from public,anon,authenticated;
grant select(id,group_id,email,amount,status,booked_at,paid_at,resolved_at),
 insert(group_id,email),update(status) on public.group_bookings to authenticated;
create policy list_bookings on public.group_bookings for select to authenticated
 using ((select ganeshare_private.is_admin()));
create policy create_booking on public.group_bookings for insert to authenticated
 with check ((select ganeshare_private.is_admin()));
create policy resolve_booking on public.group_bookings for update to authenticated
 using (status='booked' and (select ganeshare_private.is_admin()))
 with check (status in ('paid','cancelled') and (select ganeshare_private.is_admin()));

create function ganeshare_private.record_booking() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not ganeshare_private.is_admin() then raise insufficient_privilege; end if;
  if tg_op='INSERT' then
    new.email := lower(trim(new.email));
    select u.id into new.student_id from auth.users u
      where lower(u.email)=new.email and u.email_confirmed_at is not null
      and u.email ~* '^[^@[:space:]]+@mahasiswa[.]itb[.]ac[.]id$'
      and u.deleted_at is null and u.is_anonymous is not true
      and (u.banned_until is null or u.banned_until <= now());
    if new.student_id is null then raise exception 'unknown student' using errcode='P1001'; end if;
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
revoke all on function ganeshare_private.record_booking() from public,anon,authenticated;
create trigger record_booking before insert or update on public.group_bookings
 for each row execute function ganeshare_private.record_booking();
commit;
