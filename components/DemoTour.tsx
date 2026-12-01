"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useDemo, type Order } from "@/lib/demo";
import { finance } from "@/lib/finance";
import { DEMO_VISUALS, PERSONAS, getProductImage } from "@/lib/media";

const pkr = (n: number) => "PKR " + Math.round(n).toLocaleString("en-PK");

interface DemoStep {
  id: string;
  badge: string;
  title: string;
  urTitle: string;
  image: string;
  summary: string;
  urSummary: string;
  bullets: string[];
  urBullets: string[];
  href: string;
  cta: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    id: "roles",
    badge: "Step 1 · Access & Roles",
    title: "Switch between Business Owner & Billing Clerk",
    urTitle: "Business Owner aur Billing Clerk roles alag karein",
    image: DEMO_VISUALS.hero,
    summary:
      "MarginGuard isolates organization data by role. Business Owners see full profit, tax ledgers, reports, and policy settings; Billing Clerks focus on daily orders, settlements, and reconciliation.",
    urSummary:
      "Business Owner ko poora profit, tax ledger aur policy controls milte hain, jabke Billing Clerk sirf orders, courier batches aur reconciliation handle karta hai.",
    bullets: [
      "Ayesha Khan (Owner) controls margin rules, reports, and audit logs.",
      "Hamza Ali (Clerk) records orders and reconciles courier payouts.",
      "Every write records a timestamped, immutable audit trail event.",
    ],
    urBullets: [
      "Ayesha Khan (Owner) profit policy, reports aur audit logs manage karti hain.",
      "Hamza Ali (Clerk) daily orders aur courier settlements record karta hai.",
      "Har action ka permanent audit log save hota hai.",
    ],
    href: "/login",
    cta: "Try Role Login",
  },
  {
    id: "overview",
    badge: "Step 2 · Profit Intelligence",
    title: "Separate Gross Sales from Actual Profit & Cash",
    urTitle: "Gross Sales aur asli Profit ka farq dekhein",
    image: DEMO_VISUALS.hero,
    summary:
      "Store dashboards often celebrate high gross sales even when courier deductions, returns, and tax wipe out profit. The Overview dashboard splits Revenue, Contribution Profit, Expected COD, and Actual Payout.",
    urSummary:
      "Store par zyada sales ka matlab hamesha munafa nahi hota. Overview mein Revenue, Contribution Profit, Expected COD aur Actual Payout alag-alag dikhte hain.",
    bullets: [
      "Spot negative-margin loss orders immediately in the review table.",
      "Compare Expected COD vs Actual Cash Received side by side.",
      "Inspect cost composition: Product, Courier, Tax, and Packaging.",
    ],
    urBullets: [
      "Loss-making orders turant red alert mein nazar aate hain.",
      "Expected COD payout aur asli received cash compare karein.",
      "Product, Courier aur Tax costs ka breakdown donut chart mein dekhein.",
    ],
    href: "/dashboard",
    cta: "Open Profit Overview",
  },
  {
    id: "orders",
    badge: "Step 3 · Order Register",
    title: "Log Orders or Bulk-Import CSVs with Validation",
    urTitle: "Orders add karein ya CSV se 500 orders upload karein",
    image: DEMO_VISUALS.orders,
    summary:
      "Add single orders or upload a CSV of up to 500 rows. MarginGuard validates tracking numbers, courier names, and checks your discount policy before admitting any order.",
    urSummary:
      "Ek order add karein ya CSV file se 500 tak orders import karein. Duplicate tracking ya loss wale discount automatic block ho jate hain.",
    bullets: [
      "Download the ready CSV template and preview rows before saving.",
      "Track COD vs Digital payments and Active vs Non-filer tax status.",
      "Click any order ID to inspect full per-order cost & fee breakdown.",
    ],
    urBullets: [
      "Ready CSV template download karein aur upload se pehle preview dekhein.",
      "Har order par COD/Digital aur Active/Non-filer tax status set hota hai.",
      "Kisi bhi order par click karke mukammal kharcha dekhein.",
    ],
    href: "/orders",
    cta: "Explore Orders",
  },
  {
    id: "margin",
    badge: "Step 4 · Margin Guard",
    title: "Block Loss-Making Discounts Before Approval",
    urTitle: "Nuqsan dene wale discounts pehle hi block karein",
    image: DEMO_VISUALS.marginGuard,
    summary:
      "Use Smart Margin Guard before approving any promotional discount. Drag the discount slider to see live Contribution Profit, Withholding Tax, Break-even Price, and Maximum Safe Discount.",
    urSummary:
      "Kisi bhi customer ko discount dene se pehle slider ghuma kar check karein ke order profit mein hai ya loss mein — aur maximum safe discount kitna hai.",
    bullets: [
      "Automatically blocks discounts that breach minimum profit or margin %.",
      "One-click 'Use maximum safe discount' button snaps to safe limit.",
      "Convert approved quotes directly into pending orders.",
    ],
    urBullets: [
      "Minimum profit policy todne wala discount automatic block hota hai.",
      "Ek click mein 'Maximum safe discount' apply kar sakte hain.",
      "Approved quote seedha pending order mein save ho jata hai.",
    ],
    href: "/margin-guard",
    cta: "Test Margin Guard",
  },
  {
    id: "reconcile",
    badge: "Step 5 · COD Reconciliation",
    title: "Catch Missing, Duplicate & Underpaid Courier Cash",
    urTitle: "Couriers ke missing aur kam mile paise pakrein",
    image: DEMO_VISUALS.reconcile,
    summary:
      "Record payout batches from Leopards, TCS, PostEx, or Trax and click Run Reconciliation. The engine matches tracking IDs and flags Missing, Duplicate, Underpaid, Overpaid, or Excess Deduction variances.",
    urSummary:
      "Leopards, TCS, PostEx ya Trax ki settlement batch upload karke Reconciliation chalayein. Missing, Duplicate aur zyada katoti wale orders foran pakre jate hain.",
    bullets: [
      "Every discrepancy shows exact expected vs actual payout in PKR.",
      "Add investigation notes and mark disputes resolved with audit trail.",
      "Track historical reconciliation runs and open exception totals.",
    ],
    urBullets: [
      "Har discrepancy mein expected aur actual payout ka exact farq dikhta hai.",
      "Investigation note likh kar disputes resolve mark kar sakte hain.",
      "Har reconciliation run ki history aur summary mehfooz rehti hai.",
    ],
    href: "/reconciliation",
    cta: "Open Reconciliation",
  },
  {
    id: "tax",
    badge: "Step 6 · Tax & Audit",
    title: "Track Withholding Tax, Return Losses & Audit Trail",
    urTitle: "Tax ledger, return losses aur audit logs dekhein",
    image: DEMO_VISUALS.taxAudit,
    summary:
      "Inspect estimated withholding tax (1%/2%/4%), evaluate return losses including both outbound and return freight legs, export CSV reports, and audit every workspace change.",
    urSummary:
      "Active aur Non-filer withholding tax, returned parcels ka double kiraya, CSV financial reports aur mukammal audit logs ek jagah dekhein.",
    bullets: [
      "Returned orders never inflate revenue and track double-leg freight.",
      "Export Tax Ledger and Financial Reports to CSV in one click.",
      "Immutable audit trail logs actor, role, request ID, and timestamp.",
    ],
    urBullets: [
      "Return orders sales mein count nahi hote aur double freight track hota hai.",
      "Tax ledger aur financial reports ek click mein CSV export karein.",
      "Har tabdeeli ka actor, role aur request ID audit log mein save hota hai.",
    ],
    href: "/tax-ledger",
    cta: "Open Tax Ledger",
  },
];

