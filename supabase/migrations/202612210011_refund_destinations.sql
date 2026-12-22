create table public.refund_destinations (
  owner_id uuid primary key references public.student_profiles(user_id) on delete cascade,
  sealed_bank text not null check (length(sealed_bank) between 65 and 4096 and sealed_bank ~ '^v1:[A-Za-z0-9+/]+={0,2}$'),
  revision uuid not null default gen_random_uuid()
);
alter table public.refund_destinations enable row level security;
revoke all on public.refund_destinations from public, anon, authenticated;
grant select, insert, update on public.refund_destinations to authenticated;
create policy own_destination on public.refund_destinations for all to authenticated
  using (owner_id = (select auth.uid()) and (select ganeshare_private.active_student()))
  with check (owner_id = (select auth.uid()) and (select ganeshare_private.active_student()));
