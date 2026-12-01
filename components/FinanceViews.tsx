"use client";
import { useState } from "react";
import { useDemo, type Order } from "@/lib/demo";
import { finance } from "@/lib/finance";
import { DEMO_VISUALS } from "@/lib/media";
import {
  Header,
  VisualGuide,
  Panel,
  Stats,
  Choice,
  Field,
  Numeric,
  Dates,
  dateMatch,
  Pill,
  Table,
  Modal,
  useCommand,
  Notice,
  money,
  downloadCsv,
} from "./WorkflowUI";
import { amounts, freshOrder, methods, taxpayers } from "./Orders";

export function Margin({ onOpenAi }: { onOpenAi?: (p?: string) => void }) {
  const d = useDemo(),
    [o, set] = useState(() => freshOrder(d.policy)),
    [policy, p] = useState(d.policy),
    cmd = useCommand();
  let msg = "",
    v;
  try {
    v = finance(o, policy);
  } catch (e) {
    msg = e instanceof Error ? e.message : "Invalid values.";
  }
  return (
    <>
      <Header
        title="Smart Margin Guard"
        description="See how a proposed discount changes order profit before you approve it."
      />
      <VisualGuide
        image={DEMO_VISUALS.marginGuard}
        title="How Smart Margin Guard prevents discount losses"
        description="Adjust unit price, product cost, and drag the Proposed Discount slider. MarginGuard computes exact withholding tax, break-even price, and Maximum Safe Discount in real time."
        onAskAi={onOpenAi}
        prompt="How is max safe discount calculated?"
      />
      <div className="wf-two">
        <Panel title="Order inputs" sub="Amounts in PKR. Product cost and selling price are per unit.">
          <div className="wf-grid">
            {amounts
              .filter(([k]) => !["stockLoss", "returnFee"].includes(k))
              .map(([k, l]) => (
                <Numeric
                  key={k}
                  label={l}
                  value={o[k]}
                  min={k === "quantity" ? 1 : 0}
                  step={k === "quantity" ? "1" : "0.01"}
                  change={(n) => set({ ...o, [k]: n })}
                />
              ))}
            <Choice
              label="Payment method"
              options={methods}
              value={o.method}
              change={(v) => set({ ...o, method: v as Order["method"] })}
            />
            <Choice
              label="Taxpayer"
              options={taxpayers}
              value={o.taxpayer}
              change={(v) => set({ ...o, taxpayer: v as Order["taxpayer"] })}
            />
            <Numeric
              label="Minimum profit"
              value={policy.minProfit}
              change={(v) => p({ ...policy, minProfit: v })}
            />
            <Numeric
              label="Minimum margin %"
              value={policy.minMargin}
              max={100}
              change={(v) => p({ ...policy, minMargin: v })}
            />
          </div>
          <Field label={"Proposed discount · " + money(o.discount || 0)}>
            <input
              type="range"
              min="0"
              max={Number.isFinite(o.price * o.quantity) ? o.price * o.quantity : 0}
              step="0.01"
              value={o.discount || 0}
              onChange={(e) => set({ ...o, discount: +e.target.value })}
            />
          </Field>
        </Panel>
        <Panel title="Profit forecast" sub="Estimated contribution after costs and withholding tax.">
          {!v ? (
            <div role="alert" className="wf-notice bad">
              {msg}
            </div>
          ) : (
            <>
              <Pill tone={v.approved ? "good" : "bad"}>{v.approved ? "Approved" : "Blocked"}</Pill>
              <p>{v.reason}</p>
              <div className="wf-focus">
                <small>Contribution profit</small>
                <strong>{money(v.profit)}</strong>
                <span>{v.revenue ? v.margin.toFixed(2) + "% margin" : "Margin unavailable at zero revenue"}</span>
              </div>
              <div className="wf-bar" aria-label="Contribution margin">
                <i style={{ width: Math.min(100, Math.max(0, v.margin)) + "%" }} />
              </div>
              <dl className="wf-list">
                {[
                  ["Gross selling amount", money(v.gross)],
                  ["Discounted revenue", money(v.revenue)],
                  ["Estimated withholding tax", money(v.tax)],
                  ["Total expenses before tax", money(v.expenses)],
                  ["Maximum safe discount", v.maxDiscount === null ? "No safe discount" : money(v.maxDiscount)],
                  ["Break-even unit price", v.breakEven === null ? "Unavailable" : money(v.breakEven)],
                ].map(([k, s]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{s}</dd>
                  </div>
                ))}
              </dl>
              <button
                disabled={v.maxDiscount === null}
                onClick={() => set({ ...o, discount: v?.maxDiscount ?? 0 })}
              >
                Use maximum safe discount
              </button>
              <button
                className="wf-primary"
                disabled={!v.approved || cmd.busy}
                onClick={() => {
                  const id = crypto.randomUUID().slice(0, 8);
                  void cmd.run(
                    () =>
                      d.saveOrder({
                        ...o,
                        id: "MG-" + id,
                        tracking: "MG-" + id,
                        product: "Margin Guard quote",
                        status: "Pending",
                      }),
                    "Approved quote added to pending orders."
                  );
                }}
              >
                Create pending order
              </button>
              <Notice c={cmd} />
            </>
          )}
        </Panel>
      </div>
    </>
  );
}

