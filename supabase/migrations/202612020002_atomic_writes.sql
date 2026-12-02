create or replace function public.create_financial_order(payload jsonb) returns uuid
language plpgsql security definer set search_path=public as $$
declare new_id uuid; org uuid := (payload->>'organization_id')::uuid;
  gross bigint; net bigint; costs bigint; expected_profit bigint; expected_payout bigint; order_status text := payload->>'status';
begin
  gross := (payload->>'price_minor')::bigint * (payload->>'quantity')::bigint;
  net := gross - (payload->>'discount_minor')::bigint;
  if net<0 then raise exception 'Discount exceeds gross amount'; end if;
  costs := (payload->>'cost_minor')::bigint*(payload->>'quantity')::bigint
    +(payload->>'courier_fee_minor')::bigint+(payload->>'packaging_minor')::bigint+(payload->>'other_minor')::bigint;
  if order_status='Delivered' then
    expected_profit := net-costs-(payload->>'tax_minor')::bigint;
    expected_payout := case when payload->>'method'='COD' then net-(payload->>'courier_fee_minor')::bigint-(payload->>'tax_minor')::bigint else 0 end;
    if (payload->>'revenue_minor')::bigint<>net then raise exception 'Revenue snapshot mismatch'; end if;
  elsif order_status='Returned' then
    expected_profit := -((payload->>'packaging_minor')::bigint+(payload->>'courier_fee_minor')::bigint+(payload->>'other_minor')::bigint+(payload->>'return_fee_minor')::bigint+(payload->>'stock_loss_minor')::bigint);
    expected_payout := 0;
  elsif order_status='Cancelled' then
    expected_profit := -((payload->>'packaging_minor')::bigint+(payload->>'courier_fee_minor')::bigint+(payload->>'other_minor')::bigint+(payload->>'stock_loss_minor')::bigint);
    expected_payout := 0;
  else
    expected_profit := 0; expected_payout := 0;
  end if;
  if (payload->>'profit_minor')::bigint<>expected_profit or (payload->>'expected_payout_minor')::bigint<>expected_payout then
    raise exception 'Financial snapshot mismatch';
  end if;
  if order_status<>'Delivered' and ((payload->>'revenue_minor')::bigint<>0 or (payload->>'tax_minor')::bigint<>0) then
    raise exception 'Revenue snapshot mismatch';
  end if;
  insert into public.orders (
    organization_id,reference,tracking,product_id,courier_id,channel,ordered_on,delivered_on,status,method,taxpayer,quantity,
    price_minor,cost_minor,discount_minor,courier_fee_minor,packaging_minor,other_minor,return_fee_minor,stock_loss_minor,
    tax_rate_bps,revenue_minor,profit_minor,expected_payout_minor,created_by
  ) values (
    org,payload->>'reference',payload->>'tracking',(payload->>'product_id')::uuid,(payload->>'courier_id')::uuid,
    payload->>'channel',(payload->>'ordered_on')::date,(payload->>'delivered_on')::date,payload->>'status',payload->>'method',payload->>'taxpayer',
    (payload->>'quantity')::integer,(payload->>'price_minor')::bigint,(payload->>'cost_minor')::bigint,
    (payload->>'discount_minor')::bigint,(payload->>'courier_fee_minor')::bigint,(payload->>'packaging_minor')::bigint,
    (payload->>'other_minor')::bigint,(payload->>'return_fee_minor')::bigint,(payload->>'stock_loss_minor')::bigint,
    (payload->>'tax_rate_bps')::integer,(payload->>'revenue_minor')::bigint,(payload->>'profit_minor')::bigint,
    (payload->>'expected_payout_minor')::bigint,(payload->>'created_by')::uuid
  ) returning id into new_id;
  insert into public.order_items(organization_id,order_id,product_id,quantity,unit_price_minor,unit_cost_minor)
  values(org,new_id,(payload->>'product_id')::uuid,(payload->>'quantity')::integer,(payload->>'price_minor')::bigint,(payload->>'cost_minor')::bigint);
  insert into public.financial_ledger(organization_id,order_id,kind,amount_minor,source_key)
  select org,new_id,kind,amount, new_id::text||':'||kind from (
    values
      ('gross_sale',(payload->>'price_minor')::bigint*(payload->>'quantity')::bigint),
      ('discount',-(payload->>'discount_minor')::bigint),
      ('product_cost',-(payload->>'cost_minor')::bigint*(payload->>'quantity')::bigint),
      ('courier_fee',-(payload->>'courier_fee_minor')::bigint),
      ('packaging',-(payload->>'packaging_minor')::bigint),
      ('other',-(payload->>'other_minor')::bigint),
      ('estimated_withholding',-(payload->>'tax_minor')::bigint)
  ) as entries(kind,amount) where amount<>0 and payload->>'status'='Delivered';
  if payload->>'status' in ('Returned','Cancelled') then
    insert into public.financial_ledger(organization_id,order_id,kind,amount_minor,source_key)
    select org,new_id,kind,amount,new_id::text||':'||kind from (
      values
        ('return_outbound_fee',-(payload->>'courier_fee_minor')::bigint),
        ('return_packaging',-(payload->>'packaging_minor')::bigint),
        ('return_other',-(payload->>'other_minor')::bigint),
        ('stock_loss',-(payload->>'stock_loss_minor')::bigint),
        ('return_fee',case when payload->>'status'='Returned' then -(payload->>'return_fee_minor')::bigint else 0 end)
    ) as entries(kind,amount) where amount<>0;
  end if;
  insert into public.audit_logs(organization_id,actor_id,action,resource,details)
  values(org,(payload->>'created_by')::uuid,'order.create',new_id::text,jsonb_build_object('reference',payload->>'reference'));
  return new_id;
