insert into auth.sessions(id,user_id) values ((auth.jwt()->>'session_id')::uuid,auth.uid());
set role authenticated;
do $$
declare g uuid; n int;
begin
  select id into g from public.sharing_groups;
  update public.sharing_groups set capacity=1 where id=g;
  insert into public.group_bookings(group_id,email) values (g,'b@mahasiswa.itb.ac.id');
  begin
    insert into public.group_bookings(group_id,email) values (g,'a@mahasiswa.itb.ac.id');
    raise exception 'overbooking';
  exception when sqlstate 'P1002' then null; end;
  delete from public.sharing_groups where id=g;
  assert exists(select id from public.sharing_groups where id=g and occupied=1);
  update public.group_bookings set status='cancelled' where group_id=g;
  assert exists(select id from public.sharing_groups where id=g and occupied=0);
  delete from public.sharing_groups where id=g;
  assert not exists(select id from public.sharing_groups where id=g);
  insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
    values(g,'Claude Pro',10000,2,repeat('a',64),'v1:'||repeat('B',80));
  insert into public.group_bookings(group_id,email) values (g,'a@mahasiswa.itb.ac.id');
  update public.group_bookings set status='paid' where group_id=g;
  update public.sharing_groups set price_idr=20000 where id=g;
  assert exists(select id from public.group_bookings where amount=10000 and paid_at is not null);
  assert exists(select id from public.sharing_groups where occupied=1);
end $$;
reset role;
update public.student_profiles set role='student' where user_id=auth.uid();
set role authenticated;
do $$ begin
  assert not exists(select id from public.group_bookings);
  delete from public.sharing_groups;
  assert not found;
  update public.sharing_groups set capacity=3;
  assert not found;
end $$;
reset role;
