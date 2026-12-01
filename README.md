# MarginGuard

**COD reconciliation and margin leak guard for Pakistani e-commerce sellers.**

## Executive summary

MarginGuard is a planned multi-tenant portal for reconciling orders against courier payouts, explaining deductions, and preventing discounts that breach a seller's profit policy. Phase 1 establishes requirements and a minimal buildable project; financial operations are not implemented.

## Official selected problem statement

**IntraTech 3.0, Problem #1 — E-Commerce COD Reconciliation & Margin Leak Guard Portal.** Pakistani e-commerce sellers see gross sales on store dashboards, but bank payouts are reduced by courier deductions, return shipping fees, unauthorized discounts, and withholding taxes. Staff must log or upload orders and courier payout batches. The final system must enforce backend pricing rules, generate ledgers, and isolate Business Owner and Billing Clerk accounts.

## Business challenges and proposed solution

Gross sales are often mistaken for cash received or profit. Tracking numbers may be missing or duplicated, fees can exceed agreed amounts, and returns can incur two shipping legs. Spreadsheets obscure edits. MarginGuard will retain source records, match orders to settlements, calculate expected payouts and contribution profit, flag exceptions, and preserve auditable adjustments. Server-side policy checks will precede order acceptance.

## Objectives and stakeholders

Objectives: explain payout variances; block loss-making discounts; show sales, cash, returns, and profit separately; preserve calculation evidence; isolate organizations.

| Persona | Need |
| --- | --- |
| Business Owner | Set financial policy, inspect margin and cash flow, resolve exceptions, supervise clerks. |
| Billing Clerk | Enter/import orders and settlements, reconcile permitted records, report discrepancies. |
| Operations/courier contacts | Supply order, tracking, return, and settlement evidence through authorized staff. |

## Roles and permission matrix

All access is scoped to the user's organization. Clerks edit only permitted orders. Posted ledgers are corrected by adjustments, never deletion.

| Action | Business Owner | Billing Clerk |
| --- | --- | --- |
| View organization dashboard, revenue, costs, contribution profit | Yes | No |
| View orders and courier settlements | Yes | Permitted records |
| Create/update orders; import CSV | Yes | Permitted records |
| Record batches; reconcile; report discrepancies | Yes | Yes |
| Review reconciliation discrepancies | Yes | Permitted records |
| Configure minimum profit and discount policy | Yes | No |
| View tax ledgers and restricted reports | Yes | No |
| Review audit logs; manage authorized clerks | Yes | No |
| Delete posted ledgers; self-promote; access other organizations | No | No |

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-001 | Authenticate users and enforce server-side role and organization authorization. |
| FR-002 | Create, view, and update permitted orders with price, quantity, costs, payment method, tax status, tracking number. |
| FR-003 | Import order CSV with schema validation, row errors, and duplicate handling. |
| FR-004 | Record courier settlement batches with payout, fee, tax, and tracking details. |
| FR-005 | Match settlement rows to orders by organization and normalized tracking number; flag ambiguity. |
| FR-006 | Detect completed COD orders missing payment after the settlement window. |
| FR-007 | Detect repeated settlement references or multiple payouts for one order. |
| FR-008 | Flag deductions above expected fees or configured tolerance. |
| FR-009 | Reject negative-margin discounts or those below minimum profit. |
| FR-010 | Calculate maximum safe discount; never return a negative allowance. |
| FR-011 | Estimate withholding tax by payment method and taxpayer status. |
| FR-012 | Generate traceable ledgers for orders, settlements, tax, returns, adjustments. |
| FR-013 | Calculate return loss with both freight legs and assessed inventory loss. |
| FR-014 | Report revenue, costs, profit, payouts, cash flow, and exceptions separately. |
| FR-015 | Keep append-only audit events with actor, organization, time, action, and record references. |
| FR-016 | Display an eventual architecture page with data flow, trust boundaries, and services. |

## Non-functional requirements

| Area | Acceptance target for implemented system |
| --- | --- |
| Application security | Server-side input validation and default-deny authorization; no client secrets. |
| Architecture security | Route Handlers enforce policy; constraints and RLS add a database boundary. |
| Tenant isolation | Automated cross-organization read/write tests return no data or authorization failure. |
| Financial accuracy | Exact decimal or integer-paisa values; deterministic rounding; fixture calculations match. |
| Data integrity | Idempotent imports, unique organization-scoped IDs, transactional posting, immutable posted ledgers. |
| Performance | Target p95 <2 seconds for common dashboard queries at 10,000 orders per organization. |
| Responsive design | Main controls work at 360 px and desktop widths. |
| Accessibility | Keyboard support, visible focus, labeled inputs, meaningful errors; target WCAG 2.2 AA. |
| Maintainability | Strict TypeScript, lint, documented formulas, financial and authorization tests. |
| Scalability | Organization indexes, pagination, bounded import batches. |
| Error handling | Row-level import feedback, retry-safe operations, stable error codes, no sensitive client errors. |
| Freemium constraints | Monitor Vercel/Supabase free-tier storage, bandwidth, and execution limits. |

