# MarginGuard architecture

## Deployment status

The repository contains the live full-stack implementation and SQL migrations. A Supabase project, applied migrations and Vercel environment variables are still required before the backend can be called live. The public `/demo` route is an isolated browser-only prototype.

## Request flow

```text
Browser → Next.js App Router / same-origin API → Supabase Auth user verification
        → membership and role lookup → Zod input validation
        → trusted products, courier fees and margin policy
        → lib/finance.ts / lib/reconcile.ts → PostgreSQL
```

The user session comes from Supabase SSR cookies. API handlers use `auth.getUser()` rather than trusting browser roles. Each protected request loads a membership and derives its organization ID. Owner-only handlers return 403 to clerks. Unauthenticated requests return 401. Database errors return safe messages. Private API responses use `Cache-Control: no-store`.

## Data and tenant boundaries

`supabase/migrations/202612020001_initial.sql` defines profiles, organizations, memberships, margin policies, products, couriers, orders, order items, courier batches, settlement items, reconciliation records, financial ledger, audit logs and invitations. UUIDs identify rows. Monetary snapshots use integer minor units. Tenant-owned child rows use organization keys and composite foreign keys. Unique order, tracking, batch and ledger source keys prevent accidental replay.

RLS policies permit tenant-scoped reads and owner-only ledger/audit reads. Direct mutations from anon/authenticated database clients are revoked. A server-only service role executes writes after API authorization. `create_financial_order` and `create_settlement_batch` are PostgreSQL functions so each related mutation commits or rolls back together. Their execute privilege is limited to `service_role`. The service role key must never be sent to the browser.

`create_workspace` is the only authenticated database function that creates an organization. It checks `auth.uid()` and refuses a second workspace for the same account. Existing organization membership cannot be self-assigned. Invitations have a schema but their acceptance workflow is not yet implemented.

## Financial model

`lib/finance.ts` is retained from Day 1. It converts PKR form inputs into integer paisa, uses half-up withholding rounding, checks minimum contribution profit and margin, and computes the maximum safe discount by binary search. Server order creation reloads trusted cost, agreed courier fee and margin policy before calling it. Tax rates are competition assumptions: active taxpayer 1% digital / 2% COD; non-filer 2% digital / 4% COD. Estimated withholding is separate from actual recorded withholding.

The ledger records signed order and settlement amounts with unique source keys. Historical ledger rows cannot be edited or deleted by browser clients. A full reversing-entry workflow for order edits is not yet implemented, so live order editing is disabled rather than silently rewriting history.

`lib/reconcile.ts` is retained. The server maps actual tenant orders and settlement items into its input, excludes undued missing payouts based on courier settlement days, and upserts comparison records. Investigation notes and resolution actions are saved and audited. Opening an investigation never counts as recovered cash. Repeated reconciliation does not post new ledger entries.

## API inventory

The route inventory is maintained in `lib/architecture.ts` and displayed at `/architecture`. Currently implemented: session, workspace creation, dashboard summary, order list/create/read, product list/create, courier list, settlement list/create, reconciliation list/run/update, margin validation, ledger, tax ledger, reports, audit logs, margin policy read/update and health. Missing: order edits, CSV import/export, invitations and complete settlement fee management.

## Public and private experiences

`/` is a public landing page. Its charts and parcel figures are explicitly labelled samples. `/signup` and `/login` use Supabase Auth when configured. `/workspace/setup` creates an organization after email verification. Protected routes are server-rendered with user and membership checks. The separate `/demo` route has fictional browser-local data and simulated personas. The guide in that demo is rule-based and is labelled as a product guide.

## Verification required

Before production acceptance, apply migrations, configure Supabase/Vercel variables and Auth redirects, then test signup, wrong-password rejection, order persistence after refresh, direct API margin rejection, clerk 403 responses, cross-tenant RLS, reconciliation outcomes, ledger idempotency and mobile/theme layouts in production. No such live verification is claimed by this document before it is performed.
