-- MarginGuard: tenant-owned financial records. Apply in a new Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(), name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','clerk')),
  created_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);
create index if not exists memberships_user_idx on public.memberships(user_id);

create table if not exists public.margin_policies (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  min_profit_minor bigint not null default 0 check (min_profit_minor >= 0),
  min_margin_bps integer not null default 0 check (min_margin_bps between 0 and 10000),
  rates jsonb not null default '{"activeCOD":2,"activeDigital":1,"nonFilerCOD":4,"nonFilerDigital":2}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  sku text not null, name text not null, trusted_cost_minor bigint not null check (trusted_cost_minor >= 0),
  active boolean not null default true, unique (organization_id,sku), unique (organization_id,id)
);
create table if not exists public.couriers (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, settlement_days integer not null default 7 check (settlement_days between 0 and 90),
  agreed_fee_minor bigint check (agreed_fee_minor >= 0),
  unique (organization_id,name), unique (organization_id,id)
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null, tracking text not null, product_id uuid,
  courier_id uuid, channel text not null, ordered_on date not null, delivered_on date,
  status text not null check (status in ('Pending','Shipped','Delivered','Returned','Cancelled')),
  constraint delivered_date_required check (status<>'Delivered' or delivered_on is not null),
  method text not null check (method in ('COD','Digital')),
  taxpayer text not null check (taxpayer in ('Active','Non-filer')),
  quantity integer not null check (quantity between 1 and 10000),
  price_minor bigint not null check (price_minor >= 0), cost_minor bigint not null check (cost_minor >= 0),
  discount_minor bigint not null check (discount_minor >= 0), courier_fee_minor bigint not null check (courier_fee_minor >= 0),
  packaging_minor bigint not null check (packaging_minor >= 0), other_minor bigint not null check (other_minor >= 0),
  return_fee_minor bigint not null check (return_fee_minor >= 0), stock_loss_minor bigint not null check (stock_loss_minor >= 0),
  tax_rate_bps integer not null check (tax_rate_bps between 0 and 10000),
  revenue_minor bigint not null, profit_minor bigint not null, expected_payout_minor bigint not null,
  created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organization_id,reference), unique (organization_id,tracking), unique (organization_id,id),
  foreign key (organization_id,product_id) references public.products(organization_id,id),
  foreign key (organization_id,courier_id) references public.couriers(organization_id,id)
);
create index if not exists orders_org_date_idx on public.orders(organization_id,ordered_on desc,id desc);
create index if not exists orders_org_status_idx on public.orders(organization_id,status);
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null,
  order_id uuid not null, product_id uuid, quantity integer not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0), unit_cost_minor bigint not null check (unit_cost_minor >= 0),
  foreign key (organization_id,order_id) references public.orders(organization_id,id) on delete cascade,
  foreign key (organization_id,product_id) references public.products(organization_id,id)
);
create table if not exists public.courier_batches (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null, courier_id uuid not null, settled_on date not null,
  import_hash text, created_by uuid references auth.users(id), created_at timestamptz not null default now(),
  unique (organization_id,reference), unique (organization_id,id),
  foreign key (organization_id,courier_id) references public.couriers(organization_id,id)
);
create unique index if not exists courier_batches_import_idx on public.courier_batches(organization_id,import_hash) where import_hash is not null;
create table if not exists public.settlement_items (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null,
  batch_id uuid not null, tracking text not null, actual_minor bigint not null check (actual_minor >= 0),
  deductions_minor bigint not null check (deductions_minor >= 0), withholding_minor bigint not null default 0 check (withholding_minor >= 0),
  partial boolean not null default false,
  foreign key (organization_id,batch_id) references public.courier_batches(organization_id,id) on delete cascade
);
create index if not exists settlement_items_tracking_idx on public.settlement_items(organization_id,tracking);
create table if not exists public.reconciliation_records (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  record_key text not null, order_id uuid, expected_minor bigint not null, actual_minor bigint not null,
  deductions_minor bigint not null, variance_minor bigint not null, status text not null, flags text[] not null default '{}',
  note text not null default '', resolved boolean not null default false, resolved_by uuid references auth.users(id),
  resolved_at timestamptz, updated_at timestamptz not null default now(), unique (organization_id,record_key),
  foreign key (organization_id,order_id) references public.orders(organization_id,id)
);
create table if not exists public.financial_ledger (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid, batch_id uuid, kind text not null, amount_minor bigint not null,
  source_key text not null, created_at timestamptz not null default now(),
  unique (organization_id,source_key),
  foreign key (organization_id,order_id) references public.orders(organization_id,id),
  foreign key (organization_id,batch_id) references public.courier_batches(organization_id,id)
);
create index if not exists ledger_org_date_idx on public.financial_ledger(organization_id,created_at desc);
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id), action text not null, resource text not null,
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists audit_org_date_idx on public.audit_logs(organization_id,created_at desc);
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null, role text not null check (role in ('owner','clerk')),
  token_hash text not null unique, expires_at timestamptz not null, accepted_at timestamptz,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now()
);

