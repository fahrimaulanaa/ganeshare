begin;
create table public.payment_proofs (
  booking_id uuid primary key references public.group_bookings(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  sealed_image text not null check(octet_length(sealed_image) between 64 and 1200000),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reason text check(length(reason)<=300),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create index proofs_queue on public.payment_proofs(status,submitted_at);
alter table public.payment_proofs enable row level security;
revoke all on public.payment_proofs from public,anon,authenticated;
grant select(booking_id,revision,sealed_image,status,reason,submitted_at,reviewed_at),
 insert(booking_id,sealed_image),update(sealed_image,status,reason) on public.payment_proofs to authenticated;

create policy proofs_read on public.payment_proofs for select to authenticated
 using (exists(select 1 from public.group_bookings b where b.id=booking_id));
create policy proofs_submit on public.payment_proofs for insert to authenticated
 with check (status='pending' and exists(select 1 from public.group_bookings b
 where b.id=booking_id and b.student_id=(select auth.uid()) and b.status='booked'));
create policy proofs_resubmit on public.payment_proofs for update to authenticated
 using (status='rejected' and exists(select 1 from public.group_bookings b
 where b.id=booking_id and b.student_id=(select auth.uid()) and b.status='booked'))
 with check (status='pending');
create policy proofs_review on public.payment_proofs for update to authenticated
 using (status='pending' and (select ganeshare_private.is_admin()))
 with check (status in ('approved','rejected') and (select ganeshare_private.is_admin()));

create function ganeshare_private.guard_proof() returns trigger language plpgsql
security definer set search_path='' as $$
declare student uuid;
begin
  if not ganeshare_private.active_student() then raise insufficient_privilege; end if;
  select student_id into student from public.group_bookings
    where id=new.booking_id and status='booked' for update;
  if not found then raise exception 'booking closed' using errcode='P1004'; end if;
  if tg_op='INSERT' or old.status='rejected' then
    if student<>auth.uid() then raise insufficient_privilege; end if;
    new.status:='pending';
    new.reason:=null;
    new.reviewed_at:=null;
    new.reviewed_by:=null;
    new.submitted_at:=now();
    new.revision:=gen_random_uuid();
  else
    if old.status<>'pending' or not ganeshare_private.is_admin()
      or new.sealed_image<>old.sealed_image or new.status not in ('approved','rejected')
    then raise insufficient_privilege; end if;
    if new.status='rejected' and nullif(trim(new.reason),'') is null then
      raise exception 'reason required' using errcode='23514';
    end if;
    new.reviewed_at:=now();
    new.reviewed_by:=auth.uid();
  end if;
  return new;
end $$;
create trigger guard_proof before insert or update on public.payment_proofs
 for each row execute function ganeshare_private.guard_proof();

create function ganeshare_private.approve_payment() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
  update public.group_bookings set status='paid' where id=new.booking_id and status='booked';
  if not found then raise exception 'booking closed' using errcode='P1004'; end if;
  return new;
end $$;
create trigger approve_payment after update on public.payment_proofs
 for each row when (new.status='approved') execute function ganeshare_private.approve_payment();

create function ganeshare_private.check_pending_proof() returns trigger language plpgsql
set search_path='' as $$
begin
  if exists(select 1 from public.payment_proofs where booking_id=new.id and status='pending') then
    raise exception 'review proof first' using errcode='P1005';
  end if;
  return new;
end $$;
create trigger check_pending_proof before update of status on public.group_bookings
 for each row execute function ganeshare_private.check_pending_proof();
revoke all on function ganeshare_private.guard_proof(),ganeshare_private.approve_payment(),
 ganeshare_private.check_pending_proof() from public,anon,authenticated;
commit;
