begin;
create table public.sharing_groups (
  id uuid primary key,
  provider text not null check (provider in ('Claude Pro','ChatGPT Plus','Google AI Pro')),
  price_idr integer not null check (price_idr > 0),
  capacity smallint not null check (capacity > 0),
  occupied smallint not null default 0 check (occupied between 0 and capacity),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  account_tag text not null unique check (account_tag ~ '^[a-f0-9]{64}$'),
  sealed_account text not null check (length(sealed_account) between 63 and 4101 and sealed_account ~ '^v1:[A-Za-z0-9+/]+={0,2}$')
);
create index sharing_groups_creator on public.sharing_groups(created_by);
create index sharing_groups_recent on public.sharing_groups(created_at desc);
alter table public.sharing_groups enable row level security;
revoke all on public.sharing_groups from public, anon, authenticated;
grant select(id, provider, price_idr, capacity, occupied, created_at)
  on public.sharing_groups to authenticated;
grant insert(id, provider, price_idr, capacity, account_tag, sealed_account)
  on public.sharing_groups to authenticated;

-- Invoker: student_profiles RLS also verifies the session and ITB address.
create function ganeshare_private.is_admin()
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.student_profiles
    where user_id = (select auth.uid()) and role = 'admin'
    and (select ganeshare_private.active_student()));
$$;
revoke all on function ganeshare_private.is_admin() from public, anon, authenticated;
grant execute on function ganeshare_private.is_admin() to authenticated;
create policy admin_list on public.sharing_groups for select to authenticated
  using ((select ganeshare_private.is_admin()));
create policy admin_create on public.sharing_groups for insert to authenticated
  with check ((select ganeshare_private.is_admin()) and created_by = (select auth.uid()));
commit;
