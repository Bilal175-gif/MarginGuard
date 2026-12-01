# MarginGuard architecture

The public engineering console at `/architecture` exposes the system map, planned API contracts, relational model and role matrix. Day 1 runs on fictional data in the browser. Day 2 adds authoritative authentication, storage and financial posting. One Next.js application keeps deployment costs and transaction boundaries manageable for small Pakistani merchants.

## System context

```mermaid
flowchart LR
 Owner[Business Owner] --> Portal[MarginGuard]
 Clerk[Billing Clerk] --> Portal
 Courier[Courier payout files] --> Portal
 Portal --> Reports[Exception queue and financial reports]
```

## Container and component design

```mermaid
flowchart LR
 subgraph Browser
 UI[React workspace] --> Client[Typed client and interceptors]
 Client --> Mock[Day 1 demo adapter]
 end
 Client -. Day 2 HTTPS .-> Handler[Next.js Route Handler on Vercel]
 Handler --> Auth[Supabase Auth and membership]
 Handler --> Domain[Domain services]
 Domain --> DB[(Supabase PostgreSQL with RLS)]
```

```mermaid
flowchart TD
 Order[Order management] --> Margin[Margin policy evaluation]
 Margin --> Tax[Withholding calculation]
 Batch[Settlement import] --> Match[Reconciliation by courier and tracking]
 Match --> Journal[Ledger posting]
 Order --> Journal
 Journal --> Audit[Audit event]
 Journal --> Reporting[Financial reporting]
```

## Planned data model

All tables have UUID primary keys. All tenant records carry organization_id and a unique composite key (organization_id, id). Child foreign keys include organization_id, including optional links from unresolved settlements. Profiles link uniquely to auth.users. Every membership is unique on organization and profile. Identifiers in examples are readable placeholders for UUIDs.

```mermaid
erDiagram
 organizations ||--o{ organization_members : has
 profiles ||--o{ organization_members : joins
 organizations ||--o{ products : owns
 organizations ||--o{ couriers : hires
 organizations ||--o{ tax_rules : versions
 organizations ||--o{ margin_policies : versions
 organizations ||--o{ orders : owns
 couriers ||--o{ orders : ships
 margin_policies ||--o{ orders : governs
 tax_rules ||--o{ orders : prices
 orders ||--|{ order_items : contains
 products ||--o{ order_items : identifies
 couriers ||--o{ courier_batches : issues
 courier_batches ||--|{ settlement_items : contains
 orders o|--o{ reconciliation_records : matches
 settlement_items o|--o{ reconciliation_records : explains
 orders o|--o{ ledger_entries : originates
 reconciliation_records o|--o{ ledger_entries : adjusts
 organization_members ||--o{ audit_logs : acts
```

Use unique tenant-scoped keys for product SKU, order reference, batch source reference and source line. Index tenant + courier + normalized tracking, status + date within tenant, and audit time. Check quantity > 0, monetary inputs >= 0, basis points within 0–10000, discounts within gross, and supported statuses. Each order stores its item costs, fee schedule, tax rate and policy version. Effective dates and immutable versions preserve historical results. Persist exact paisa and signed variance. Reverse posted entries through linked adjustments.

## Planned endpoint contracts

The shared catalog in `lib/architecture.ts` specifies method, path, roles, request fields, response fields and validation per operation. The console renders these contracts as searchable request/response examples. Every operation derives its tenant from verified membership. A supplied ID must resolve within that tenant. List requests accept scoped cursors and bounded page size. Successful reads and updates return HTTP 200, creations return 201. Each response includes requestId plus data or a sanitized error object with code and message.

| Method | Path | Roles | Operation and validation |
|---|---|---|---|
| GET | `/api/auth/session` | Owner, Clerk | Read session. Valid session and active membership. |
| GET | `/api/dashboard/summary` | Owner, Clerk | Summarize period. Ordered ISO dates. Clerk receives operational counts only. |
| GET | `/api/orders` | Owner, Clerk | List orders. Cursor must belong to tenant. Limit 1–100. |
| POST | `/api/orders` | Owner, Clerk | Register order. Unique reference, positive quantity, valid costs and margin. |
| GET | `/api/orders/:id` | Owner, Clerk | Read order. Tenant-owned order identifier. |
| PATCH | `/api/orders/:id` | Owner, Clerk | Edit draft. Editable state, matching version and policy compliance. |
| POST | `/api/orders/import` | Owner, Clerk | Import order rows. Validate every normalized row and reject duplicate references. |
| GET | `/api/courier-batches` | Owner, Clerk | List courier batches. Bounded cursor pagination. |
| POST | `/api/courier-batches` | Owner, Clerk | Register settlement. Tenant courier, unique batch reference and nonnegative receipt. |
| POST | `/api/courier-batches/import` | Owner, Clerk | Import a payout batch. Bounded file, allowed columns and unique source line IDs. |
| GET | `/api/reconciliation` | Owner, Clerk | List reconciliation results. Allowed status and tenant-scoped cursor. |
| GET | `/api/reconciliation/:id` | Owner, Clerk | Inspect a match. Tenant-owned reconciliation identifier. |
| POST | `/api/reconciliation/run` | Owner, Clerk | Compare courier receipts. Existing tenant batch and unique posting key. |
| POST | `/api/margins/validate` | Owner, Clerk | Evaluate proposed discount. Valid order inputs and active policy version. |
| GET | `/api/ledger` | Owner | Read financial postings. Immutable postings in selected period. |
| GET | `/api/tax-ledger` | Owner | Read withholding estimates. Known payment method and taxpayer status. |
| GET | `/api/reports` | Owner | Aggregate financial results. Ordered dates and bounded period. |
| GET | `/api/audit-logs` | Owner | Read financial activity. Tenant-scoped cursor and valid action filter. |
| GET | `/api/settings/margin-policy` | Owner | Read margin policy. Active membership in requested organization. |
| PATCH | `/api/settings/margin-policy` | Owner | Version margin policy. Nonnegative profit, margin 0–10000 bps and matching version. |

