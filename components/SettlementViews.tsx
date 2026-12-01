"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo, type Batch, type Result } from "@/lib/demo";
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
  CsvDialog,
  useCommand,
  Notice,
  money,
} from "./WorkflowUI";

export function Settlements({
  action,
  onOpenAi,
}: {
  action: string;
  onOpenAi?: (p?: string) => void;
}) {
  const d = useDemo(),
    [mode, setMode] = useState(action),
    [view, sel] = useState<Batch | null>(null),
    [courier, c] = useState(""),
    [draft, set] = useState<Batch>({
      id: "",
      courier: d.policy.couriers[0],
      date: new Date().toISOString().slice(0, 10),
      items: [{ tracking: "", actual: 0, deductions: 0 }],
    }),
    cmd = useCommand();
  const cols = ["batch", "courier", "date", "tracking", "actual", "deductions"];
  const item = draft.items[0];
  function totals(b: Batch) {
    const ids = new Set(b.items.map((i) => i.tracking.trim().toUpperCase()));
    const expected = d.orders
      .filter((o) => o.courier === b.courier && ids.has(o.tracking.toUpperCase()))
      .reduce((a, o) => a + finance(o, d.policy).expected, 0);
    const actual = b.items.reduce((a, i) => a + i.actual, 0);
    return {
      actual,
      expected,
      variance: actual - expected,
      deductions: b.items.reduce((a, i) => a + i.deductions, 0),
    };
  }
  return (
    <>
      <Header
        title="Courier settlements"
        description="Record remittances and compare them with expected COD payouts."
      >
        <button onClick={() => setMode("import")}>Import CSV</button>
        <button className="wf-primary" onClick={() => setMode("new")}>
          + Record settlement
        </button>
      </Header>

      <VisualGuide
        image={DEMO_VISUALS.reconcile}
        title="How Courier Settlements work"
        description="Upload remittance batches from Leopards, TCS, PostEx, or Trax. MarginGuard compares every tracking payout against expected COD receivables."
        onAskAi={onOpenAi}
        prompt="Explain my open payout discrepancies"
      />

      <Notice c={cmd} />
      <Panel title="Settlement batches">
        <div className="wf-filters">
          <Choice all label="Couriers" options={d.policy.couriers} value={courier} change={c} />
          <Link href="/reconciliation">Open reconciliation →</Link>
        </div>
        <Table
          heads={["Batch", "Courier", "Date", "Expected", "Received", "Deductions", "Variance", "Status"]}
          rows={d.batches
            .filter((b) => !courier || b.courier === courier)
            .map((b) => {
              const t = totals(b);
              return [
                <button key="a" className="wf-link" onClick={() => sel(b)}>
                  {b.id}
                </button>,
                b.courier,
                b.date,
                money(t.expected),
                money(t.actual),
                money(t.deductions),
                money(t.variance),
                <Pill key="b" tone={Math.abs(t.variance) > 0.01 ? "warn" : "good"}>
                  {Math.abs(t.variance) > 0.01 ? "Review" : "Balanced"}
                </Pill>,
              ];
            })}
        />
      </Panel>
      {view && (
        <Modal title={view.id} close={() => sel(null)}>
          <p>
            {view.courier} · {view.date}
          </p>
          <Table
            heads={["Tracking", "Received", "Deductions"]}
            rows={view.items.map((i) => [i.tracking, money(i.actual), money(i.deductions)])}
          />
        </Modal>
      )}
      {mode === "new" && (
        <Modal title="Record settlement" close={() => setMode("")}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void cmd.run(() => d.saveBatch(draft), "Settlement recorded.", () => setMode(""));
            }}
          >
            <div className="wf-grid">
              <Field label="Batch reference">
                <input required value={draft.id} onChange={(e) => set({ ...draft, id: e.target.value })} />
              </Field>
              <Choice
                label="Courier"
                options={d.policy.couriers}
                value={draft.courier}
                change={(v) => set({ ...draft, courier: v })}
              />
              <Field label="Settlement date">
                <input
                  type="date"
                  required
                  value={draft.date}
                  onChange={(e) => set({ ...draft, date: e.target.value })}
                />
              </Field>
              <Field label="Tracking number">
                <input
                  required
                  value={item.tracking}
                  onChange={(e) => set({ ...draft, items: [{ ...item, tracking: e.target.value }] })}
                />
              </Field>
              {(["actual", "deductions"] as const).map((k) => (
                <Numeric
                  key={k}
                  label={k === "actual" ? "Actual received" : "Recorded courier deductions"}
                  value={item[k]}
                  change={(v) => set({ ...draft, items: [{ ...item, [k]: v }] })}
                />
              ))}
              <Field label="Partial payment">
                <input
                  type="checkbox"
                  checked={!!item.partial}
                  onChange={(e) => set({ ...draft, items: [{ ...item, partial: e.target.checked }] })}
                />
              </Field>
            </div>
            <Notice c={cmd} />
            <button className="wf-primary" disabled={cmd.busy}>
              Save batch
            </button>
          </form>
        </Modal>
      )}
      {mode === "import" && (
        <CsvDialog
          title="Import settlement batches"
          columns={cols}
          sample={["B-NEW", d.policy.couriers[0], "2026-11-30", "TRACK-NEW", 2500, 180]}
          decode={(r) => {
            if (
              !r.batch ||
              !d.policy.couriers.includes(r.courier) ||
              !r.tracking ||
              !/^\d{4}-\d{2}-\d{2}$/.test(r.date) ||
              ["actual", "deductions"].some((k) => !r[k] || !Number.isFinite(+r[k]) || +r[k] < 0)
            )
              throw Error("Invalid batch, tracking, date, courier or amount.");
            return {
              id: r.batch,
              date: r.date,
              courier: r.courier,
              items: [{ tracking: r.tracking, actual: +r.actual, deductions: +r.deductions }],
            } as Batch;
          }}
          save={async (rows) => {
            const map = new Map<string, Batch>();
            for (const b of rows) {
              const prior = map.get(b.id);
              if (prior) {
                if (prior.courier !== b.courier || prior.date !== b.date)
                  throw Error("Conflicting date or courier for " + b.id);
                prior.items.push(...b.items);
              } else map.set(b.id, { ...b, items: [...b.items] });
            }
            await d.importBatches([...map.values()]);
          }}
          close={() => setMode("")}
          done={() => setMode("")}
        />
      )}
    </>
  );
}

