# Day 2 submission status — MarginGuard

Team: Zepra-tech · Competition: IntraTech 3.0 · Problem #1

Public URL: https://marginguard-intratech.vercel.app/ (verify the newest deployment before presenting).
GitHub: https://github.com/Bilal175-gif/MarginGuard
Architecture: https://marginguard-intratech.vercel.app/architecture

Implemented in source: public landing page, live account forms, protected workspace routes, tenant and role checks, SQL schema/RLS, server-side order margin validation, atomic order and settlement posting functions, reconciliation persistence, ledger reads, reports and audit APIs. The original finance and reconciliation engines remain.

The Supabase project has not yet been connected or migrated. The current public demo uses fictional browser-local data. The live backend must not be represented as production verified until Supabase migrations, Vercel secrets, authentication redirects and the acceptance tests are complete.

Remaining: database connection and migration verification; production auth and persistence tests; CSV import/export; order editing with reversing ledger entries; invitation flow; complete multi-item settlement UI; production tenant and clerk tests; comprehensive responsive review.

Test results and commit hashes should be added only after final verification. No demonstration passwords belong in this file.
