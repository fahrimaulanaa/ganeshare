begin;
create table public.qris_settings (
  singleton boolean primary key default true check(singleton),
  revision uuid not null default gen_random_uuid(),
  sealed_payload text check(length(sealed_payload) between 64 and 4096),
  updated_at timestamptz,
  updated_by uuid
);
insert into public.qris_settings default values;
alter table public.qris_settings enable row level security;
revoke all on public.qris_settings from public,anon,authenticated;
grant select(singleton,revision,sealed_payload,updated_at), update(sealed_payload)
  on public.qris_settings to authenticated;
create policy read_encrypted_qris on public.qris_settings for select to authenticated
  using ((select ganeshare_private.active_student()));
create policy manage_qris on public.qris_settings for update to authenticated
  using ((select ganeshare_private.is_admin()))
  with check ((select ganeshare_private.is_admin()) and sealed_payload is not null);
create function ganeshare_private.qris_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  new.updated_by:=auth.uid();
  new.updated_at:=now();
  new.revision:=gen_random_uuid();
  return new;
end $$;
revoke all on function ganeshare_private.qris_revision() from public,anon,authenticated;
create trigger qris_revision before update on public.qris_settings
for each row execute function ganeshare_private.qris_revision();
commit;
