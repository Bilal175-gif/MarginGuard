-- Make workspace creation idempotent for a verified authenticated user.
create or replace function public.create_workspace(org_name text) returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  new_org uuid;
  existing_org uuid;
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select organization_id
  into existing_org
  from public.memberships
  where user_id=current_user_id
  order by created_at asc
  limit 1;

  if existing_org is not null then
    return existing_org;
  end if;

  if char_length(trim(org_name)) < 2 or char_length(trim(org_name)) > 100 then
    raise exception 'Invalid organization name';
  end if;

  insert into public.organizations(name)
  values(trim(org_name))
  returning id into new_org;

  insert into public.memberships(organization_id,user_id,role)
  values(new_org,current_user_id,'owner');

  insert into public.profiles(id,display_name)
  values(
    current_user_id,
    coalesce((select raw_user_meta_data->>'full_name' from auth.users where id=current_user_id),'')
  )
  on conflict(id) do update set display_name=excluded.display_name;

  insert into public.margin_policies(organization_id)
  values(new_org)
  on conflict(organization_id) do nothing;

  insert into public.couriers(organization_id,name,settlement_days,agreed_fee_minor)
  values
    (new_org,'TCS',7,18000),
    (new_org,'Leopards',7,18000),
    (new_org,'PostEx',7,18000),
    (new_org,'Trax',7,18000)
  on conflict(organization_id,name) do nothing;

  return new_org;
end;
$$;

revoke all on function public.create_workspace(text) from public;
grant execute on function public.create_workspace(text) to authenticated;