-- Client reads are tenant-limited. All financial writes go through validated server APIs.
create or replace function public.is_org_member(org uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.memberships where organization_id=org and user_id=auth.uid());
$$;
create or replace function public.is_org_owner(org uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.memberships where organization_id=org and user_id=auth.uid() and role='owner');
$$;
revoke all on function public.is_org_member(uuid), public.is_org_owner(uuid) from public;
grant execute on function public.is_org_member(uuid), public.is_org_owner(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.margin_policies enable row level security;
alter table public.products enable row level security;
alter table public.couriers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.courier_batches enable row level security;
alter table public.settlement_items enable row level security;
alter table public.reconciliation_records enable row level security;
alter table public.financial_ledger enable row level security;
alter table public.audit_logs enable row level security;
alter table public.invitations enable row level security;

create policy "profile self read" on public.profiles for select to authenticated using (id=auth.uid());
create policy "organization member read" on public.organizations for select to authenticated using (public.is_org_member(id));
create policy "membership self or owner read" on public.memberships for select to authenticated using (user_id=auth.uid() or public.is_org_owner(organization_id));
create policy "policy member read" on public.margin_policies for select to authenticated using (public.is_org_member(organization_id));
create policy "products member read" on public.products for select to authenticated using (public.is_org_member(organization_id));
create policy "couriers member read" on public.couriers for select to authenticated using (public.is_org_member(organization_id));
create policy "orders member read" on public.orders for select to authenticated using (public.is_org_member(organization_id));
create policy "items member read" on public.order_items for select to authenticated using (public.is_org_member(organization_id));
create policy "batches member read" on public.courier_batches for select to authenticated using (public.is_org_member(organization_id));
create policy "settlements member read" on public.settlement_items for select to authenticated using (public.is_org_member(organization_id));
create policy "reconciliation member read" on public.reconciliation_records for select to authenticated using (public.is_org_member(organization_id));
create policy "ledger owner read" on public.financial_ledger for select to authenticated using (public.is_org_owner(organization_id));
create policy "audit owner read" on public.audit_logs for select to authenticated using (public.is_org_owner(organization_id));
create policy "invitations owner read" on public.invitations for select to authenticated using (public.is_org_owner(organization_id));

-- Never grant direct browser mutation of financial tables or history.
revoke insert, update, delete on all tables in schema public from anon, authenticated;

-- A new verified user can create one organization as owner, never join an existing one.
create or replace function public.create_workspace(org_name text) returns uuid
language plpgsql security definer set search_path=public as $$
declare new_org uuid; current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'Authentication required'; end if;
  if char_length(trim(org_name)) < 2 or char_length(org_name)>100 then raise exception 'Invalid organization name'; end if;
  if exists(select 1 from public.memberships where user_id=current_user_id) then raise exception 'Workspace already exists'; end if;
  insert into public.organizations(name) values(trim(org_name)) returning id into new_org;
  insert into public.memberships(organization_id,user_id,role) values(new_org,current_user_id,'owner');
  insert into public.profiles(id,display_name) values(current_user_id,coalesce((select raw_user_meta_data->>'full_name' from auth.users where id=current_user_id),'')) on conflict(id) do nothing;
  insert into public.margin_policies(organization_id) values(new_org);
  insert into public.couriers(organization_id,name,agreed_fee_minor) values(new_org,'TCS',18000),(new_org,'Leopards',18000),(new_org,'PostEx',18000),(new_org,'Trax',18000);
  return new_org;
end; $$;
revoke all on function public.create_workspace(text) from public;
grant execute on function public.create_workspace(text) to authenticated;
