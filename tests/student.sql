set role authenticated;
insert into public.refund_destinations(owner_id,sealed_bank) values(auth.uid(),'v1:'||repeat('A',80));
update public.refund_destinations set sealed_bank='v1:'||repeat('B',80), revision=gen_random_uuid() where owner_id=auth.uid();
do $$ begin
  assert (select sealed_bank='v1:'||repeat('B',80) from public.refund_destinations);
  assert not has_table_privilege('anon','public.refund_destinations','select');
  begin
    update public.refund_destinations set owner_id=gen_random_uuid();
    raise exception 'changed owner';
  exception when insufficient_privilege then null; end;
end $$;
do $$ begin
  assert (select count(*) from public.open_groups)=1;
  assert (select available from public.open_groups)=1;
  assert (select count(*) from public.my_payments)=1;
  assert not (select eligible from public.my_payments);
  assert not has_column_privilege('authenticated','public.refund_accounts','sealed_bank','select');
  begin
    insert into public.refund_accounts(booking_id,sealed_bank) select id,'v1:'||repeat('B',80) from public.my_payments;
    raise exception 'early account';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
alter table public.group_bookings disable trigger record_booking;
update public.group_bookings set paid_at=now()-interval '169 hours';
alter table public.group_bookings enable trigger record_booking;
update public.student_profiles set role='admin' where user_id=auth.uid();
set role authenticated;
insert into public.group_bookings(group_id,email) select id,'b@mahasiswa.itb.ac.id' from public.sharing_groups;
update public.group_bookings set status='paid' where status='booked';
reset role;
update public.student_profiles set role='student' where user_id=auth.uid();
set role authenticated;
do $$ begin
  assert not exists(select 1 from public.open_groups);
  assert (select count(id) from public.group_bookings)=1;
  assert (select eligible from public.my_payments);
  insert into public.refund_accounts(booking_id,sealed_bank) select id,'v1:'||repeat('B',80) from public.my_payments;
  assert (select count(booking_id) from public.refund_accounts)=1;
end $$;
reset role;
update public.sharing_groups set fully_paid_at=now()-interval '10 hours';
set role authenticated;
do $$ begin assert not (select eligible from public.my_payments); end $$;
reset role;

