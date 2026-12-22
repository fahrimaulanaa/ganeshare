begin;
alter table public.sharing_groups
 add column paid_count integer not null default 0 check (paid_count between 0 and occupied),
 add column fully_paid_at timestamptz;
update public.sharing_groups g set paid_count=b.n,
 fully_paid_at=case when b.n=g.capacity then b.last_paid end
from (select group_id,count(*) n,max(paid_at) last_paid from public.group_bookings
 where status='paid' group by group_id) b where g.id=b.group_id;

create function ganeshare_private.count_payment() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  update public.sharing_groups set paid_count=paid_count+1 where id=new.group_id;
  return new;
end $$;
create trigger count_payment after update of status on public.group_bookings
 for each row when (new.status='paid' and old.status='booked')
 execute function ganeshare_private.count_payment();

create function ganeshare_private.mark_full() returns trigger language plpgsql
set search_path='' as $$
begin
  if new.paid_count=new.capacity and old.fully_paid_at is null then
    new.fully_paid_at:=now();
  end if;
  return new;
end $$;
create trigger mark_full before update of paid_count,capacity on public.sharing_groups
 for each row execute function ganeshare_private.mark_full();
revoke all on function ganeshare_private.mark_full(),ganeshare_private.count_payment() from public,anon,authenticated;

grant select(student_id) on public.group_bookings to authenticated;
grant select(fully_paid_at) on public.sharing_groups to authenticated;
create policy student_bookings on public.group_bookings for select to authenticated
 using (student_id=(select auth.uid()) and (select ganeshare_private.active_student()));
create policy student_groups on public.sharing_groups for select to authenticated
 using ((select ganeshare_private.active_student()) and
 (occupied<capacity or exists(select 1 from public.group_bookings b
 where b.group_id=sharing_groups.id and b.student_id=(select auth.uid()))));

create table public.refund_accounts (
 booking_id uuid primary key references public.group_bookings(id),
 owner_id uuid not null default auth.uid() references public.student_profiles(user_id),
 sealed_bank text not null check(length(sealed_bank) between 65 and 4096 and sealed_bank ~ '^v1:[A-Za-z0-9+/]+={0,2}$'),
 created_at timestamptz not null default now()
);
create index refund_owner on public.refund_accounts(owner_id);
alter table public.refund_accounts enable row level security;
revoke all on public.refund_accounts from public,anon,authenticated;
grant select(booking_id,created_at),insert(booking_id,sealed_bank) on public.refund_accounts to authenticated;
create policy own_receipt on public.refund_accounts for select to authenticated
 using (owner_id=(select auth.uid()) and (select ganeshare_private.active_student()));

create view public.my_payments with (security_invoker=true) as
 select b.id,b.status,b.amount,b.booked_at,b.paid_at,g.id as group_id,g.provider,
 b.paid_at+interval '168 hours' as deadline,
 g.fully_paid_at is not null and g.fully_paid_at<=b.paid_at+interval '168 hours' as full_in_time,
 b.status='paid' and now()>=b.paid_at+interval '168 hours'
 and (g.fully_paid_at is null or g.fully_paid_at>b.paid_at+interval '168 hours') as eligible
 from public.group_bookings b join public.sharing_groups g on b.group_id=g.id
 where b.student_id=(select auth.uid()) and (select ganeshare_private.active_student());
revoke all on public.my_payments from public,anon,authenticated;
grant select on public.my_payments to authenticated;
create policy eligible_account on public.refund_accounts for insert to authenticated
 with check (owner_id=(select auth.uid()) and exists
 (select 1 from public.my_payments p where p.id=booking_id and p.eligible));
create view public.open_groups with (security_invoker=true) as
 select id,provider,price_idr,capacity,capacity-occupied as available,created_at
 from public.sharing_groups where occupied<capacity;
revoke all on public.open_groups from public,anon,authenticated;
grant select on public.open_groups to authenticated;
commit;
