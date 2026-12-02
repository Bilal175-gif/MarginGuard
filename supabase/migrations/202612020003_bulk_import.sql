create or replace function public.import_financial_orders(payloads jsonb) returns uuid[]
language plpgsql security definer set search_path=public as $$
declare item jsonb; ids uuid[] := '{}'; new_id uuid;
begin
  if jsonb_typeof(payloads)<>'array' or jsonb_array_length(payloads)<1 or jsonb_array_length(payloads)>1000 then
    raise exception 'Import must contain 1 to 1000 rows';
  end if;
  for item in select value from jsonb_array_elements(payloads) loop
    new_id := public.create_financial_order(item);
    ids := array_append(ids,new_id);
  end loop;
  return ids;
end; $$;
revoke all on function public.import_financial_orders(jsonb) from public, anon, authenticated;
grant execute on function public.import_financial_orders(jsonb) to service_role;
