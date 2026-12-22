alter table public.student_profiles
  add column username text check (username ~ '^[a-z0-9_]{3,24}$'),
  add column avatar text check (length(avatar) between 16 and 131072 and avatar ~ '^/9j/[A-Za-z0-9+/]+={0,2}$');
create unique index student_username_unique on public.student_profiles(username) where username is not null;
grant update(username,avatar) on public.student_profiles to authenticated;
create policy edit_own_identity on public.student_profiles for update to authenticated
  using (user_id=(select auth.uid()) and (select ganeshare_private.active_student()))
  with check (user_id=(select auth.uid()) and (select ganeshare_private.active_student()));
