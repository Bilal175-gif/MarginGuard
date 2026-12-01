/** Planned HTTP boundary. All amounts are integer PKR paisa. */
export type Method = "GET" | "POST" | "PATCH";
export type ApiResult<T> = { requestId: string; data: T } | { requestId: string; error: { code: string; message: string } };
export type Contract = {
  method: Method; path: string; purpose: string; ownerOnly: boolean;
  request: Record<string, unknown>; response: unknown; validation: string;
};
const order = { reference: "LG-10482", tracking: "TR-10482", courierId: "courier-demo", payment: "COD", taxpayer: "active", items: [{ productId: "product-demo", quantity: 1, unitPrice: 400000, unitCost: 280000 }], discount: 0, shipping: 22000, packaging: 5000, other: 0 };
const policy = { minimumProfit: 0, minimumMarginBps: 500 };
const batch = { courierId: "courier-demo", reference: "NOV-07", lines: [{ tracking: "TR-10482", amount: 370000 }] };
const page = { limit: 25, cursor: null };
const list = (item: unknown) => ({ items: [item], nextCursor: null });
function define(method: Method, path: string, purpose: string, request: Record<string, unknown>, response: unknown, validation: string, ownerOnly = false): Contract {
  return { method, path: "/api/" + path, purpose, request, response, validation, ownerOnly };
}
export const endpoints = [
  define("GET","auth/session","Read session",{}, { role: "owner", organizationId: "demo-org" },"Valid session and active membership."),
  define("GET","dashboard/summary","Summarize period",{from:"2026-11-01",to:"2026-11-30"},{revenue:400000, profit:85000},"Ordered ISO dates. Clerk receives operational counts only."),
  define("GET","orders","List orders",page,list({reference:order.reference}),"Cursor must belong to tenant. Limit 1–100."),
  define("POST","orders","Register order",order,{id:"order-demo",reference:order.reference},"Unique reference, positive quantity, valid costs and margin."),
  define("GET","orders/:id","Read order",{},order,"Tenant-owned order identifier."),
  define("PATCH","orders/:id","Edit draft",{discount:2000,version:1},{...order,discount:2000,version:2},"Editable state, matching version and policy compliance."),
  define("POST","orders/import","Import order rows",{rows:[order]},{accepted:1,errors:[]},"Validate every normalized row and reject duplicate references."),
  define("GET","courier-batches","List courier batches",page,list({reference:batch.reference}),"Bounded cursor pagination."),
  define("POST","courier-batches","Register settlement",batch,{id:"batch-demo",rowCount:1},"Tenant courier, unique batch reference and nonnegative receipt."),
  define("POST","courier-batches/import","Import a payout batch",{...batch},{accepted:1,errors:[]},"Bounded file, allowed columns and unique source line IDs."),
  define("GET","reconciliation","List reconciliation results",page,list({id:"rec-demo",variance:0,status:"matched"}),"Allowed status and tenant-scoped cursor."),
  define("GET","reconciliation/:id","Inspect a match",{},{id:"rec-demo",actual:370000,expected:370000,variance:0},"Tenant-owned reconciliation identifier."),
  define("POST","reconciliation/run","Compare courier receipts",{batchId:"batch-demo"},{matched:1,exceptions:0},"Existing tenant batch and unique posting key."),
  define("POST","margins/validate","Evaluate proposed discount",order,{approved:true,profit:85000,estimatedTax:8000},"Valid order inputs and active policy version."),
  define("GET","ledger","Read financial postings",page,list({kind:"receipt",amount:370000}),"Immutable postings in selected period.",true),
  define("GET","tax-ledger","Read withholding estimates",page,list({rateBps:200,amount:8000}),"Known payment method and taxpayer status.",true),
  define("GET","reports","Aggregate financial results",{from:"2026-11-01",to:"2026-11-30"},{revenue:400000,profit:85000},"Ordered dates and bounded period.",true),
  define("GET","audit-logs","Read financial activity",page,list({action:"order.created",resource:"order-demo"}),"Tenant-scoped cursor and valid action filter.",true),
  define("GET","settings/margin-policy","Read margin policy",{},policy,"Active membership in requested organization.",true),
  define("PATCH","settings/margin-policy","Version margin policy",{...policy,version:1},{...policy,version:2},"Nonnegative profit, margin 0–10000 bps and matching version.",true),
];
export const entities: Record<string, { fields: string; parents: string[] }> = {
  organizations: { fields:"name, currency", parents:[] },
  profiles: { fields:"display_name, auth_user_id", parents:[] },
  organization_members: { fields:"role, active", parents:["organizations","profiles"] },
  products: { fields:"sku, unit_cost", parents:["organizations"] },
  couriers: { fields:"name, fee_schedule", parents:["organizations"] },
  tax_rules: { fields:"version, status, payment, rate_bps, effective_at", parents:["organizations"] },
  margin_policies: { fields:"version, minimum_profit, minimum_margin_bps", parents:["organizations"] },
  orders: { fields:"reference, tracking, status, policy_snapshot", parents:["organizations","couriers","margin_policies","tax_rules"] },
  order_items: { fields:"quantity, unit_price, unit_cost_snapshot", parents:["orders","products"] },
  courier_batches: { fields:"reference, idempotency_key, received_at", parents:["organizations","couriers"] },
  settlement_items: { fields:"source_line, tracking, actual_payout", parents:["courier_batches"] },
  reconciliation_records: { fields:"expected_payout, variance, resolution", parents:["orders","settlement_items"] },
  ledger_entries: { fields:"event_key, account, signed_amount, reverses_id", parents:["organizations","orders","reconciliation_records"] },
  audit_logs: { fields:"request_id, action, resource, result, recorded_at", parents:["organizations","organization_members"] },
};