export function LedgerReports({
  reports = false,
  onOpenAi,
}: {
  reports?: boolean;
  onOpenAi?: (p?: string) => void;
}) {
  const d = useDemo(),
    [start, ss] = useState(""),
    [end, se] = useState(""),
    [method, m] = useState(""),
    [payer, p] = useState("");
  const all = d.orders.filter(
      (o) =>
        dateMatch(o.date, start, end) &&
        (!method || o.method === method) &&
        (!payer || o.taxpayer === payer)
    ),
    rows = all.map((o) => ({ o, f: finance(o, d.policy) }));
  const sum = (
    key: "revenue" | "profit" | "tax" | "returnLoss",
    filter: (o: Order) => boolean = () => true
  ) => rows.reduce((a, { o, f }) => a + (filter(o) ? f[key] : 0), 0);
  const heads = reports
    ? ["Order", "Date", "Revenue", "Profit", "Return loss", "Discount"]
    : ["Order", "Date", "Payment", "Taxpayer", "Taxable amount", "Rate %", "Estimated tax"];
  const vals = rows
    .filter(({ o }) => reports || o.status === "Delivered")
    .map(({ o, f }) =>
      reports
        ? [o.id, o.date, f.revenue, f.profit, f.returnLoss, o.status === "Delivered" ? o.discount : 0]
        : [o.id, o.date, o.method, o.taxpayer, f.revenue, f.rate, f.tax]
    );
  const costs = d.policy.couriers.map(
    (c) =>
      [
        c,
        all
          .filter((o) => o.courier === c && ["Delivered", "Returned", "Cancelled"].includes(o.status))
          .reduce((a, o) => a + o.courierFee + (o.status === "Returned" ? o.returnFee : 0), 0),
      ] as const
  );
  return (
    <>
      <Header
        title={reports ? "Financial reports" : "Tax ledger"}
        description={
          reports
            ? "Review recognized revenue, contribution and operating costs."
            : "Estimated withholding on completed sales under the competition tax assumptions."
        }
      >
        <button onClick={() => downloadCsv(reports ? "financial-report" : "tax-ledger", heads, vals)}>
          Export CSV
        </button>
      </Header>

      <VisualGuide
        image={DEMO_VISUALS.taxAudit}
        title={reports ? "How Financial Reports separate sales, cash & returns" : "How the Tax Ledger estimates withholding"}
        description={
          reports
            ? "Track recognized revenue separately from contribution profit, return freight losses, and courier spend."
            : "Active taxpayers apply 1% Digital / 2% COD withholding; Non-filers apply 2% Digital / 4% COD on delivered orders."
        }
        onAskAi={onOpenAi}
        prompt={reports ? "How much did returns cost us?" : "How does withholding tax work?"}
      />

      <div className="wf-filters">
        <Dates start={start} end={end} setStart={ss} setEnd={se} />
        <Choice all label="Methods" options={methods} value={method} change={m} />
        <Choice all label="Taxpayers" options={taxpayers} value={payer} change={p} />
      </div>
      <Stats
        items={
          reports
            ? [
                ["Revenue", money(sum("revenue"))],
                ["Contribution profit", money(sum("profit"))],
                ["Return losses", money(sum("returnLoss"))],
                [
                  "Discount leakage",
                  money(rows.reduce((a, { o }) => a + (o.status === "Delivered" ? o.discount : 0), 0)),
                ],
              ]
            : [
                ["Estimated tax", money(sum("tax"))],
                ["COD withholding", money(sum("tax", (o) => o.method === "COD"))],
                ["Digital withholding", money(sum("tax", (o) => o.method === "Digital"))],
              ]
        }
      />
      {reports && (
        <Panel title="Courier cost analysis">
          <div className="wf-bars">
            {costs.map(([c, n]) => (
              <div key={c}>
                <span>{c}</span>
                <div className="wf-bar">
                  <i style={{ width: (100 * n) / Math.max(1, ...costs.map((v) => v[1])) + "%" }} />
                </div>
                <b>{money(n)}</b>
              </div>
            ))}
          </div>
          <p>
            Unresolved settlement variance for selected orders ·{" "}
            {money(
              d.results
                .filter((r) => all.some((o) => o.id === r.orderId) && !d.notes[r.key]?.resolved)
                .reduce((a, r) => a + Math.abs(r.variance), 0)
            )}
          </p>
        </Panel>
      )}
      <Panel title="Taxpayer breakdown">
        <Table
          heads={["Taxpayer", "Estimated withheld"]}
          rows={taxpayers.map((t) => [t, money(sum("tax", (o) => o.taxpayer === t))])}
        />
      </Panel>
      <Panel title={reports ? "Financial register" : "Withholding entries"}>
        <Table
          heads={heads}
          rows={vals.map((r) => r.map((v, j) => (typeof v === "number" && (reports || j !== 5) ? money(v) : v)))}
        />
      </Panel>
    </>
  );
}

