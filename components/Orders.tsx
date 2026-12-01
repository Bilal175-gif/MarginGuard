"use client";
import { useState } from "react";
import { useDemo, type Order, type Policy } from "@/lib/demo";
import { finance } from "@/lib/finance";
import { DEMO_VISUALS, getProductImage } from "@/lib/media";
import {
  Header,
  VisualGuide,
  Panel,
  Field,
  Choice,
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
  CsvDialog,
} from "./WorkflowUI";

export const methods = ["COD", "Digital"] as const,
  taxpayers = ["Active", "Non-filer"] as const,
  statuses = ["Pending", "Shipped", "Delivered", "Returned", "Cancelled"] as const;
export const amounts = [
  ["quantity", "Quantity"],
  ["price", "Unit price"],
  ["cost", "Unit product cost"],
  ["discount", "Order discount"],
  ["packaging", "Packaging cost"],
  ["courierFee", "Outbound courier fee"],
  ["other", "Other expenses"],
  ["returnFee", "Return courier fee"],
  ["stockLoss", "Damaged / lost stock cost"],
] as const;
const fields = [
  "id",
  "product",
  "channel",
  "date",
  "courier",
  "tracking",
  "method",
  "taxpayer",
  "status",
  ...amounts.map(([k]) => k),
] as Exclude<keyof Order, "taxRateSnapshot">[];

export function freshOrder(policy: Policy): Order {
  return {
    id: "",
    product: "",
    channel: "Direct",
    date: new Date().toLocaleDateString("en-CA"),
    quantity: 1,
    price: 4500,
    cost: 2600,
    discount: 0,
    courierFee: 220,
    packaging: 80,
    other: 0,
    returnFee: 0,
    stockLoss: 0,
    method: "COD",
    taxpayer: "Active",
    courier: policy.couriers[0] || "TCS",
    tracking: "",
    status: "Delivered",
  };
}

function decodeOrder(r: Record<string, string>, policy: Policy): Order {
  const o = freshOrder(policy);
  for (const k of ["id", "product", "channel", "date", "courier", "tracking"] as const) {
    if (!r[k] || r[k].length > 100) throw Error("Invalid " + k);
    o[k] = r[k];
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date) || !Number.isFinite(Date.parse(o.date)))
    throw Error("Invalid date.");
  for (const [k] of amounts) {
    if (!r[k] || !Number.isFinite(+r[k]) || +r[k] < 0) throw Error("Invalid " + k);
    o[k] = +r[k];
  }
  if (!Number.isInteger(o.quantity) || o.quantity < 1)
    throw Error("Quantity must be a positive integer.");
  if (
    !statuses.some((v) => v === r.status) ||
    !methods.some((v) => v === r.method) ||
    !taxpayers.some((v) => v === r.taxpayer) ||
    !policy.couriers.includes(o.courier)
  )
    throw Error("Unknown status, payment, taxpayer or courier.");
  Object.assign(o, { status: r.status, method: r.method, taxpayer: r.taxpayer });
  if (["Pending", "Shipped", "Delivered"].includes(o.status)) {
    const f = finance({ ...o, status: "Delivered" }, policy);
    if (!f.approved) throw Error(f.reason);
  }
  return o;
}

function OrderForm({
  initial,
  editing,
  close,
  onDone,
}: {
  initial: Order;
  editing: boolean;
  close: () => void;
  onDone: () => void;
}) {
  const { saveOrder, policy } = useDemo(),
    [o, set] = useState(initial),
    cmd = useCommand();
  function put<K extends keyof Order>(k: K, v: Order[K]) {
    set({ ...o, [k]: v });
  }
  return (
    <Modal title={editing ? "Edit order" : "Add order"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void cmd.run(() => saveOrder(o, editing), "Order saved", onDone);
        }}
      >
        <div className="wf-grid">
          {(
            [
              ["id", "Order reference"],
              ["product", "Product"],
              ["channel", "Sales channel"],
              ["tracking", "Tracking number"],
              ["date", "Transaction date"],
            ] as const
          ).map(([k, l]) => (
            <Field key={k} label={l}>
              <input
                type={k === "date" ? "date" : "text"}
                required
                maxLength={100}
                disabled={k === "id" && editing}
                value={o[k]}
                onChange={(e) => put(k, e.target.value)}
              />
            </Field>
          ))}
          <Choice label="Courier" options={policy.couriers} value={o.courier} change={(v) => put("courier", v)} />
          <Choice
            label="Payment method"
            options={methods}
            value={o.method}
            change={(v) => put("method", v as Order["method"])}
          />
          <Choice
            label="Taxpayer"
            options={taxpayers}
            value={o.taxpayer}
            change={(v) => put("taxpayer", v as Order["taxpayer"])}
          />
          <Choice
            label="Status"
            options={statuses}
            value={o.status}
            change={(v) => put("status", v as Order["status"])}
          />
          {amounts
            .filter(([k]) => o.status === "Returned" || !["returnFee", "stockLoss"].includes(k))
            .map(([k, label]) => (
              <Numeric
                key={k}
                label={label}
                value={o[k]}
                min={k === "quantity" ? 1 : 0}
                step={k === "quantity" ? "1" : "0.01"}
                change={(v) => put(k, v)}
              />
            ))}
        </div>
        <Notice c={cmd} />
        <button className="wf-primary" disabled={cmd.busy}>
          {cmd.busy ? "Saving…" : "Save order"}
        </button>
      </form>
    </Modal>
  );
}

