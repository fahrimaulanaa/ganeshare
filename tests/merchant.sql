insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
 values(gen_random_uuid(),'Claude Pro',50000,2,repeat('e',64),'v1:'||repeat('C',80));
set role authenticated;
do $$
declare g uuid; b uuid; d uuid; e uuid:=gen_random_uuid(); p jsonb; r jsonb;
begin
 assert not has_function_privilege('authenticated','public.merchant_device(text,text,jsonb)','execute');
 assert not has_function_privilege('anon','public.merchant_admin(text,jsonb)','execute');
 select id into strict g from public.sharing_groups where price_idr=50000 and capacity=2 order by created_at desc limit 1;
 insert into public.group_bookings(group_id,email) values(g,'a@mahasiswa.itb.ac.id') returning id into b;
 insert into public.group_bookings(group_id,email) values(g,'b@mahasiswa.itb.ac.id');
 assert (select count(distinct amount) from public.group_bookings where group_id=g and amount between 50001 and 50999)=2;
 perform public.merchant_admin('issue','{"digest":"once"}');
 reset role;
 set local role service_role;
 d:=(public.merchant_device('pair','token','{"digest":"once","name":"HP"}')->>'device_id')::uuid;
 assert d is not null;
 assert public.merchant_device('pair','token','{"digest":"once","name":"HP"}')->>'error'='401';
 p:=jsonb_build_object('device_id',d,'event_id',e,'notification_at',now(),'amount',50001);
 assert public.merchant_device('event','token',p)->>'status'='matched';
 assert public.merchant_device('event','token',p)->>'status'='duplicate';
 assert public.merchant_device('event','token',p||'{"amount":10}')->>'error'='409';
 assert public.merchant_device('event','token',p||jsonb_build_object('event_id',gen_random_uuid()))->>'status'='requires_review';
 set local role authenticated;
 assert (select status from public.group_bookings where id=b)='booked';
 r:=public.merchant_admin('list','{}');
 assert jsonb_array_length(r->'events')=2;
 perform public.merchant_admin('confirm',jsonb_build_object('device',d,'event',e,'booking',b,'reference','ABC123'));
 assert (select status from public.group_bookings where id=b)='paid';
 perform public.merchant_admin('revoke',jsonb_build_object('device',d));
 set local role service_role;
 assert public.merchant_device('check','token','{}')->>'error'='401';
end $$;
reset role;
-- The student path and manual proof remain usable after the new triggers are installed.
insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
values('33333333-1111-4111-a111-111111111111','Claude Pro',60000,1,repeat('f',64),'v1:'||repeat('D',80));
select set_config('test.actor',(select id::text from auth.users where email='a@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
do $$
declare b uuid;
begin
 begin
  perform public.merchant_admin('list','{}');
  raise exception 'student accessed admin data';
 exception when insufficient_privilege then null; end;
 b:=public.join_group('33333333-1111-4111-a111-111111111111',60000,'Claude Pro');
 assert (select amount=60001 from public.my_payments where id=b);
 insert into public.payment_proofs(booking_id,sealed_image) values(b,repeat('y',100));
 perform set_config('test.manual',b::text,false);
end $$;
reset role;
select set_config('test.actor',(select id::text from auth.users where email='b@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
update public.payment_proofs set status='approved' where booking_id=current_setting('test.manual')::uuid;
do $$ begin
 assert (select status='paid' from public.group_bookings where id=current_setting('test.manual')::uuid);
end $$;
reset role;
