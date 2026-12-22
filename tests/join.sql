insert into public.sharing_groups(id,provider,price_idr,capacity,account_tag,sealed_account)
values ('11111111-1111-4111-a111-111111111111','Claude Pro',52000,1,repeat('d',64),'v1:'||repeat('B',80));
set role authenticated;
do $$
declare g uuid := '11111111-1111-4111-a111-111111111111'; b uuid;
begin
  assert not has_function_privilege('anon','public.join_group(uuid,integer,text)','execute');
  begin
    perform public.join_group(g,50000,'Claude Pro');
    raise exception 'stale price accepted';
  exception when sqlstate 'P1003' then null; end;
  b:=public.join_group(g,52000,'Claude Pro');
  assert b=public.join_group(g,52000,'Claude Pro');
  assert exists(select 1 from public.my_payments where id=b and amount=52000 and status='booked');
  assert not exists(select 1 from public.open_groups where id=g);
  assert (select occupied from public.sharing_groups where id=g)=1;
  update public.group_bookings set status='paid' where id=b;
  assert not found;
end $$;
reset role;
-- Switch the mock session to another student for the last-slot check.
update auth.sessions set user_id=(select id from auth.users where email='b@mahasiswa.itb.ac.id');
create or replace function auth.uid() returns uuid language sql security definer set search_path='' as $$
  select id from auth.users where email='b@mahasiswa.itb.ac.id'
$$;
set role authenticated;
do $$ begin
  begin
    perform public.join_group('11111111-1111-4111-a111-111111111111',52000,'Claude Pro');
    raise exception 'full group accepted';
  exception when sqlstate 'P1002' then null; end;
end $$;
reset role;
