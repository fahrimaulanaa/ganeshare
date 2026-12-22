insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
values('99999999-1111-4111-a111-111111111111','Claude Pro',70000,1,repeat('8',64),'v1:'||repeat('D',80));
select set_config('test.actor',(select id::text from auth.users where email='a@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
select set_config('test.auto',public.join_group('99999999-1111-4111-a111-111111111111',70000,'Claude Pro')::text,false);
insert into public.payment_proofs(booking_id,sealed_image) values(current_setting('test.auto')::uuid,repeat('x',100));
reset role;
insert into ganeshare_private.merchant_devices(name,token_hash) values('auto','auto-token');
do $$
declare d uuid; b uuid:=current_setting('test.auto')::uuid; p jsonb; g uuid; e uuid:=gen_random_uuid();
begin
 select group_id into g from public.group_bookings where id=b;
 select id into d from ganeshare_private.merchant_devices where token_hash='auto-token';
 p:=jsonb_build_object('device_id',d,'event_id',e,'notification_at',now(),'amount',70001);
 set local role service_role;
 assert public.merchant_device('event','auto-token',p||jsonb_build_object('event_id',gen_random_uuid(),'amount',12345))->>'status'='unmatched';
 assert public.merchant_device('event','auto-token',p||jsonb_build_object('event_id',gen_random_uuid(),'notification_at',now()-interval '1 day'))->>'status'='unmatched';
 reset role;
 assert (select status='booked' from public.group_bookings where id=b);
 set local role service_role;
 assert public.merchant_device('event','auto-token',p)->>'status'='matched';
 assert public.merchant_device('event','auto-token',p)->>'status'='duplicate';
 assert public.merchant_device('event','auto-token',p||jsonb_build_object('event_id',gen_random_uuid()))->>'status'='unmatched';
 reset role;
 assert (select status='paid' and paid_at is not null and resolved_by is null from public.group_bookings where id=b);
 assert (select status='superseded' from public.payment_proofs where booking_id=b);
 assert (select paid_count=1 and fully_paid_at is not null from public.sharing_groups where id=g);
 assert (select closed_at is not null from ganeshare_private.payment_intents where booking_id=b);
 assert (select count(*)=1 from ganeshare_private.merchant_payment_events where booking_id=b and status='auto_paid');
 assert exists(select from ganeshare_private.merchant_payment_events where status='matched');
end $$;
select set_config('test.actor',(select id::text from auth.users where email='b@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
values('88888888-1111-4111-a111-111111111111','Claude Pro',80000,2,repeat('9',64),'v1:'||repeat('D',80));
set role authenticated;
insert into public.group_bookings(group_id,email) values
 ('88888888-1111-4111-a111-111111111111','a@mahasiswa.itb.ac.id'),
 ('88888888-1111-4111-a111-111111111111','b@mahasiswa.itb.ac.id');
reset role;
do $$
declare p jsonb;
begin
 p:=jsonb_build_object('device_id',(select id from ganeshare_private.merchant_devices where token_hash='auto-token'),
   'event_id',gen_random_uuid(),'notification_at',now(),'amount',90100);
 set local role service_role;
 assert public.merchant_device('event','auto-token',p)->>'status'='requires_review';
 assert public.merchant_device('event','auto-token',p||jsonb_build_object('event_id',gen_random_uuid(),'amount',80001))->>'status'='matched';
 assert public.merchant_device('event','auto-token',p||jsonb_build_object('event_id',gen_random_uuid(),'amount',80002,'notification_at',now()+interval '1 minute'))->>'status'='requires_review';
 reset role;
 assert (select count(*)=2 from public.group_bookings where amount=90100 and status='booked');
 assert (select status='paid' from public.group_bookings where amount=80001);
 assert (select status='booked' from public.group_bookings where amount=80002);
end $$;

