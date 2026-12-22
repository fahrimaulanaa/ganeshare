begin;
select set_config('test.actor',(select student_id::text from public.group_bookings where id=current_setting('test.auto')::uuid),true);
update auth.sessions set user_id=auth.uid();
insert into public.refund_accounts(booking_id,owner_id,sealed_bank)
values(current_setting('test.auto')::uuid,auth.uid(),'v1:'||repeat('B',80));
update public.student_profiles set role='student' where user_id=auth.uid();
set role authenticated;
do $$ begin
  assert not has_column_privilege('authenticated','public.refund_accounts','sealed_bank','select');
  assert not has_column_privilege('authenticated','public.refund_accounts','status','update');
  assert not has_function_privilege('anon','public.refund_admin(text,integer,uuid,text,text)','execute');
  begin
    perform public.refund_admin('pending',0,null,'list',null);
    raise exception 'student read';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
update public.student_profiles set role='admin' where user_id=auth.uid();
set role authenticated;
do $$ declare b uuid:=current_setting('test.auto')::uuid; begin
  assert public.refund_admin('pending',0,null,'list',null)->0->>'sealed_bank' is null;
  assert exists(select from jsonb_array_elements(public.refund_admin('pending',0,b,'list',null)) x where x->>'sealed_bank' is not null);
  perform public.refund_admin(null,0,b,'processing',null);
  begin
    perform public.refund_admin(null,0,b,'processing',null);
    assert false;
  exception when raise_exception then null; end;
  begin
    perform public.refund_admin(null,0,b,'rejected',' ');
    assert false;
  exception when raise_exception then null; end;
end $$;
savepoint decision;
reset role;
update public.refund_accounts set processed_by=gen_random_uuid() where booking_id=current_setting('test.auto')::uuid;
set role authenticated;
do $$ begin
  perform public.refund_admin(null,0,current_setting('test.auto')::uuid,'completed','OTHER');
  assert false;
exception when raise_exception then null; end $$;
rollback to decision;
select public.refund_admin(null,0,current_setting('test.auto')::uuid,'rejected','Nama berbeda');
do $$ begin assert exists(select from public.refund_accounts where reason='Nama berbeda'); end $$;
rollback to decision;
select public.refund_admin(null,0,current_setting('test.auto')::uuid,'completed','REF-1');
do $$ begin
  assert exists(select from public.refund_accounts where status='completed');
  begin
    perform public.refund_admin(null,0,current_setting('test.auto')::uuid,'rejected','late');
    assert false;
  exception when raise_exception then null; end;
end $$;
rollback;
