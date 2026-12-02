create or replace function public.update_operational_order(
  target_order uuid, tenant uuid, actor uuid, new_channel text, new_tracking text, new_status text
) returns uuid language plpgsql security definer set search_path=public as $$
declare old_status text;
begin
  select status into old_status from public.orders where id=target_order and organization_id=tenant for update;
  if old_status is null then raise exception 'Order not found'; end if;
  if old_status not in ('Pending','Shipped') or new_status not in ('Pending','Shipped') then
    raise exception 'Only pending and shipped orders can receive operational edits';
  end if;
  if char_length(trim(new_channel))<1 or char_length(new_channel)>80 or char_length(trim(new_tracking))<1 or char_length(new_tracking)>100 then
    raise exception 'Invalid order fields';
  end if;
  update public.orders set channel=trim(new_channel),tracking=upper(trim(new_tracking)),status=new_status,updated_at=now()
  where id=target_order and organization_id=tenant;
  insert into public.audit_logs(organization_id,actor_id,action,resource,details)
  values(tenant,actor,'order.operational_update',target_order::text,jsonb_build_object('old_status',old_status,'new_status',new_status));
  return target_order;
end; $$;
revoke all on function public.update_operational_order(uuid,uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.update_operational_order(uuid,uuid,uuid,text,text,text) to service_role;