## Authentication, authorization and boundaries

Day 1 uses simulated identities. In Day 2 the server verifies the signed session, checks active tenant membership and derives permissions before validation, domain logic and database access. Enforce RLS with membership predicates on SELECT and WITH CHECK on writes. Clerks can manage permitted orders and reconciliation operations. Owners can additionally manage policy and read reports, financial and tax ledgers and audit history. Neither role can promote itself, read across organizations or delete postings. Deny table mutations for policy versions, audit and journal rows outside the authorized posting path.

| Threat | Control | Verification |
|---|---|---|
| Tenant ID substitution | Server-derived tenant and composite FKs plus RLS | Attempt cross-tenant reads, inserts and referenced IDs |
| Role manipulation | Verified session and membership in every protected handler | Exercise owner endpoints as a clerk |
| Replay and duplicate settlement | Tenant-scoped idempotency key, unique source reference, atomic posting | Retry concurrently and compare ledger counts |
| CSV formula or markup injection | Bound size and row counts, validate field types, neutralize spreadsheet formulas on export, render escaped text | Import adversarial cells and inspect exports |
| SQL injection | Parameterized queries, validated sorts and filters | Reject unknown fields and sort keys |
| CSRF and session theft | Secure HttpOnly SameSite cookies and origin checks on mutations | Submit cross-origin mutation and expired session |
| Resource exhaustion | Rate-limit by identity and tenant, cap page and import sizes | Exercise limits and Retry-After |
| Audit tampering | Restrict journal writes to transaction routines, deny update/delete, retain backups | Try direct mutations and restore a test snapshot |

Private database credentials belong in server-only Vercel settings. Keep environment files ignored. Limit public configuration to intended public identifiers and never ship service credentials in browser bundles. Logs carry request ID and operation outcome with sensitive payloads omitted.

## Financial workflow and integrity

Store unit price and unit cost separately from order-level packaging, outbound freight and other incurred costs. Gross is unit price times quantity. Subtract discount for discounted revenue and apply the snapshotted competition rate. Round withholding once per line half-up to a paisa. Active taxpayer digital/COD rates are 1%/2%, and non-filer digital/COD rates are 2%/4%. Subtract costs and tax once to obtain contribution profit. Margin is undefined at zero revenue. Evaluate profit and margin thresholds on exact amounts and find the largest feasible whole-paisa discount. Block invalid quantities, excessive discounts and negative profit. Returned and cancelled orders contribute zero completed revenue. Charge incurred freight, including return freight, and unrecoverable inventory only.

Match a batch row by tenant, courier and tracking. Flag duplicates, missing orders, missing payments after the collection window, excess deductions and under/overpayments. Expected COD payout equals collectible COD less settlement fees and withholding. Variance equals actual less expected payout. Record ambiguous matches for human review. Order and settlement posting must atomically persist domain changes, journal lines, idempotency receipt and audit event. Lock the affected records and compare versions before editing. Reject a repeated key with different payload as a conflict and replay a successful receipt for identical retries.

## Frontend middleware, errors and verification

The UI delegates operations to a typed client. Request interception adds trace and demo-session metadata, normalizes inputs and validates schemas. The replaceable adapter executes local demo operations. Response interception maps validation and conflicts to actionable field messages. An expired session prompts login. Day 2 handlers must repeat all security and pricing checks independently.

| Status | Meaning |
|---|---|
| 400 / 422 | Malformed encoding / invalid business values |
| 401 / 403 | Missing or expired session / insufficient membership or role |
| 404 / 409 | Unknown tenant-scoped record / duplicate or stale version |
| 429 / 500 | Rate limit / sanitized unexpected failure |

Deploy Day 1 to Vercel's free tier from GitHub, with build-time TypeScript and lint checks. Day 2 adds Supabase Auth and PostgreSQL under free-tier quotas. Monitor bandwidth, storage, query time and compute. Use pagination, bounded imports and indexed tenant queries. Before release, test tax rounding, zero revenue, returns, margin boundaries, reconciliation retries, role guards, CSV validation, mobile navigation and both demo sessions. Day 2 sequence: create tenant schema and RLS fixtures, wire verified sessions, implement transactional writes, replace mock adapter with HTTP, then test isolation and replay under concurrency.
