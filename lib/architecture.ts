/** API routes present in the repository. Deployment requires Supabase configuration. */
export type Method = "GET" | "POST" | "PATCH";
export type Contract = { method: Method; path: string; purpose: string; ownerOnly: boolean; request: Record<string, unknown>; response: unknown; validation: string };
const exampleOrder = {reference:"MG-10428",tracking:"PK8076001",productId:"<product UUID>",courierId:"<courier UUID>",channel:"Storefront",date:"2026-12-02",status:"Delivered",method:"COD",taxpayer:"Active",quantity:1,price:3490,discount:349,packaging:65,other:45,returnFee:0,stockLoss:0};
function route(method:Method,path:string,purpose:string,request:Record<string,unknown>,response:unknown,validation:string,ownerOnly=false):Contract{return {method,path:"/api/"+path,purpose,request,response,validation,ownerOnly};}
export const endpoints:Contract[]=[
 route("GET","health","Deployment configuration status",{},{status:"configuration_required"},"No secrets or user data are returned."),
 route("GET","auth/session","Authenticated session and membership",{},{authenticated:true,membership:{role:"owner"}},"Supabase verified user; membership read from PostgreSQL."),
 route("POST","workspace","Create an organization",{name:"Example Store"},{organizationId:"<UUID>"},"Verified account can create only its first organization."),
 route("GET","dashboard/summary","Live financial summary",{},{orders:3,revenueMinor:349000},"Verified tenant membership."),
 route("GET","orders","Search and paginate orders",{page:1,q:"MG-10428"},{items:[],total:0},"Bounded to 100 rows and the authenticated organization."),
 route("POST","orders","Create validated order",exampleOrder,{id:"<UUID>"},"Trusted cost, courier fee, tax snapshot and policy calculated on server."),
 route("GET","orders/:id","Read one order",{},{id:"<UUID>"},"Tenant-owned UUID."),
 route("GET","products","List trusted products",{},[],"Tenant membership."),
 route("POST","products","Create trusted product",{sku:"SKU-1",name:"Canvas bag",cost:1800},{id:"<UUID>"},"Business Owner only.",true),
 route("GET","couriers","List agreed fee schedules",{},[],"Tenant membership."),
 route("GET","courier-batches","List settlement batches",{page:1},{items:[],total:0},"Tenant membership and bounded page."),
 route("POST","courier-batches","Record settlement atomically",{reference:"ST-001",courierId:"<UUID>",date:"2026-12-02",items:[{tracking:"PK8076001",actual:2972,deductions:180,withholding:0,partial:false}]},{id:"<UUID>"},"Unique reference and import fingerprint; nonnegative paisa amounts."),
 route("GET","reconciliation","Read saved comparisons",{page:1},{items:[],total:0},"Tenant membership."),
 route("POST","reconciliation/run","Compare orders and settlements",{},{matched:0,exceptions:0},"Settlement aging and existing finance engine; upsert on stable key."),
 route("PATCH","reconciliation/:id","Add investigation note or resolve",{note:"Courier contacted",resolved:false},{id:"<UUID>"},"Tenant-owned discrepancy; resolution audit recorded."),
 route("POST","margins/validate","Server margin decision",exampleOrder,{approved:true},"Trusted costs and owner policy; no browser-supplied totals."),
 route("GET","ledger","Read immutable postings",{page:1},{items:[],total:0},"Business Owner only.",true),
 route("GET","tax-ledger","Read withholding entries",{},[],"Business Owner only.",true),
 route("GET","reports","Monthly summary",{},[],"Business Owner only.",true),
 route("GET","audit-logs","Read activity history",{},[],"Business Owner only.",true),
 route("GET","settings/margin-policy","Read margin thresholds",{},{min_profit_minor:0,min_margin_bps:0},"Tenant membership."),
 route("PATCH","settings/margin-policy","Update margin thresholds",{minProfit:500,minMargin:15},{min_profit_minor:50000},"Business Owner only.",true),
];
export const entities:Record<string,{fields:string;parents:string[]}>= {
 organizations:{fields:"id, name, created_at",parents:[]},
 profiles:{fields:"id, display_name",parents:[]},
 memberships:{fields:"organization_id, user_id, role",parents:["organizations","profiles"]},
 margin_policies:{fields:"organization_id, min_profit_minor, min_margin_bps, rates",parents:["organizations"]},
 products:{fields:"organization_id, sku, trusted_cost_minor",parents:["organizations"]},
 couriers:{fields:"organization_id, name, settlement_days, agreed_fee_minor",parents:["organizations"]},
 orders:{fields:"reference, tracking, financial snapshots",parents:["organizations","products","couriers"]},
 order_items:{fields:"quantity, unit_price_minor, unit_cost_minor",parents:["orders","products"]},
 courier_batches:{fields:"reference, settled_on, import_hash",parents:["organizations","couriers"]},
 settlement_items:{fields:"tracking, actual_minor, deductions_minor, partial",parents:["courier_batches"]},
 reconciliation_records:{fields:"expected_minor, actual_minor, variance_minor, status, note",parents:["orders"]},
 financial_ledger:{fields:"kind, signed amount_minor, unique source_key",parents:["organizations","orders","courier_batches"]},
 audit_logs:{fields:"actor_id, action, resource, details",parents:["organizations","profiles"]},
 invitations:{fields:"email, role, token_hash, expires_at",parents:["organizations","profiles"]},
};