export function Reconciliation({ onOpenAi }: { onOpenAi?: (p?: string) => void }) {
  const d = useDemo(),
    cmd = useCommand(),
    [courier, c] = useState(""),
    [flag, f] = useState(""),
    [start, ss] = useState(""),
    [end, se] = useState(""),
    [row, sel] = useState<Result | null>(null),
    [note, n] = useState(""),
    [resolved, res] = useState(false);
  const all = d.results.filter(
      (r) => (!courier || r.courier === courier) && dateMatch(r.date, start, end)
    ),
    rows = all.filter((r) => !flag || r.status === flag || r.flags.includes(flag));

  return (
    <>
      <Header title="Reconciliation center" description="Match courier payments with delivered COD orders.">
        <button
          className="wf-primary"
          disabled={cmd.busy}
          onClick={() =>
            void cmd.run(d.runReconciliation, "Reconciliation completed. Results and run history updated.")
          }
        >
          {cmd.busy ? "Matching…" : "Run reconciliation"}
        </button>
      </Header>

      <VisualGuide
        image={DEMO_VISUALS.reconcile}
        title="How Reconciliation catches courier leaks"
        description="Click 'Run reconciliation' to match tracking IDs and flag Missing, Duplicate, Underpaid, Overpaid, or Excess Deduction items. Click any tracking number to log an investigation note."
        onAskAi={onOpenAi}
        prompt="Explain my open payout discrepancies"
      />

      <Notice c={cmd} />
      <Stats
        items={[
          ...["Matched", "Missing", "Duplicate", "Underpaid", "Overpaid"].map(
            (k) => [k, all.filter((r) => r.status === k || r.flags.includes(k)).length] as [string, number]
          ),
          [
            "Unresolved variance",
            money(
              all
                .filter((r) => !d.notes[r.key]?.resolved)
                .reduce((a, r) => a + Math.abs(r.variance), 0)
            ),
          ],
        ]}
      />
      <Panel
        title="Payment matching"
        sub="Tracking and courier must match. Payout differences up to PKR 0.01 are tolerated."
      >
        <div className="wf-filters">
          <Choice all label="Couriers" options={d.policy.couriers} value={courier} change={c} />
          <Choice
            all
            label="Discrepancies"
            options={["Matched", "Missing", "Duplicate", "Unmatched", "Excess deduction", "Underpaid", "Overpaid", "Partial"]}
            value={flag}
            change={f}
          />
          <Dates start={start} end={end} setStart={ss} setEnd={se} />
        </div>
        <Table
          heads={["Tracking", "Order", "Courier", "Expected", "Actual", "Deductions", "Variance", "Status"]}
          rows={rows.map((r) => [
            <button
              className="wf-link"
              key="k"
              onClick={() => {
                sel(r);
                n(d.notes[r.key]?.text || "");
                res(!!d.notes[r.key]?.resolved);
              }}
            >
              {r.tracking}
            </button>,
            r.orderId || "—",
            r.courier,
            money(r.expected),
            money(r.actual),
            money(r.deductions),
            money(r.variance),
            <Pill key="p" tone={r.status === "Matched" ? "good" : "warn"}>
              {d.notes[r.key]?.resolved ? "Resolved" : r.status}
            </Pill>,
          ])}
        />
      </Panel>
      <Panel title="Run history">
        <Table
          heads={["Run", "Time", "Matched", "Exceptions"]}
          rows={d.history.map((h) => [h.id, new Date(h.time).toLocaleString(), h.matched, h.exceptions])}
        />
      </Panel>
      {row && (
        <Modal title={"Investigation · " + row.tracking} close={() => sel(null)}>
          <p>
            {row.flags.join(" · ") || "Matched"} · Variance {money(row.variance)}
          </p>
          <Field label="Investigation note">
            <textarea maxLength={500} value={note} onChange={(e) => n(e.target.value)} />
          </Field>
          <label>
            <input type="checkbox" checked={resolved} onChange={(e) => res(e.target.checked)} /> Mark resolved
          </label>
          <Notice c={cmd} />
          <button
            className="wf-primary"
            disabled={cmd.busy}
            onClick={() =>
              void cmd.run(() => d.setNote(row.key, note, resolved), "Investigation saved.", () => sel(null))
            }
          >
            Save investigation
          </button>
        </Modal>
      )}
    </>
  );
}
