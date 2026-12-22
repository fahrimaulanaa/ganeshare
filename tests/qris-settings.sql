set role authenticated;
do $$ begin
  assert not has_column_privilege('anon','public.qris_settings','sealed_payload','select');
  assert (select count(revision) from public.qris_settings)=1;
  update public.qris_settings set sealed_payload=repeat('x',100);
  assert not found;
end $$;
reset role;
update public.student_profiles set role='admin' where user_id=auth.uid();
set role authenticated;
do $$ declare v uuid;
begin
  select revision into v from public.qris_settings;
  update public.qris_settings set sealed_payload=repeat('x',100) where revision=v;
  assert found;
  update public.qris_settings set sealed_payload=repeat('y',100) where revision=v;
  assert not found;
end $$;
reset role;
