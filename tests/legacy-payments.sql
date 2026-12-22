-- Two active legacy bookings share a price before unique codes are introduced.
insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
values('77777777-1111-4111-a111-111111111111','Claude Pro',90100,2,repeat('7',64),'v1:'||repeat('E',80));
set role authenticated;
insert into public.group_bookings(group_id,email) values
 ('77777777-1111-4111-a111-111111111111','a@mahasiswa.itb.ac.id'),
 ('77777777-1111-4111-a111-111111111111','b@mahasiswa.itb.ac.id');
reset role;
