-- Jalankan hanya pada PostgreSQL kosong untuk simulasi Auth.
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key, email text, email_change text,
  is_anonymous boolean default false, email_confirmed_at timestamptz,
  banned_until timestamptz, deleted_at timestamptz);
create table auth.sessions(id uuid primary key, user_id uuid, not_after timestamptz);
create function auth.uid() returns uuid language sql as $$
  select '00000000-0000-0000-0000-000000000001'::uuid
$$;
create function auth.jwt() returns jsonb language sql as $$
  select '{"session_id":"00000000-0000-0000-0000-000000000003"}'::jsonb
$$;
grant usage on schema auth to authenticated;
-- MIGRATION
do $$
begin
  insert into auth.users(id,email) values
    (auth.uid(),'a@mahasiswa.itb.ac.id'),(gen_random_uuid(),'b@mahasiswa.itb.ac.id');
  begin
    insert into auth.users(id,email) values(gen_random_uuid(),'a@mahasiswa.itb.ac.id.example.org');
    raise exception 'Domain salah diterima';
  exception when check_violation then null; end;
  begin
    update auth.users set email_change='a@example.org' where id=auth.uid();
    raise exception 'Perubahan email eksternal diterima';
  exception when check_violation then null; end;
  assert not has_table_privilege('anon','public.student_profiles','select');
  assert not has_table_privilege('authenticated','public.student_profiles','update');
  assert (select bool_and(role = 'student') from public.student_profiles);
end $$;
insert into auth.sessions(id,user_id) values ((auth.jwt()->>'session_id')::uuid,auth.uid());
set role authenticated;
do $$ begin assert (select count(*) from public.student_profiles)=0; end $$;
reset role;
update auth.users set email_confirmed_at=now();
update public.student_profiles set role='admin' where user_id=auth.uid();
set role authenticated;
do $$ begin
  assert (select role from public.student_profiles)='admin';
  assert (select count(*) from public.student_profiles)=1;
  assert (select user_id from public.student_profiles)=auth.uid();
end $$;
reset role;
delete from auth.sessions;
set role authenticated;
do $$ begin assert (select count(*) from public.student_profiles)=0; end $$;
reset role;
