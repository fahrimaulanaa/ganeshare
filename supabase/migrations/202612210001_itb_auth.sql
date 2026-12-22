begin;

-- Khusus proyek Ganeshare. Tidak mengubah akun lama.
create schema if not exists ganeshare_private;
revoke all on schema ganeshare_private from public, anon, authenticated;

create function ganeshare_private.enforce_itb_email()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.email is null or new.email !~* '^[^@[:space:]]+@mahasiswa[.]itb[.]ac[.]id$'
     or (nullif(new.email_change, '') is not null and
         new.email_change !~* '^[^@[:space:]]+@mahasiswa[.]itb[.]ac[.]id$')
     or new.is_anonymous is true then
    raise exception 'ITB student email required' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function ganeshare_private.enforce_itb_email() from public, anon, authenticated;

create trigger ganeshare_guard_email
before insert or update of email, email_change, is_anonymous on auth.users
for each row execute function ganeshare_private.enforce_itb_email();

-- Satu baris per pengguna, tanpa menyalin email, password atau token.
create table public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);
alter table public.student_profiles enable row level security;
revoke all on public.student_profiles from public, anon, authenticated;
grant select on public.student_profiles to authenticated;

create function ganeshare_private.add_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.student_profiles(user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function ganeshare_private.add_profile() from public, anon, authenticated;
create trigger ganeshare_add_profile after insert on auth.users
for each row execute function ganeshare_private.add_profile();

insert into public.student_profiles(user_id)
select id from auth.users where email ~* '^[^@[:space:]]+@mahasiswa[.]itb[.]ac[.]id$'
and is_anonymous is not true on conflict do nothing;

create function ganeshare_private.active_student()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join auth.sessions s on s.user_id = u.id
    where u.id = auth.uid() and s.id::text = (auth.jwt() ->> 'session_id')
      and (s.not_after is null or s.not_after > now())
      and u.email_confirmed_at is not null and u.is_anonymous is not true
      and (u.banned_until is null or u.banned_until <= now())
      and u.deleted_at is null
      and u.email ~* '^[^@[:space:]]+@mahasiswa[.]itb[.]ac[.]id$'
  );
$$;
revoke all on function ganeshare_private.active_student() from public, anon, authenticated;
grant usage on schema ganeshare_private to authenticated;
grant execute on function ganeshare_private.active_student() to authenticated;
create policy read_own_verified_profile on public.student_profiles
for select to authenticated
using (user_id = (select auth.uid()) and (select ganeshare_private.active_student()));

commit;
