import { finance } from "./finance";
import { DEMO_VISUALS } from "./media";
import type { Data, Order } from "./types";

export interface AssistantAction {
  type: "navigate" | "tour" | "demo" | "login";
  label: string;
  href?: string;
  role?: "Owner" | "Clerk";
  step?: number;
}

export interface AssistantMetric {
  label: string;
  value: string;
  tone?: "good" | "bad" | "neutral";
}

export interface AssistantReply {
  text: string;
  image?: string;
  imageCaption?: string;
  metrics?: AssistantMetric[];
  actions?: AssistantAction[];
}

export interface PageGuide {
  title: string;
  summary: string;
  prompts: string[];
}

const pkr = (n: number) => "PKR " + Math.round(n).toLocaleString("en-PK");

/** Returns context-aware quick prompts for the current route. */
export function getPageGuide(page: string): PageGuide {
  switch (page) {
    case "orders":
      return {
        title: "Orders & CSV Register",
        summary: "Log COD/Digital orders or import up to 500 CSV rows at once.",
        prompts: [
          "How do I import orders CSV?",
          "Which orders are losing money?",
          "Show my workspace summary",
          "Start guided tour",
        ],
      };
    case "margin-guard":
      return {
        title: "Smart Margin Guard",
        summary: "Test discounts before order approval to stop profit leakage.",
        prompts: [
          "Test price 4500 cost 2600 discount 1000",
          "How is max safe discount calculated?",
          "Take me to Reconciliation",
          "Start guided tour",
        ],
      };
    case "settlements":
    case "reconciliation":
      return {
        title: "Courier Settlements & Reconciliation",
        summary: "Match courier tracking payouts against expected COD receivables.",
        prompts: [
          "Explain my open payout discrepancies",
          "What do Missing and Excess deduction mean?",
          "Show my workspace summary",
          "Start guided tour",
        ],
      };
    case "tax-ledger":
    case "reports":
      return {
        title: "Tax Ledger & Financial Reports",
        summary: "Inspect withholding tax (1%/2%/4%), return losses, and courier cost share.",
        prompts: [
          "How does withholding tax work?",
          "How much did returns cost us?",
          "Explain gross sales vs profit",
          "Open interactive demo",
        ],
      };
    case "demo":
      return {
        title: "Interactive Product Demo",
        summary: "Walk through all 6 MarginGuard workflows step-by-step.",
        prompts: [
          "Start guided spotlight tour",
          "Show my live workspace numbers",
          "Switch role to Billing Clerk",
          "Test price 5000 cost 3000 discount 900",
        ],
      };
    default:
      return {
        title: "MarginGuard Copilot",
        summary: "Ask Mina AI anything in English or Roman Urdu — live profit, discounts, or a tour.",
        prompts: [
          "How do I use MarginGuard?",
          "What needs my attention right now?",
          "Test price 4500 cost 2600 discount 1100",
          "Explain courier discrepancies",
        ],
      };
  }
}

function summarizeWorkspace(data: Data) {
  const delivered = data.orders.filter((o) => o.status === "Delivered");
  const metrics = delivered.map((o) => ({ order: o, f: finance(o, data.policy) }));
  const revenue = metrics.reduce((s, x) => s + x.f.revenue, 0);
  const profit = metrics.reduce((s, x) => s + x.f.profit, 0);
  const expected = metrics.reduce((s, x) => s + x.f.expected, 0);
  const actual = data.batches.flatMap((b) => b.items).reduce((s, i) => s + i.actual, 0);
  const tax = metrics.reduce((s, x) => s + x.f.tax, 0);
  const returnLoss = data.orders
    .filter((o) => o.status === "Returned")
    .reduce((s, o) => s + finance(o, data.policy).returnLoss, 0);
  const lossOrders = metrics.filter((x) => x.f.profit < 0);
  const openExceptions = data.results.filter(
    (r) => r.status.toLowerCase() !== "matched" && !data.notes[r.key]?.resolved
  );
  const varianceTotal = openExceptions.reduce((s, r) => s + Math.abs(r.variance), 0);
  return {
    deliveredCount: delivered.length,
    totalOrders: data.orders.length,
    revenue,
    profit,
    expected,
    actual,
    payoutGap: Math.max(0, expected - actual),
    tax,
    returnLoss,
    lossOrders,
    openExceptions,
    varianceTotal,
  };
}

