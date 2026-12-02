# MarginGuard

MarginGuard is Zepra-tech's IntraTech 3.0 prototype for Pakistani ecommerce COD reconciliation and margin protection. The public landing page and an explicitly fictional browser demo are available without an account. A separate live workspace is implemented around Supabase Auth, PostgreSQL, Next.js Route Handlers, tenant membership and server-side financial validation.

## Current deployment status

The live workspace requires an authorized Supabase project. Until its migrations and Vercel environment variables are applied, `/dashboard` shows a setup message, and `/api/health` reports `configuration_required`. The `/demo` workspace remains fictional and browser-local. Do not treat its personas or figures as production authentication or recovered cash.

## Local setup

1. `npm ci`
2. Copy `.env.example` to `.env.local` and fill in your own Supabase project values. Never commit the real file.
3. Apply `supabase/migrations/202612020001_initial.sql` and `202612020002_atomic_writes.sql` to the authorized project in order.
4. Configure Supabase Auth redirect URLs for `http://localhost:3000/auth/callback` and the deployed `/auth/callback` URL. Keep email confirmation enabled.
5. Run `npm run dev`.

Required variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), and server-only `SUPABASE_SERVICE_ROLE_KEY`. The service key must be configured in Vercel for the live APIs; it is never exposed to client code.

## Architecture

- Next.js App Router renders the landing page and protected workspace; Route Handlers serve same-origin `/api/*` requests.
- Supabase Auth verifies the user. PostgreSQL memberships determine Business Owner or Billing Clerk access.
- Row Level Security limits direct reads by organization. Browser table mutations are denied; protected API routes authorize writes and use a server-only key.
- Order creation loads trusted product costs and courier fees, then uses `lib/finance.ts` in integer paisa before an atomic database function inserts the order, items, ledger entries and audit event.
- Courier batch creation is atomic and uses unique references and an import fingerprint.
- Reconciliation uses `lib/reconcile.ts`, honors courier settlement windows, and saves results under stable keys.
- The demo continues using `lib/demo.ts` and fictional `lib/seed.ts` data. It has no access to live organization records.

See [ARCHITECTURE.md](ARCHITECTURE.md) and `/architecture` for the system map and endpoint inventory. Routes in the architecture explorer are source-implemented; actual production operation depends on Supabase configuration and verification.

## Tests

`node --test lib/engine.test.cjs`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` are the project checks. The original six finance and demo tests passed before integration. Live authentication, database persistence, RLS and tenant isolation require an applied Supabase project and must be tested there before claiming production readiness.

## Known limitations

The live UI currently supports individual order and settlement entry. CSV import/export, order edits, invitations and complete multi-item settlement entry remain incomplete. The local demo's sign-in personas are simulated and cannot grant live access. Competition withholding percentages are assumptions for this prototype, not tax advice. No direct courier integration exists.