## Core business workflows

1. **Order creation:** input → validation → discount eligibility check → tax calculation → registration → financial record. A failed policy check stops registration.
2. **Courier reconciliation:** batch upload → validation → tracking match → expected payout → actual comparison → discrepancy detection → result. Ambiguous matches require review.
3. **Margin protection:** price and costs → proposed discount → contribution profit → policy evaluation → approve or block. Day 2 enforcement is server-side.
4. **Returned order:** return registration → outbound and return shipping cost → inventory recovery assessment → financial adjustment → audit record.

## Financial business rules

All formulas apply per order line. Monetary inputs must be nonnegative, quantity a positive integer, and discount no greater than gross revenue.

- **Gross revenue** = unit selling price × quantity.
- **Discounted revenue** = gross revenue − discount amount. It is neither cash received nor profit.
- **Estimated withholding tax** = discounted revenue × applicable rate for a completed sale. Competition assumptions: active taxpayer 1% digital / 2% COD; non-filer 2% digital / 4% COD. These are competition-provided assumptions, not verified legal advice.
- **Expected COD payout** = collectible COD amount − courier deductions − applicable withholding tax. Collectible COD is the amount collected for the seller, normally discounted revenue for a fully collected COD order, excluding prepaid amounts. A fee or tax already included in a deduction is not subtracted again.
- **Settlement variance** = actual payout − expected payout. A negative value flags a shortfall for investigation.
- **Contribution profit** = discounted revenue − product cost − packaging cost − courier costs − other applicable costs − estimated withholding tax. Courier costs are economic expenses whether prepaid or withheld; count each cost once.
- **Contribution margin %** = contribution profit ÷ discounted revenue × 100. At zero discounted revenue it is **not applicable**.
- **Cash flow** records money actually received or paid. Actual payout is a settlement amount; neither substitutes for recognized revenue or contribution profit.

Returned orders do not count as completed sales. Reverse provisional sale/tax entries as appropriate, include outbound and return freight, and distinguish recoverable inventory from actual inventory loss. Do not charge full product cost as a loss when inventory is recoverable.

The server must reject negative values, invalid discounts, negative profit, and profit below the configured minimum. For fixed costs and tax rate `r`, the maximum safe discount is the largest amount satisfying `(gross revenue − discount) × (1 − r) − all applicable costs >= minimum profit`, bounded by gross revenue and rounded down to a paisa. If no amount satisfies policy, reject the order. Re-evaluate when prices, costs, tax status, or payment method change.

Store PKR money as integer paisa or exact database decimal, never binary floating point. Round percentage tax half-up to the nearest paisa once per line and sum rounded lines. Preserve source values, rate, currency, rule version, and calculation inputs for audit. Variance tolerances are explicit settings.

## Scope, limitations, and acceptance criteria

**Day 1 Phase 1:** buildable App Router scaffold, strict TypeScript, Tailwind, ESLint, Git, and this requirements document. No dashboard, APIs, database, auth, real calculations, or production service connection. Tax rates and courier fee schedules require later validation; sample courier data is needed for payment and return edge cases.

Phase 1 acceptance: selected problem, both roles, FR-001–FR-016, measurable quality targets, four workflows, coherent financial rules, development boundaries, and setup are documented; install, lint, and build pass; tracked files contain no secrets.

## Planned technology stack

Next.js App Router, strict TypeScript, Tailwind CSS, ESLint, npm; Next.js Route Handlers for APIs and policy; Supabase PostgreSQL, Supabase Auth, and PostgreSQL Row Level Security for durable data and tenant isolation; Vercel hosting. No production services are connected in Phase 1.

## Day 1 and Day 2 roadmap

| Stage | Deliverable |
| --- | --- |
| Day 1 Phase 1 | Problem and scope, requirements, rules, scaffold, validation, Git commit. |
| Day 1 later phases | Architecture/data model, screen plan, sample data, sequencing after authorization. |
| Day 2 | Auth/RLS, orders and settlements, margin policy, reconciliation, ledgers, audit, reports, architecture page, tests. |

## Local development

Use Node.js 20.9+ and npm. Run `npm install`, then `npm run dev` and open `http://localhost:3000`. Check with `npm run lint`, `npx tsc --noEmit`, and `npm run build`. No environment variables are needed for Phase 1. Future credentials belong in local `.env` files or hosting secrets and must never be committed.

## Current implementation status

Day 1 Phase 1 documentation and minimal scaffold only. FR-001–FR-016 describe planned behavior and are not yet implemented.