export function Audit() {
  const d = useDemo(),
    [q, s] = useState(""),
    [role, r] = useState("");
  return (
    <>
      <Header title="Audit logs" description="Simulated activity trail for this demonstration workspace." />
      <Panel title="Activity register">
        <div className="wf-filters">
          <Field label="Search activity">
            <input value={q} placeholder="Action, actor or request ID" onChange={(e) => s(e.target.value)} />
          </Field>
          <Choice label="Roles" all options={["Owner", "Clerk"]} value={role} change={r} />
        </div>
        <Table
          heads={["Timestamp", "Actor", "Role", "Action", "Resource", "Request ID", "Result"]}
          rows={d.audit
            .filter(
              (a) =>
                (!role || a.role === role) &&
                Object.values(a).join(" ").toLowerCase().includes(q.toLowerCase())
            )
            .map((a) => [
              new Date(a.time).toLocaleString(),
              a.actor,
              a.role,
              a.action,
              a.resource,
              a.requestId,
              a.result,
            ])}
        />
      </Panel>
    </>
  );
}

export function Settings() {
  const d = useDemo(),
    [p, set] = useState(d.policy),
    [couriers, c] = useState(p.couriers.join(", ")),
    [confirm, t] = useState(false),
    cmd = useCommand();
  return (
    <>
      <Header
        title="Workspace settings"
        description="Configure the guardrails applied to new demo transactions."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void cmd.run(
            () => d.savePolicy({ ...p, couriers: couriers.split(",").map((s) => s.trim()).filter(Boolean) }),
            "Workspace settings saved."
          );
        }}
      >
        <div className="wf-two">
          <Panel title="Business and margin policy">
            <Field label="Business name">
              <input
                required
                value={p.business}
                onChange={(e) => set({ ...p, business: e.target.value })}
              />
            </Field>
            <Field label="Couriers (comma separated)">
              <input required value={couriers} onChange={(e) => c(e.target.value)} />
            </Field>
            <Numeric
              label="Minimum profit (PKR)"
              value={p.minProfit}
              change={(v) => set({ ...p, minProfit: v })}
            />
            <Numeric
              label="Minimum margin (%)"
              max={100}
              value={p.minMargin}
              change={(v) => set({ ...p, minMargin: v })}
            />
          </Panel>
          <Panel title="Withholding rates" sub="Competition assumptions. Rates apply to new orders.">
            {(Object.keys(p.rates) as (keyof typeof p.rates)[]).map((k) => (
              <Numeric
                key={k}
                label={
                  {
                    activeCOD: "Active taxpayer · COD %",
                    activeDigital: "Active taxpayer · digital %",
                    nonFilerCOD: "Non-filer · COD %",
                    nonFilerDigital: "Non-filer · digital %",
                  }[k]
                }
                value={p.rates[k]}
                max={100}
                change={(v) => set({ ...p, rates: { ...p.rates, [k]: v } })}
              />
            ))}
          </Panel>
        </div>
        <Notice c={cmd} />
        <button className="wf-primary" disabled={cmd.busy}>
          Save settings
        </button>
      </form>
      <Panel title="Demo permissions">
        <Table
          heads={["Role", "Permissions"]}
          rows={[
            ["Business Owner", "All workspace operations, financial reporting, policy and audit"],
            ["Billing Clerk", "Orders, settlements, reconciliation and margin simulation"],
          ]}
        />
        <button onClick={() => t(true)}>Reset demo data</button>
      </Panel>
      {confirm && (
        <Modal title="Reset demo workspace?" close={() => t(false)}>
          <p>This restores the original records and removes locally saved changes.</p>
          <button onClick={() => t(false)}>Cancel</button>
          <button
            className="wf-primary"
            disabled={cmd.busy}
            onClick={() =>
              void cmd.run(d.reset, "Demo restored.", () => {
                t(false);
                location.reload();
              })
            }
          >
            Confirm reset
          </button>
        </Modal>
      )}
    </>
  );
}
