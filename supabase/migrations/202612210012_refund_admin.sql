alter table public.refund_accounts
  add column status text not null default 'pending' check (status in ('pending','processing','completed','rejected')),
  add column processed_by uuid,
  add column started_at timestamptz,
  add column resolved_at timestamptz,
  add column reason text,
  add column transfer_ref text;
grant select(status,reason,resolved_at) on public.refund_accounts to authenticated;
create index refund_queue on public.refund_accounts(status,(coalesce(resolved_at,started_at,created_at)) desc,booking_id);

create function ganeshare_private.refund_admin(p_status text, p_page integer, p_id uuid, p_action text, p_note text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if not coalesce(ganeshare_private.is_admin(),false) then
    raise insufficient_privilege;
  end if;
  if p_action = 'list' then
    return (select coalesce(jsonb_agg(q),'[]'::jsonb) from (
      select r.booking_id,r.created_at,r.status,r.reason,r.transfer_ref,r.resolved_at,
        r.processed_by=v_user as mine,b.email,b.amount,b.group_id,b.paid_at,g.provider,
        case when r.booking_id=p_id then r.owner_id end as owner_id,
        case when r.booking_id=p_id then r.sealed_bank end as sealed_bank
      from public.refund_accounts r join public.group_bookings b on b.id=r.booking_id and b.student_id=r.owner_id
      join public.sharing_groups g on g.id=b.group_id
      where r.status=p_status
      order by coalesce(r.resolved_at,r.started_at,r.created_at) desc,r.booking_id
      limit 11 offset (greatest(0,least(p_page,100000))*10)
    ) q);
  end if;
  if p_action='processing' then
    update public.refund_accounts set status='processing',processed_by=v_user,started_at=now()
      where booking_id=p_id and status='pending';
  elsif p_action in ('completed','rejected') and length(btrim(p_note)) between 1 and 300 and p_note ~ '[^[:space:]]' then
    update public.refund_accounts set status=p_action,resolved_at=now(),
      reason=case when p_action='rejected' then btrim(p_note) end,
      transfer_ref=case when p_action='completed' then btrim(p_note) end
      where booking_id=p_id and status='processing' and processed_by=v_user;
  else
    raise exception 'Invalid refund decision';
  end if;
  if not found then raise exception 'Refund status changed'; end if;
  return 'true'::jsonb;
end $$;

create function public.refund_admin(p_status text, p_page integer, p_id uuid, p_action text, p_note text)
returns jsonb language sql security invoker set search_path = '' as $$
  select ganeshare_private.refund_admin(p_status,p_page,p_id,p_action,p_note);
$$;
revoke all on function ganeshare_private.refund_admin(text,integer,uuid,text,text),
  public.refund_admin(text,integer,uuid,text,text) from public,anon,authenticated;
grant execute on function ganeshare_private.refund_admin(text,integer,uuid,text,text),
  public.refund_admin(text,integer,uuid,text,text) to authenticated;