export function Orders({
  action,
  onOpenAi,
}: {
  action: string;
  onOpenAi?: (p?: string) => void;
}) {
  const d = useDemo(),
    [query, q] = useState(""),
    [status, s] = useState(""),
    [method, m] = useState(""),
    [courier, c] = useState(""),
    [start, ss] = useState(""),
    [end, se] = useState(""),
    [sort, setSort] = useState("Newest"),
    [page, p] = useState(1),
    [mode, setMode] = useState(action),
    [selected, sel] = useState<Order | null>(null),
    [flash, setFlash] = useState("");
  const rows = d.orders
    .filter(
      (o) =>
        [o.id, o.product, o.tracking, o.channel].join(" ").toLowerCase().includes(query.toLowerCase()) &&
        (!status || o.status === status) &&
        (!method || o.method === method) &&
        (!courier || o.courier === courier) &&
        dateMatch(o.date, start, end)
    )
    .sort((a, b) =>
      sort === "Highest value"
        ? b.price * b.quantity - a.price * a.quantity
        : sort === "Oldest"
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date)
    );
  const pages = Math.max(1, Math.ceil(rows.length / 10)),
    cur = Math.min(page, pages);
  const sample = { ...freshOrder(d.policy), id: "LG-NEW", product: "Cotton shirt", tracking: "TEMPLATE-001" };

  return (
    <>
      <Header title="Orders" description="Manage order values, costs and delivery status.">
        <button onClick={() => setMode("import")}>Import CSV</button>
        <button
          className="wf-primary"
          onClick={() => {
            sel(null);
            setMode("new");
          }}
        >
          + Add order
        </button>
      </Header>

      <VisualGuide
        image={DEMO_VISUALS.orders}
        title="How Orders & CSV Import work"
        description="Every order records product cost, packaging, courier fee, tax status, and tracking ID. Bulk CSV uploads validate rows atomically and reject margin-violating discounts."
        onAskAi={onOpenAi}
        prompt="How do I import orders CSV?"
      />

      {flash && (
        <div role="status" className="wf-notice good">
          {flash}
        </div>
      )}
      <Panel title="Order register" sub={d.orders.length + " orders in your workspace"}>
        <div className="wf-filters">
          <Field label="Search">
            <input
              placeholder="Reference, product, tracking…"
              value={query}
              onChange={(e) => q(e.target.value)}
            />
          </Field>
          <Choice all label="Statuses" options={statuses} value={status} change={s} />
          <Choice all label="Couriers" options={d.policy.couriers} value={courier} change={c} />
          <Choice all label="Methods" options={methods} value={method} change={m} />
          <Dates start={start} end={end} setStart={ss} setEnd={se} />
          <Choice
            label="Sort"
            options={["Newest", "Oldest", "Highest value"]}
            value={sort}
            change={setSort}
          />
        </div>
        <Table
          heads={["Order", "Product", "Date", "Courier", "Payment", "Selling amount", "Status"]}
          rows={rows.slice((cur - 1) * 10, cur * 10).map((o) => [
            <button
              className="wf-link"
              key="id"
              onClick={() => {
                sel(o);
                setMode("detail");
              }}
            >
              {o.id}
            </button>,
            <span className="mg-prod-cell" key="prod">
              <img src={getProductImage(o.product)} alt={o.product} className="mg-prod-thumb" />
              <span>{o.product}</span>
            </span>,
            o.date,
            o.courier,
            o.method,
            money(o.price * o.quantity - o.discount),
            <Pill key="s" tone={o.status === "Delivered" ? "good" : o.status === "Returned" ? "bad" : ""}>
              {o.status}
            </Pill>,
          ])}
        />
        <div className="wf-foot">
          <span>
            {rows.length} orders · Page {cur} of {pages}
          </span>
          <div>
            {d.session?.role === "Owner" && (
              <button
                onClick={() =>
                  downloadCsv(
                    "orders",
                    fields,
                    rows.map((o) => fields.map((k) => o[k]))
                  )
                }
              >
                Export CSV
              </button>
            )}
            <button disabled={cur <= 1} onClick={() => p(cur - 1)}>
              Previous
            </button>
            <button disabled={cur >= pages} onClick={() => p(cur + 1)}>
              Next
            </button>
          </div>
        </div>
      </Panel>

      {mode === "detail" && selected && (
        <Modal title={"Order " + selected.id} close={() => setMode("")}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <img
              src={getProductImage(selected.product)}
              alt={selected.product}
              style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", border: "1px solid var(--border)" }}
            />
            <div>
              <b style={{ display: "block", fontSize: 15 }}>{selected.product}</b>
              <small style={{ color: "var(--muted)" }}>
                {selected.courier} · {selected.tracking} · {selected.status}
              </small>
            </div>
          </div>
          <dl className="wf-list">
            {fields
              .filter((k) => k !== "id")
              .map((k) => (
                <div key={k}>
                  <dt>{amounts.find(([a]) => a === k)?.[1] || k}</dt>
                  <dd>{String(selected[k])}</dd>
                </div>
              ))}
          </dl>
          <button className="wf-primary" onClick={() => setMode("edit")}>
            Edit order
          </button>
        </Modal>
      )}

      {(mode === "new" || mode === "edit") && (
        <OrderForm
          initial={mode === "edit" && selected ? selected : freshOrder(d.policy)}
          editing={mode === "edit"}
          close={() => setMode("")}
          onDone={() => {
            setMode("");
            setFlash("Order saved to the register.");
          }}
        />
      )}

      {mode === "import" && (
        <CsvDialog
          title="Import orders"
          columns={fields}
          sample={fields.map((k) => sample[k])}
          decode={(r) => decodeOrder(r, d.policy)}
          save={d.importOrders}
          close={() => setMode("")}
          done={() => {
            setMode("");
            setFlash("Validated orders imported.");
          }}
        />
      )}
    </>
  );
}
