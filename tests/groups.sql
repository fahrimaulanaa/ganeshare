reset role;
insert into auth.sessions(id,user_id) values ((auth.jwt()->>'session_id')::uuid,auth.uid());
set role authenticated;
do $$ begin
  assert not has_column_privilege('authenticated','public.sharing_groups','sealed_account','select');
  assert not has_column_privilege('authenticated','public.sharing_groups','account_tag','select');
  assert not has_column_privilege('authenticated','public.sharing_groups','occupied','insert');
  assert not has_column_privilege('anon','public.sharing_groups','provider','select');
  assert not has_table_privilege('authenticated','public.sharing_groups','update');
  insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
    values(gen_random_uuid(),'Claude Pro',50000,4,repeat('a',64),'v1:'||repeat('B',80));
  assert (select count(id) from public.sharing_groups)=1;
end $$;
reset role;
update public.student_profiles set role='student' where user_id=auth.uid();
set role authenticated;
do $$ begin
  assert (select count(id) from public.sharing_groups)=0;
  begin
    insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
      values(gen_random_uuid(),'Claude Pro',50000,4,repeat('b',64),'v1:'||repeat('B',80));
    raise exception 'Non-admin insert allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
update public.student_profiles set role='admin' where user_id=auth.uid();
delete from auth.sessions;
set role authenticated;
do $$ begin assert (select count(id) from public.sharing_groups)=0; end $$;
reset role;
do $$ begin
  begin
    update public.sharing_groups set occupied=capacity+1;
    raise exception 'Overbooking allowed';
  exception when check_violation then null; end;
end $$;