end; $$;
revoke all on function public.create_financial_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_financial_order(jsonb) to service_role;

create or replace function public.create_settlement_batch(payload jsonb) returns uuid
language plpgsql security definer set search_path=public as $$
declare new_id uuid; org uuid := (payload->>'organization_id')::uuid; item jsonb; item_id uuid;
begin
  insert into public.courier_batches(organization_id,reference,courier_id,settled_on,import_hash,created_by)
  values(org,payload->>'reference',(payload->>'courier_id')::uuid,(payload->>'settled_on')::date,payload->>'import_hash',(payload->>'created_by')::uuid)
  returning id into new_id;
  for item in select value from jsonb_array_elements(payload->'items') loop
    insert into public.settlement_items(organization_id,batch_id,tracking,actual_minor,deductions_minor,withholding_minor,partial)
    values(org,new_id,item->>'tracking',(item->>'actual_minor')::bigint,(item->>'deductions_minor')::bigint,
      (item->>'withholding_minor')::bigint,coalesce((item->>'partial')::boolean,false)) returning id into item_id;
    insert into public.financial_ledger(organization_id,batch_id,kind,amount_minor,source_key)
    values(org,new_id,'courier_payout',(item->>'actual_minor')::bigint,item_id::text||':courier_payout');
    if (item->>'withholding_minor')::bigint > 0 then
      insert into public.financial_ledger(organization_id,batch_id,kind,amount_minor,source_key)
      values(org,new_id,'actual_withholding',-(item->>'withholding_minor')::bigint,item_id::text||':actual_withholding');
    end if;
  end loop;
  insert into public.audit_logs(organization_id,actor_id,action,resource,details)
  values(org,(payload->>'created_by')::uuid,'settlement.create',new_id::text,jsonb_build_object('reference',payload->>'reference'));
  return new_id;
end; $$;
revoke all on function public.create_settlement_batch(jsonb) from public, anon, authenticated;
grant execute on function public.create_settlement_batch(jsonb) to service_role;