function parseWhatIf(query: string): { price: number; cost: number; discount: number; qty: number; method: "COD" | "Digital"; taxpayer: "Active" | "Non-filer" } | null {
  const priceMatch = query.match(/price\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  const costMatch = query.match(/cost\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  const discountMatch = query.match(/discount\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  const qtyMatch = query.match(/(?:qty|quantity)\s*[:=]?\s*(\d+)/i);

  if (!priceMatch && !costMatch && !discountMatch) return null;

  const price = priceMatch ? Number(priceMatch[1]) : 4500;
  const cost = costMatch ? Number(costMatch[1]) : 2600;
  const discount = discountMatch ? Number(discountMatch[1]) : 0;
  const qty = qtyMatch ? Math.max(1, Math.round(Number(qtyMatch[1]))) : 1;
  const method = /digital/i.test(query) ? "Digital" : "COD";
  const taxpayer = /non[-\s]?filer/i.test(query) ? "Non-filer" : "Active";
  return { price, cost, discount, qty, method, taxpayer };
}

/** Generates a context-aware, live-data-backed AI assistant response. */
export function buildAssistantReply(rawQuery: string, page: string, data: Data): AssistantReply {
  const q = rawQuery.trim();
  const lower = q.toLowerCase();
  const stats = summarizeWorkspace(data);

  // 1. Live Discount / Margin simulation
  const whatIf = parseWhatIf(q);
  if (whatIf) {
    try {
      const sampleOrder: Order = {
        id: "SIM-AI",
        product: "Simulation item",
        channel: "Direct",
        date: new Date().toISOString().slice(0, 10),
        quantity: whatIf.qty,
        price: whatIf.price,
        cost: whatIf.cost,
        discount: whatIf.discount,
        courierFee: 220,
        packaging: 80,
        other: 0,
        returnFee: 0,
        stockLoss: 0,
        method: whatIf.method,
        taxpayer: whatIf.taxpayer,
        courier: data.policy.couriers[0] || "Leopards",
        tracking: "SIM-TRACK",
        status: "Delivered",
      };
      const f = finance(sampleOrder, data.policy);
      return {
        text: `${f.approved ? "Approved by Margin Guard" : "Blocked by Margin Guard"} — ${f.reason}.\n\nFor ${whatIf.qty} × ${pkr(whatIf.price)} (cost ${pkr(whatIf.cost)}/unit, courier PKR 220, packaging PKR 80, ${whatIf.taxpayer} ${whatIf.method} tax ${f.rate}%), a discount of ${pkr(whatIf.discount)} leaves ${pkr(f.profit)} contribution profit (${f.margin.toFixed(1)}% margin).${f.maxDiscount !== null ? ` Maximum safe discount is ${pkr(f.maxDiscount)}.` : ""}`,
        image: DEMO_VISUALS.marginGuard,
        imageCaption: "Smart Margin Guard policy simulation",
        metrics: [
          { label: "Verdict", value: f.approved ? "Approved" : "Blocked", tone: f.approved ? "good" : "bad" },
          { label: "Profit", value: pkr(f.profit), tone: f.profit >= 0 ? "good" : "bad" },
          { label: "Max safe discount", value: f.maxDiscount === null ? "None" : pkr(f.maxDiscount) },
          { label: "Expected COD payout", value: f.expected ? pkr(f.expected) : "Prepaid" },
        ],
        actions: [
          { type: "navigate", label: "Open Margin Guard", href: "/margin-guard" },
          { type: "demo", label: "Try Interactive Sandbox" },
        ],
      };
    } catch (err) {
      return {
        text: `I couldn't evaluate those numbers: ${err instanceof Error ? err.message : "Invalid inputs"}. Try something like: "Test price 4500 cost 2600 discount 800".`,
      };
    }
  }

  // 2. Tour / How to use / Demo guide (English & Roman Urdu)
  if (/(tour|walkthrough|how to use|how do i use|kaise|samjha|guide|tutorial|demo|shuru|start|step by step|seekh)/.test(lower)) {
    const isRoman = /(kaise|samjha|shuru|dikhao|chahiye|batao|karu|kare)/.test(lower);
    return {
      text: isRoman
        ? "Zaroor! MarginGuard 5 simple steps mein aapka har rupaya aur courier payout track karta hai:\n1. Role select karein (Ayesha Khan = Business Owner, Hamza Ali = Billing Clerk).\n2. Orders page par jaakar orders add ya CSV import karein.\n3. Smart Margin Guard se discount dene se pehle profit check karein.\n4. Courier Settlements par payout batch upload karein.\n5. Reconciliation run karke Missing, Underpaid aur Excess Deduction pakrein!"
        : "Welcome! Here is how to use MarginGuard in 5 quick steps:\n1. Pick a demo persona: Business Owner (Ayesha Khan) or Billing Clerk (Hamza Ali).\n2. Log orders or import a CSV in Orders.\n3. Test any proposed discount in Smart Margin Guard before approving it.\n4. Upload courier remittance batches in Courier Settlements.\n5. Click Run Reconciliation to flag missing, duplicate, or underpaid payouts.",
      image: DEMO_VISUALS.hero,
      imageCaption: "End-to-end Pakistani COD protection workflow",
      metrics: [
        { label: "Orders loaded", value: String(stats.totalOrders) },
        { label: "Loss alerts", value: String(stats.lossOrders.length), tone: stats.lossOrders.length ? "bad" : "good" },
        { label: "Open exceptions", value: String(stats.openExceptions.length), tone: stats.openExceptions.length ? "bad" : "good" },
      ],
      actions: [
        { type: "tour", label: "Start Live Spotlight Tour", step: 0 },
        { type: "demo", label: "Open Visual Demo Hub" },
        { type: "navigate", label: "Try Smart Margin Guard", href: "/margin-guard" },
      ],
    };
  }

  // 3. Reconciliation / Courier discrepancies
  if (/(reconcil|discrepanc|missing|underpaid|overpaid|duplicate|excess|unmatched|settlement|batch|courier|payout|variance|paisa|cut|shortfall)/.test(lower)) {
    const counts = {
      Missing: data.results.filter((r) => r.status === "Missing" || r.flags.includes("Missing")).length,
      Underpaid: data.results.filter((r) => r.flags.includes("Underpaid")).length,
      Overpaid: data.results.filter((r) => r.flags.includes("Overpaid")).length,
      Duplicate: data.results.filter((r) => r.flags.includes("Duplicate")).length,
      "Excess deduction": data.results.filter((r) => r.flags.includes("Excess deduction")).length,
      Unmatched: data.results.filter((r) => r.flags.includes("Unmatched")).length,
    };
    const sample = stats.openExceptions[0];
    return {
      text: `You currently have ${stats.openExceptions.length} unresolved settlement exceptions totaling ${pkr(stats.varianceTotal)} in variance.\n\nBreakdown: ${counts.Missing} Missing, ${counts.Underpaid} Underpaid, ${counts["Excess deduction"]} Excess deduction, ${counts.Duplicate} Duplicate, ${counts.Overpaid} Overpaid, and ${counts.Unmatched} Unmatched.${sample ? ` First item to inspect: tracking ${sample.tracking} (${sample.courier} · ${sample.status}, variance ${pkr(sample.variance)}).` : ""}`,
      image: DEMO_VISUALS.reconcile,
      imageCaption: "Automated tracking match & discrepancy flagging",
      metrics: [
        { label: "Open exceptions", value: String(stats.openExceptions.length), tone: stats.openExceptions.length ? "bad" : "good" },
        { label: "Unresolved variance", value: pkr(stats.varianceTotal), tone: "bad" },
        { label: "Expected COD", value: pkr(stats.expected) },
        { label: "Actual received", value: pkr(stats.actual) },
      ],
      actions: [
        { type: "navigate", label: "Open Reconciliation Center", href: "/reconciliation" },
        { type: "navigate", label: "Record Courier Batch", href: "/settlements" },
      ],
    };
  }

  // 4. Loss orders / Margin Guard / Discount policy
  if (/(loss|margin|discount|nuqsan|guard|break[- ]?even|safe|max|block|approve)/.test(lower)) {
    const topLoss = stats.lossOrders[0];
    return {
      text: `MarginGuard protects profit before an order enters your ledger. Right now ${stats.lossOrders.length} delivered orders have negative contribution profit${topLoss ? ` (for example #${topLoss.order.id} — ${topLoss.order.product} at ${pkr(topLoss.f.profit)})` : ""}.\n\nOpen Smart Margin Guard to drag the discount slider and instantly see Maximum Safe Discount and Break-even Price.`,
      image: DEMO_VISUALS.marginGuard,
      imageCaption: "Discount firewall blocks profit-leaking orders",
      metrics: [
        { label: "Loss-making orders", value: String(stats.lossOrders.length), tone: stats.lossOrders.length ? "bad" : "good" },
        { label: "Min profit policy", value: pkr(data.policy.minProfit) },
        { label: "Min margin %", value: data.policy.minMargin + "%" },
      ],
      actions: [
        { type: "navigate", label: "Open Smart Margin Guard", href: "/margin-guard" },
        { type: "navigate", label: "Inspect Orders", href: "/orders" },
      ],
    };
  }

  // 5. Tax / Returns / Gross vs Profit
  if (/(tax|filer|withholding|fbr|return|wapas|gross|ledger|report)/.test(lower)) {
    return {
      text: `MarginGuard separates Gross Sales, Net Revenue, Cash Payouts, Tax, and Return Losses:\n• Withholding tax (competition defaults): Active taxpayer ${data.policy.rates.activeDigital}% Digital / ${data.policy.rates.activeCOD}% COD; Non-filer ${data.policy.rates.nonFilerDigital}% Digital / ${data.policy.rates.nonFilerCOD}% COD.\n• Returned orders do not count as revenue and charge both outbound + return courier freight plus damaged stock.\n• Total withholding across delivered orders is ${pkr(stats.tax)}, and return losses total ${pkr(stats.returnLoss)}.`,
      image: DEMO_VISUALS.taxAudit,
      imageCaption: "Tax ledger, double-leg return freight & audit logs",
      metrics: [
        { label: "Withholding tax", value: pkr(stats.tax) },
        { label: "Return losses", value: pkr(stats.returnLoss), tone: "bad" },
        { label: "Delivered revenue", value: pkr(stats.revenue) },
      ],
      actions: [
        { type: "navigate", label: "Open Tax Ledger", href: "/tax-ledger" },
        { type: "navigate", label: "Open Financial Reports", href: "/reports" },
      ],
    };
  }

  // 6. Orders & CSV Import
  if (/(order|csv|import|upload|tracking|add)/.test(lower)) {
    return {
      text: `You have ${stats.totalOrders} orders in the workspace (${stats.deliveredCount} delivered). On the Orders page you can add a single order or bulk-import up to 500 validated CSV rows — duplicate references or policy-violating discounts are automatically rejected.`,
      image: DEMO_VISUALS.orders,
      imageCaption: "Validated order register & CSV bulk uploader",
      metrics: [
        { label: "Total orders", value: String(stats.totalOrders) },
        { label: "Delivered", value: String(stats.deliveredCount), tone: "good" },
        { label: "Couriers", value: data.policy.couriers.join(", ") },
      ],
      actions: [
        { type: "navigate", label: "Open Orders", href: "/orders" },
        { type: "navigate", label: "Import CSV Now", href: "/orders?action=import" },
      ],
    };
  }

  // 7. Roles / Personas / Switch user
  if (/(role|owner|clerk|ayesha|hamza|switch|login|account|permission|access)/.test(lower)) {
    const activeRole = data.session?.role ?? "Guest preview";
    return {
      text: `MarginGuard isolates two personas:\n• Ayesha Khan (Business Owner): Full financial dashboard, tax ledger, reports, audit logs, and margin policy settings.\n• Hamza Ali (Billing Clerk): Orders, courier settlements, reconciliation, and margin simulator — restricted from sensitive owner financial reports & settings.\n\nCurrent session: ${activeRole}. You can switch roles in one click below:`,
      actions: [
        { type: "login", label: "Switch to Ayesha (Owner)", role: "Owner" },
        { type: "login", label: "Switch to Hamza (Clerk)", role: "Clerk" },
      ],
    };
  }

  // 8. Architecture / Security
  if (/(arch|api|database|supabase|rls|security|stack|code|backend)/.test(lower)) {
    return {
      text: "The Architecture Console documents the full Day 1 → Day 2 system map: browser trust boundary, request validation, role/tenant authorization, domain pricing engine, and PostgreSQL Row Level Security (RLS).",
      actions: [{ type: "navigate", label: "Open Engineering Console", href: "/architecture" }],
    };
  }

  // 9. Workspace Summary / Attention / Profit / Default Greeting
  return {
    text: `Hi! I'm Mina AI, your MarginGuard guide (currently viewing ${getPageGuide(page).title}).\n\nLive snapshot for ${data.policy.business}: Delivered revenue is ${pkr(stats.revenue)}, contribution profit is ${pkr(stats.profit)}, and ${pkr(stats.payoutGap)} in expected COD payouts remains unrecorded across ${stats.openExceptions.length} open exceptions.\n\nWant a 60-second visual tour, or want me to test a discount for you?`,
    image: DEMO_VISUALS.hero,
    imageCaption: "MarginGuard live financial health snapshot",
    metrics: [
      { label: "Contribution profit", value: pkr(stats.profit), tone: stats.profit >= 0 ? "good" : "bad" },
      { label: "Payout gap", value: pkr(stats.payoutGap), tone: stats.payoutGap > 0 ? "bad" : "good" },
      { label: "Loss orders", value: String(stats.lossOrders.length), tone: stats.lossOrders.length ? "bad" : "good" },
      { label: "Exceptions", value: String(stats.openExceptions.length), tone: stats.openExceptions.length ? "bad" : "good" },
    ],
    actions: [
      { type: "tour", label: "Start Guided Tour", step: 0 },
      { type: "demo", label: "Open How-to-Use Demo" },
      { type: "navigate", label: "Inspect Exceptions", href: "/reconciliation" },
    ],
  };
}
