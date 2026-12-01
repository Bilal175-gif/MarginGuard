# MarginGuard · IntraTech 3.0 Day 1 submission

| Field | Value |
| --- | --- |
| Team name | To be supplied by the entrant |
| Format | To be supplied by the entrant |
| Member names and roll numbers | To be supplied by the entrant |
| Selected problem | Problem #1 — E-Commerce COD Reconciliation & Margin Leak Guard Portal |
| GitHub repository | https://github.com/Bilal175-gif/MarginGuard |
| Live staging URL | Deployment URL will be recorded in the final execution report after verification |
| Freemium stack | Next.js, TypeScript, Vercel, planned Supabase PostgreSQL and Auth |

## Phase checklist

- [x] Day1-P1 problem statement, scope, financial rules, project scaffold
- [x] Day1-P2 architecture, security design, database plan, API contracts, visible architecture route
- [x] Day1-P3 frontend, demo middleware, local quality checks
- [ ] Production deployment and public route verification

## Screenshots

Capture the deployed `/architecture` route at desktop width. Capture the owner overview, mobile overview, reconciliation center and a blocked discount in Margin Guard. Use browser screenshots of the running application. Store evidence outside source control unless required by organizers.

## Executed checks

Executed locally on December 1, 2026. TypeScript strict check passed. ESLint passed. Six finance, reconciliation and middleware tests passed. Production build passed. Chromium checked login, owner and clerk dashboards, ten routes, owner route guard, mobile overflow and browser errors. Public deployment checks appear in the final execution report.

## Known limitations

Day 1 accounts, data, financial operations and audit records run in a browser demonstration store. Production identity, authorization, PostgreSQL, Row Level Security and backend financial rules are scheduled for Day 2. Withholding rates are competition assumptions. Team details await the entrant.

## Day 2 roadmap

Implement Supabase Auth and organization membership, tenant-scoped PostgreSQL tables with RLS, protected Route Handlers, atomic financial ledger writes, server-side margin validation, durable reconciliation and audit logging. Verify cross-tenant denial and financial fixtures before production use.
