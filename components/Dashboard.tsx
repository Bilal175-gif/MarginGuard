"use client";
import Link from "next/link";
import { ArrowRight, Play, Plus, ShieldAlert, Sparkles, Truck, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useDemo } from "@/lib/demo";
import { finance } from "@/lib/finance";
import { DEMO_VISUALS, PERSONAS, getProductImage } from "@/lib/media";

const money = (v: number) => "PKR " + Math.round(v).toLocaleString("en-PK");

export default function Dashboard({
  clerk,
  link,
  onStartTour,
  onOpenAi,
}: {
  clerk: boolean;
  link: (s: string) => string;
  onStartTour?: () => void;
  onOpenAi?: (prompt?: string) => void;
}) {
  const demo = useDemo(),
    [range, setRange] = useState("all"),
    [showGuide, setShowGuide] = useState(true);

  const orders = useMemo(
    () => demo.orders.filter((o) => range === "all" || o.date.startsWith(range)),
    [demo.orders, range]
  );
  const delivered = orders.filter((o) => o.status === "Delivered"),
    metrics = delivered.map((o) => ({ order: o, f: finance(o, demo.policy) }));
  const gross = metrics.reduce((s, x) => s + x.f.gross, 0),
    revenue = metrics.reduce((s, x) => s + x.f.revenue, 0),
    profit = metrics.reduce((s, x) => s + x.f.profit, 0),
    expected = metrics.reduce((s, x) => s + x.f.expected, 0);
  const actual = demo.batches.flatMap((b) => b.items).reduce((s, i) => s + i.actual, 0),
    tax = metrics.reduce((s, x) => s + x.f.tax, 0),
    returnLoss = orders
      .filter((o) => o.status === "Returned")
      .reduce((s, o) => s + finance(o, demo.policy).returnLoss, 0);
  const risk = metrics.filter((x) => x.f.profit < 0),
    exceptions = demo.results.filter(
      (r) => r.status.toLowerCase() !== "matched" && !demo.notes[r.key]?.resolved
    );
  const weekStart = (date: string) => {
    const day = new Date(`${date}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    return day.toISOString().slice(0, 10);
  };
  const weekKeys = [...new Set(orders.map(o => weekStart(o.date)))].sort().slice(-4);
  const weeks = weekKeys.map(key => metrics.filter(x => weekStart(x.order.date) === key).reduce((sum, x) => sum + x.f.profit, 0));
  const max = Math.max(1, ...weeks.map(Math.abs));
  const totalCosts = Math.max(0, revenue - profit);
  const courier = metrics.reduce((sum, x) => sum + x.order.courierFee, 0);
  const products = metrics.reduce((sum, x) => sum + x.order.cost * x.order.quantity, 0);
  const otherCosts = Math.max(0, totalCosts - products - courier - tax);
  const parts = [
    { label: "Product", value: products, color: "#1B365D" },
    { label: "Courier", value: courier, color: "#005A9C" },
    { label: "Tax", value: tax, color: "#60C1E5" },
    { label: "Other", value: otherCosts, color: "#A0E0EF" },
  ];
  let progress = 0;
  const stops = parts
    .map((part) => {
      const start = progress;
      progress += totalCosts ? (part.value / totalCosts) * 100 : 0;
      return `${part.color} ${start}% ${progress}%`;
    })
    .join(", ");
  const payoutGap = Math.max(0, expected - actual);
  const payoutScale = Math.max(1, expected, actual);

  const workflowCards = [
    {
      kicker: "01 · ORDER REGISTER",
      title: "Log & import orders",
      desc: "Validate tracking IDs, COD/Digital mix & bulk CSVs up to 1,000 rows.",
      img: DEMO_VISUALS.orders,
      href: link("orders"),
    },
    {
      kicker: "02 · MARGIN GUARD",
      title: "Block bad discounts",
      desc: "Check contribution profit & max safe discount before approving quotes.",
      img: DEMO_VISUALS.marginGuard,
      href: link("margin-guard"),
    },
    {
      kicker: "03 · RECONCILIATION",
      title: "Match courier payouts",
      desc: "Auto-flag missing, duplicate, or underpaid COD remittances.",
      img: DEMO_VISUALS.reconcile,
      href: link("reconciliation"),
    },
    {
      kicker: "04 · TAX & AUDIT",
      title: "Tax & return losses",
      desc: "Track 1%/2%/4% withholding, double-leg return freight & audit trail.",
      img: DEMO_VISUALS.taxAudit,
      href: link("tax-ledger"),
    },
  ];

  return (
    <>
      <div className="mg-pagehead">
        <div>
          <span className="mg-kicker">
            {clerk ? "OPERATIONS WORKSPACE" : "FINANCIAL INTELLIGENCE"}
          </span>
          <h1>{clerk ? "Clerk dashboard" : "Profit overview"}</h1>
          <p>
            {clerk
              ? "Orders, courier batches and reconciliation tasks for your workspace."
              : "Understand every rupee from sale through courier settlement."}
          </p>
        </div>
        <div className="mg-actions">
          <label className="mg-range">
            Period{" "}
            <select value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="all">All demo data</option>
              <option value="2026-11">November 2026</option>
              <option value="2026-10">October 2026</option>
            </select>
          </label>
          <Link href={link("orders?action=new")} className="mg-primary">
            <Plus size={16} /> Add order
          </Link>
        </div>
      </div>

      {showGuide && (
        <section className="mg-welcome-demo" aria-label="Interactive demo quick start">
          <div className="mg-welcome-copy">
            <div className="mg-welcome-ai-row">
              <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} />
              <div style={{ flex: 1 }}>
                <span className="mg-kicker">MINA AI · INTERACTIVE DEMO GUIDE</span>
                <h2>New to MarginGuard? Take the 60-second walkthrough</h2>
              </div>
              <button
                type="button"
                aria-label="Hide demo guide banner"
                onClick={() => setShowGuide(false)}
                style={{ border: 0, background: "transparent", color: "var(--muted)", padding: 4 }}
              >
                <X size={16} />
              </button>
            </div>
            <p>
              See how {demo.policy.business} tracks real profit, blocks loss-making discounts, and catches{" "}
              <b>{exceptions.length} open courier payout exceptions</b> in seconds.
            </p>
            <div className="mg-welcome-actions">
              {onStartTour && (
                <button type="button" className="mg-primary" onClick={onStartTour}>
                  <Play size={14} /> Start Guided Tour
                </button>
              )}
              <Link href="/demo" className="mg-btn-outline">
                How to Use · Full Demo <ArrowRight size={14} />
              </Link>
              {onOpenAi && (
                <button
                  type="button"
                  className="mg-btn-outline"
                  onClick={() => onOpenAi("What needs my attention right now?")}
                >
                  <Sparkles size={14} /> Ask Mina
                </button>
              )}
            </div>
          </div>
          <div className="mg-welcome-art">
            <img src={DEMO_VISUALS.hero} alt="MarginGuard COD protection overview illustration" />
            <span className="mg-welcome-art-badge">Live Demo Workspace · {demo.orders.length} Orders</span>
          </div>
        </section>
      )}

      <div className="mg-metrics" data-tour="kpi-metrics">
        {(clerk
          ? [
              [
                "Orders to process",
                orders.filter((o) => o.status === "Pending" || o.status === "Shipped").length.toLocaleString(),
                "orders",
              ],
              ["Courier batches", demo.batches.length.toLocaleString(), "recorded"],
              ["Needs review", exceptions.length.toLocaleString(), "exceptions"],
              ["Recent activity", demo.audit.length.toLocaleString(), "events"],
            ]
          : [
              ["Contribution profit", money(profit), "after costs and tax"],
              ["Revenue", money(revenue), "completed sales"],
              ["Expected COD payout", money(expected), "courier payable"],
              ["Actual payout", money(actual), "settlement records"],
            ]
        ).map(([label, value, unit]) => (
          <div className="mg-metric" key={label}>
            <small>{label}</small>
            <b>{value}</b>
            <span>{unit}</span>
          </div>
        ))}
      </div>

      <div className="mg-grid2">
        <section className="mg-card mg-trend">
          <div className="mg-cardhead">
            <div>
              <h2>{clerk ? "Weekly order activity" : "Profit trend"}</h2>
              <p>
                {clerk ? "Delivered orders by week" : "Contribution profit from delivered orders · PKR"}
              </p>
            </div>
            <span className="mg-dotlegend">
              <i /> {weekKeys.length ? `${weekKeys[0]} to ${weekKeys[weekKeys.length-1]}` : "No orders yet"}
            </span>
          </div>
          <div className="mg-chart">
            {weeks.map((v, i) => (
              <div className="mg-chart-col" key={i}>
                <span>
                  {clerk
                    ? delivered.filter((o) => weekStart(o.date) === weekKeys[i]).length
                    : money(v)}
                </span>
                <div className="mg-chart-track">
                  <div style={{ height: Math.max(4, Math.round((Math.abs(v) / max) * 100)) + "%" }} />
                </div>
                <small>
                  {weekKeys[i]?.slice(5)}
                </small>
              </div>
            ))}
          </div>
        </section>

        <section className="mg-card mg-review" data-tour="needs-review">
          <div className="mg-cardhead">
            <div>
              <h2>Needs review</h2>
              <p>Action queue to protect your margin</p>
            </div>
          </div>
          <Link href={link("reconciliation")}>
            <span className="mg-review-icon red">
              <ShieldAlert size={19} />
            </span>
            <span>
              <b>{risk.length} loss orders</b>
              <small>Negative contribution profit</small>
            </span>
            <ArrowRight size={17} />
          </Link>
          <Link href={link("reconciliation")}>
            <span className="mg-review-icon blue">
              <Truck size={19} />
            </span>
            <span>
              <b>{exceptions.length} settlement exceptions</b>
              <small>Missing, duplicate or variance</small>
            </span>
            <ArrowRight size={17} />
          </Link>
          <Link href={link("margin-guard")}>
            <span className="mg-review-icon yellow">
              <ShieldAlert size={19} />
            </span>
            <span>
              <b>Margin policy</b>
              <small>Check a proposed discount</small>
            </span>
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>

      <div className="mg-visuals">
        <section className="mg-card">
          <div className="mg-cardhead">
            <div>
              <h2>
                <i className="fa-solid fa-chart-pie" aria-hidden="true" /> Cost composition
              </h2>
              <p>Share of completed-order costs</p>
            </div>
          </div>
          <div className="mg-donut-layout">
            <div
              className="mg-donut"
              role="img"
              aria-label="Cost distribution chart"
              style={{ background: totalCosts ? `conic-gradient(${stops})` : "var(--border)" }}
            >
              <span className="mg-donut-center">
                <b>{money(totalCosts)}</b>
                <small>Total costs</small>
              </span>
            </div>
            <div className="mg-chart-key">
              {parts.map((part) => (
                <div key={part.label}>
                  <span>
                    <i style={{ background: part.color }} />
                    {part.label}
                  </span>
                  <b>{money(part.value)}</b>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mg-card">
          <div className="mg-cardhead">
            <div>
              <h2>
                <i className="fa-solid fa-chart-bar" aria-hidden="true" /> Courier payout comparison
              </h2>
              <p>Expected versus recorded cash</p>
            </div>
          </div>
          {[
            ["Expected payout", expected, "#005A9C"],
            ["Actual payout", actual, "#60C1E5"],
          ].map(([label, value, color]) => (
            <div className="mg-hbar-row" key={String(label)}>
              <div>
                <span>{label}</span>
                <b>{money(Number(value))}</b>
              </div>
              <div className="mg-hbar">
                <span style={{ width: (Number(value) / payoutScale) * 100 + "%", background: String(color) }} />
              </div>
            </div>
          ))}
          <p className="mg-gap">{money(payoutGap)} expected payout remains unrecorded</p>
        </section>
      </div>

      <section className="mg-card mg-loss">
        <div className="mg-cardhead">
          <div>
            <h2>{clerk ? "Recent orders" : "Loss-making orders"}</h2>
            <p>{clerk ? "Latest recorded orders" : "Completed orders where costs exceed revenue"}</p>
          </div>
          <Link href={link("orders")}>
            View all orders <ArrowRight size={16} />
          </Link>
        </div>
        <div className="mg-tablewrap">
          <table>
            <thead>
              <tr>
                <th>Order &amp; Product</th>
                <th>Channel</th>
                <th>Revenue</th>
                <th>Cost</th>
                <th>Profit</th>
                <th>Margin</th>
              </tr>
            </thead>
            <tbody>
              {(clerk ? metrics.slice(0, 5) : risk.slice(0, 5)).map(({ order, f }) => (
                <tr key={order.id}>
                  <td>
                    <Link href={link("orders")} className="mg-prod-cell">
                      <img
                        src={getProductImage(order.product)}
                        alt={order.product}
                        className="mg-prod-thumb"
                      />
                      <span>
                        <b>#{order.id}</b>
                        <small style={{ display: "block", color: "var(--muted)", fontWeight: 500 }}>
                          {order.product}
                        </small>
                      </span>
                    </Link>
                  </td>
                  <td>{order.channel}</td>
                  <td>{money(f.revenue)}</td>
                  <td>{money(f.expenses)}</td>
                  <td className={f.profit < 0 ? "mg-neg" : "mg-pos"}>{money(f.profit)}</td>
                  <td className={f.profit < 0 ? "mg-neg" : "mg-pos"}>{f.margin.toFixed(1)}%</td>
                </tr>
              ))}
              {(clerk ? metrics : risk).length === 0 && (
                <tr>
                  <td colSpan={6}>No orders in this view.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mg-bottomstats">
        {[
          ["Withholding tax", tax],
          ["Return losses", returnLoss],
          ["Unreconciled variance", exceptions.reduce((s, r) => s + Math.abs(r.variance), 0)],
          ["Gross sales", gross],
        ].map(([l, v]) => (
          <div key={l}>
            <small>{l}</small>
            <b>{money(Number(v))}</b>
          </div>
        ))}
      </div>

      <section className="mg-workflow-strip" aria-label="MarginGuard visual workflow guide">
        {workflowCards.map((card) => (
          <Link href={card.href} className="mg-wf-card" key={card.kicker}>
            <img src={card.img} alt={card.title} className="mg-wf-card-img" />
            <div className="mg-wf-card-body">
              <small>{card.kicker}</small>
              <b>{card.title}</b>
              <span>{card.desc}</span>
            </div>
          </Link>
        ))}
      </section>
    </>
  );
}
