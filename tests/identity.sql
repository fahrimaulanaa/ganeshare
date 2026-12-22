begin;
update auth.sessions set user_id=auth.uid();
update public.student_profiles set username='taken_123' where user_id<>auth.uid()
  and user_id=(select user_id from public.student_profiles where user_id<>auth.uid() limit 1);
set role authenticated;
do $$ begin
  assert not has_column_privilege('authenticated','public.student_profiles','role','update');
  assert not has_column_privilege('anon','public.student_profiles','avatar','update');
  update public.student_profiles set username='student_1',avatar='/9j/'||repeat('A',20);
  assert (select username='student_1' from public.student_profiles);
  begin
    update public.student_profiles set username='taken_123';
    assert false;
  exception when unique_violation then null; end;
  begin
    update public.student_profiles set username='bad name';
    assert false;
  exception when check_violation then null; end;
  begin
    update public.student_profiles set avatar='data:text/html,abc';
    assert false;
  exception when check_violation then null; end;
  update public.student_profiles set avatar=null;
end $$;
reset role;
delete from auth.sessions;
set role authenticated;
do $$ begin
  update public.student_profiles set username='invalid_session';
  assert not found;
end $$;
rollback;