const SANDBOX_ITEMS = [
  { name: "Embroidered kurta", price: 4500, cost: 2500, courierFee: 220, packaging: 80 },
  { name: "Canvas weekender", price: 5400, cost: 3100, courierFee: 260, packaging: 95 },
  { name: "Stoneware cup set", price: 3600, cost: 2050, courierFee: 240, packaging: 110 },
  { name: "Leather cardholder", price: 2900, cost: 1450, courierFee: 180, packaging: 60 },
];

export interface TourStep {
  target: string;
  title: string;
  description: string;
  href?: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="brand-org"]',
    title: "1. Active Business Workspace",
    description:
      "This is your isolated business tenant (Lahore Goods). Every order, courier batch, tax rate, and audit event stays scoped to this store.",
  },
  {
    target: '[data-tour="nav-links"]',
    title: "2. Complete Workflow Sidebar",
    description:
      "Move through Overview, Orders, Courier Settlements, Reconciliation, Smart Margin Guard, Tax Ledger, Reports, and our How-to-Use Demo Hub.",
  },
  {
    target: '[data-tour="profile-avatar"]',
    title: "3. Real Avatar & Role Switcher",
    description:
      "Click your avatar anytime to switch between Ayesha Khan (Business Owner) and Hamza Ali (Billing Clerk) and see how permissions adapt.",
  },
  {
    target: '[data-tour="topbar-tools"]',
    title: "4. Demo Guide, Alerts & Quick Import",
    description:
      "Launch this Guided Tour anytime, search screens, inspect open payout alerts, toggle dark/light theme, or import order CSVs directly.",
  },
  {
    target: '[data-tour="kpi-metrics"]',
    title: "5. Profit vs Cash Metrics",
    description:
      "Compare Contribution Profit, Revenue, Expected COD Payout, and Actual Received Cash side by side so hidden courier deductions never surprise you.",
  },
  {
    target: '[data-tour="needs-review"]',
    title: "6. Action Queue & Loss Alerts",
    description:
      "Click any alert card here to inspect loss-making orders, resolve missing or underpaid courier payouts, or check a discount in Smart Margin Guard.",
  },
  {
    target: '[data-tour="ai-fab"]',
    title: "7. Meet Mina AI — Your Avatar Guide",
    description:
      "Click Mina's avatar in the bottom-right corner anytime! Ask questions in English or Roman Urdu, calculate safe discounts, or check live discrepancies.",
  },
];

