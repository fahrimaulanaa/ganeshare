-- Booking from tests/join.sql belongs to student A. Current session is student B.
update public.student_profiles set role='student';
set role authenticated;
do $$ begin
  begin
    insert into public.payment_proofs(booking_id,sealed_image)
      values (current_setting('test.booking')::uuid,repeat('x',100));
    raise exception 'wrong owner accepted';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
create or replace function auth.uid() returns uuid language sql as $$
 select current_setting('test.actor')::uuid
$$;
select set_config('test.actor',(select id::text from auth.users where email='a@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
insert into public.payment_proofs(booking_id,sealed_image)
 values(current_setting('test.booking')::uuid,repeat('x',100));
do $$ begin
 update public.payment_proofs set status='approved';
 assert not found;
 assert (select status from public.payment_proofs)='pending';
end $$;
reset role;
select set_config('test.actor',(select id::text from auth.users where email='b@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
do $$ begin assert not exists(select booking_id from public.payment_proofs); end $$;
reset role;
update public.student_profiles set role='admin' where user_id=auth.uid();
set role authenticated;
do $$ begin
 begin
   update public.group_bookings set status='paid' where id=current_setting('test.booking')::uuid;
   raise exception 'pending proof bypassed';
 exception when sqlstate 'P1005' then null; end;
end $$;
update public.payment_proofs set status='rejected',reason='Tidak jelas';
reset role;
select set_config('test.actor',(select id::text from auth.users where email='a@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
update public.payment_proofs set sealed_image=repeat('y',100);
do $$ begin assert (select status from public.payment_proofs)='pending'; end $$;
reset role;
select set_config('test.actor',(select id::text from auth.users where email='b@mahasiswa.itb.ac.id'),false);
update auth.sessions set user_id=auth.uid();
set role authenticated;
update public.payment_proofs set status='approved';
do $$ begin
 assert (select status from public.group_bookings where id=current_setting('test.booking')::uuid)='paid';
 update public.payment_proofs set status='rejected',reason='late';
 assert not found;
end $$;
reset role;