/** Interactive visual Demo Hub & How-to-Use sandbox component. */
export function DemoShowcase({
  link,
  onStartTour,
  onOpenAi,
}: {
  link: (s: string) => string;
  onStartTour: () => void;
  onOpenAi: (prompt?: string) => void;
}) {
  const demo = useDemo();
  const router = useRouter();
  const [lang, setLang] = useState<"en" | "ur">("en");
  const [stepIdx, setStepIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);
  const [discount, setDiscount] = useState(500);
  const [method, setMethod] = useState<"COD" | "Digital">("COD");
  const [taxpayer, setTaxpayer] = useState<"Active" | "Non-filer">("Active");

  const activeStep = DEMO_STEPS[stepIdx];
  const sampleItem = SANDBOX_ITEMS[itemIdx];

  const sandboxOrder: Order = {
    id: "DEMO-101",
    product: sampleItem.name,
    channel: "Shopify",
    date: "2026-11-30",
    quantity: 1,
    price: sampleItem.price,
    cost: sampleItem.cost,
    discount,
    courierFee: sampleItem.courierFee,
    packaging: sampleItem.packaging,
    other: 0,
    returnFee: 0,
    stockLoss: 0,
    method,
    taxpayer,
    courier: demo.policy.couriers[0] || "Leopards",
    tracking: "PK990012",
    status: "Delivered",
  };
  const forecast = finance(sandboxOrder, demo.policy);

  const sampleFlags = demo.results.slice(0, 4);

  async function enterAs(role: "Owner" | "Clerk") {
    await demo.login(role);
    router.push(role === "Clerk" ? "/clerk/dashboard" : "/dashboard");
  }

  return (
    <div className="mg-demo-hub">
      <section className="mg-demo-hero">
        <div>
          <div className="mg-demo-ai-pill">
            <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} />
            <span>
              <b>Mina AI</b> · Interactive How-to-Use Walkthrough
            </span>
          </div>
          <span className="mg-kicker">INTERACTIVE PRODUCT DEMO</span>
          <h1>
            {lang === "ur"
              ? "Samjhein ke MarginGuard har rupaya aur courier payout kaise bachata hai"
              : "See how MarginGuard protects every rupee & courier payout"}
          </h1>
          <p>
            {lang === "ur"
              ? "Naye user hain? Neeche 6 visual steps, live discount sandbox aur real team avatars ke zariye 2 minute mein poora system samjhein."
              : "First time here? Walk through the 6 visual steps below, test a live discount in the sandbox, or launch the guided spotlight tour across the live workspace."}
          </p>
          <div className="mg-welcome-actions">
            <button type="button" className="mg-primary" onClick={onStartTour}>
              <Play size={15} /> {lang === "ur" ? "Live Spotlight Tour Shuru Karein" : "Start Live Spotlight Tour"}
            </button>
            <button
              type="button"
              className="mg-btn-outline"
              onClick={() => onOpenAi(lang === "ur" ? "MarginGuard kaise use karein?" : "How do I use MarginGuard?")}
            >
              <Sparkles size={15} /> {lang === "ur" ? "Mina AI se Poochhein" : "Ask Mina AI"}
            </button>
            <button
              type="button"
              className="mg-btn-outline"
              onClick={() => setLang(lang === "en" ? "ur" : "en")}
            >
              {lang === "en" ? "Switch to Roman Urdu" : "Switch to English"}
            </button>
          </div>
        </div>
        <div className="mg-demo-hero-media">
          <img src={DEMO_VISUALS.hero} alt="MarginGuard Pakistani E-commerce COD protection overview" />
          <span className="mg-welcome-art-badge">PKR · COD Reconciliation &amp; Margin Guard</span>
        </div>
      </section>

      <section>
        <div className="mg-pagehead" style={{ marginBottom: 12 }}>
          <div>
            <span className="mg-kicker">STEP 1 · PICK A DEMO PERSONA</span>
            <h2 style={{ margin: "4px 0", fontSize: 21 }}>
              {lang === "ur" ? "Kisi bhi role ke avatar se workspace test karein" : "Explore with real role avatars"}
            </h2>
          </div>
        </div>
        <div className="mg-demo-personas">
          {(["Owner", "Clerk"] as const).map((role) => {
            const p = PERSONAS[role];
            const isCurrent = demo.session?.role === role;
            return (
              <div className="mg-demo-persona-card" key={role}>
                <img src={p.avatar} alt={`${p.name} — ${p.title}`} />
                <div className="mg-demo-persona-info">
                  <small>{p.badge}</small>
                  <b>
                    {p.name} · {p.title}
                  </b>
                  <p>{p.summary}</p>
                  <div>
                    <button
                      type="button"
                      className={isCurrent ? "mg-btn-outline" : "mg-primary"}
                      onClick={() => void enterAs(role)}
                    >
                      {isCurrent ? "Open active dashboard" : `Sign in as ${p.name.split(" ")[0]}`} <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mg-demo-steps-card">
        <div className="mg-cardhead" style={{ marginBottom: 0 }}>
          <div>
            <span className="mg-kicker">STEP-BY-STEP WEBSITE WALKTHROUGH</span>
            <h2>
              {lang === "ur" ? "Har feature kaise kaam karta hai (6 Steps)" : "How to use MarginGuard in 6 visual steps"}
            </h2>
          </div>
          <div className="mg-actions">
            <button
              type="button"
              className="mg-btn-outline"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="mg-primary"
              onClick={() => setStepIdx((i) => (i + 1) % DEMO_STEPS.length)}
            >
              Next <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="mg-demo-step-tabs" role="tablist" aria-label="Demo steps">
          {DEMO_STEPS.map((s, idx) => (
            <button
              type="button"
              key={s.id}
              role="tab"
              aria-selected={idx === stepIdx}
              className={`mg-demo-step-tab ${idx === stepIdx ? "active" : ""}`}
              onClick={() => setStepIdx(idx)}
            >
              <span>{s.badge}</span>
              <b>{lang === "ur" ? s.urTitle : s.title}</b>
            </button>
          ))}
        </div>

        <div className="mg-demo-step-stage">
          <div className="mg-demo-step-img">
            <img src={activeStep.image} alt={activeStep.title} />
          </div>
          <div className="mg-demo-step-body">
            <span className="mg-kicker">{activeStep.badge}</span>
            <h3>{lang === "ur" ? activeStep.urTitle : activeStep.title}</h3>
            <p>{lang === "ur" ? activeStep.urSummary : activeStep.summary}</p>
            <ul className="mg-demo-checklist">
              {(lang === "ur" ? activeStep.urBullets : activeStep.bullets).map((item) => (
                <li key={item}>
                  <CheckCircle2 size={16} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mg-welcome-actions">
              <Link href={link(activeStep.href.replace(/^\//, ""))} className="mg-primary">
                {activeStep.cta} <ArrowRight size={14} />
              </Link>
              <button
                type="button"
                className="mg-btn-outline"
                onClick={() => onOpenAi(`Explain ${activeStep.title}`)}
              >
                <Sparkles size={14} /> Ask Mina about this
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mg-demo-sandbox-grid">
        <div className="mg-card">
          <div className="mg-cardhead">
            <div>
              <span className="mg-kicker">LIVE SANDBOX · TRY IT NOW</span>
              <h2>Smart Margin Guard simulator</h2>
              <p>Pick a product &amp; drag the discount slider to see live profit protection.</p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginBottom: 14 }}>
            {SANDBOX_ITEMS.map((item, idx) => (
              <button
                type="button"
                key={item.name}
                className={`mg-role-card ${idx === itemIdx ? "active" : ""}`}
                onClick={() => {
                  setItemIdx(idx);
                  setDiscount(Math.min(discount, item.price));
                }}
              >
                <img src={getProductImage(item.name)} alt={item.name} />
                <div>
                  <b>{item.name}</b>
                  <span>Price {pkr(item.price)}</span>
                </div>
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              Proposed discount: <b>{pkr(discount)}</b> (Max safe:{" "}
              {forecast.maxDiscount === null ? "None" : pkr(forecast.maxDiscount)})
              <input
                type="range"
                min={0}
                max={sampleItem.price}
                step={50}
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                style={{ width: "100%", marginTop: 6 }}
              />
            </label>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className={method === "COD" ? "mg-primary" : "mg-btn-outline"}
                onClick={() => setMethod("COD")}
              >
                COD ({taxpayer === "Active" ? demo.policy.rates.activeCOD : demo.policy.rates.nonFilerCOD}% tax)
              </button>
              <button
                type="button"
                className={method === "Digital" ? "mg-primary" : "mg-btn-outline"}
                onClick={() => setMethod("Digital")}
              >
                Digital ({taxpayer === "Active" ? demo.policy.rates.activeDigital : demo.policy.rates.nonFilerDigital}% tax)
              </button>
              <button
                type="button"
                className="mg-btn-outline"
                onClick={() => setTaxpayer(taxpayer === "Active" ? "Non-filer" : "Active")}
              >
                Taxpayer: {taxpayer}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: forecast.approved ? "#dff5ed" : "#fee6e6",
                color: forecast.approved ? "#105837" : "#9e2424",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {forecast.approved ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                <div>
                  <b style={{ display: "block", fontSize: 13 }}>
                    {forecast.approved ? "Approved by Margin Guard" : "Blocked — Margin Leak"}
                  </b>
                  <span style={{ fontSize: 12 }}>{forecast.reason}</span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <b style={{ display: "block", fontSize: 16 }}>{pkr(forecast.profit)}</b>
                <span style={{ fontSize: 11 }}>{forecast.margin.toFixed(1)}% margin</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mg-card">
          <div className="mg-cardhead">
            <div>
              <span className="mg-kicker">LIVE RECONCILIATION PREVIEW</span>
              <h2>Courier discrepancy examples</h2>
              <p>Real flagged records currently detected in your demo data.</p>
            </div>
            <Link href={link("reconciliation")}>
              Inspect all <ArrowRight size={14} />
            </Link>
          </div>
          <img
            src={DEMO_VISUALS.reconcile}
            alt="Courier COD reconciliation preview"
            style={{
              width: "100%",
              height: 150,
              objectFit: "cover",
              borderRadius: 9,
              border: "1px solid var(--border)",
            }}
          />
          <div className="mg-demo-flag-list">
            {sampleFlags.map((r) => (
              <div className="mg-demo-flag-row" key={r.key}>
                <div>
                  <b>
                    {r.tracking} · {r.courier}
                  </b>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    Expected {pkr(r.expected)} vs Actual {pkr(r.actual)}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className={`wf-pill ${r.status === "Matched" ? "good" : "warn"}`}>{r.status}</span>
                  <div
                    className={r.variance < 0 ? "mg-neg" : r.variance > 0 ? "mg-pos" : ""}
                    style={{ fontSize: 11, fontWeight: 700, marginTop: 3 }}
                  >
                    {r.variance >= 0 ? "+" : ""}
                    {pkr(r.variance)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

/** Floating Spotlight Tour overlay guiding users across live UI landmarks. */
export function SpotlightTour({
  active,
  step,
  onStep,
  onClose,
  onGoOverview,
}: {
  active: boolean;
  step: number;
  onStep: (next: number) => void;
  onClose: () => void;
  onGoOverview: () => void;
}) {
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const current = TOUR_STEPS[step];

  useEffect(() => {
    if (!active || !current) return;
    const measure = () => {
      const el = document.querySelector(current.target);
      if (!el) {
        setRect(null);
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) {
        setRect(null);
        return;
      }
      setRect({
        left: Math.max(6, box.left - 6),
        top: Math.max(6, box.top - 6),
        width: box.width + 12,
        height: box.height + 12,
      });
    };

    const timer = setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [active, step, current]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && step < TOUR_STEPS.length - 1) onStep(step + 1);
      if (e.key === "ArrowLeft" && step > 0) onStep(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, step, onStep, onClose]);

  if (!active || !current) return null;

  const isLast = step === TOUR_STEPS.length - 1;
  const cardStyle: React.CSSProperties = rect
    ? {
        left: Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - 404)),
        top:
          rect.top + rect.height + 240 < window.innerHeight
            ? rect.top + rect.height + 14
            : Math.max(14, rect.top - 230),
      }
    : {
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
      };

  return (
    <>
      {!rect && <div className="mg-tour-scrim" onClick={onClose} />}
      {rect && (
        <div
          className="mg-tour-ring"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        />
      )}
      <div className="mg-tour-card" style={cardStyle} role="dialog" aria-label={current.title}>
        <div className="mg-tour-head">
          <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} />
          <div>
            <small>
              Mina AI Guide · Step {step + 1} of {TOUR_STEPS.length}
            </small>
            <b>{current.title}</b>
          </div>
          <button type="button" className="mg-tour-close" aria-label="Close tour" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <p className="mg-tour-desc">{current.description}</p>

        {!rect && (
          <button type="button" className="mg-btn-outline" onClick={onGoOverview}>
            <Compass size={14} /> Open Overview to highlight this widget
          </button>
        )}

        <div className="mg-tour-foot">
          <div className="mg-tour-dots" aria-hidden="true">
            {TOUR_STEPS.map((s, i) => (
              <span key={s.target} className={i === step ? "active" : ""} />
            ))}
          </div>
          <div className="mg-tour-btns">
            {step > 0 && (
              <button type="button" className="mg-btn-outline" onClick={() => onStep(step - 1)}>
                Back
              </button>
            )}
            <button
              type="button"
              className="mg-primary"
              onClick={() => (isLast ? onClose() : onStep(step + 1))}
            >
              {isLast ? "Finish Tour" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
