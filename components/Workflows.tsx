"use client";
import { useSearchParams } from "next/navigation";
import { Orders } from "./Orders";
import { Settlements, Reconciliation } from "./SettlementViews";
import { Margin, LedgerReports, Audit, Settings } from "./FinanceViews";
import "./workflow.css";

export default function Workflows({
  page,
  onOpenAi,
}: {
  page: string;
  onOpenAi?: (prompt?: string) => void;
}) {
  const action = useSearchParams()?.get("action") || "";
  const screens: Record<string, React.ReactNode> = {
    orders: <Orders key={"orders" + action} action={action} onOpenAi={onOpenAi} />,
    settlements: <Settlements key={"settlements" + action} action={action} onOpenAi={onOpenAi} />,
    reconciliation: <Reconciliation onOpenAi={onOpenAi} />,
    "margin-guard": <Margin onOpenAi={onOpenAi} />,
    "tax-ledger": <LedgerReports onOpenAi={onOpenAi} />,
    reports: <LedgerReports reports onOpenAi={onOpenAi} />,
    "audit-logs": <Audit />,
    settings: <Settings />,
  };
  return <div className="wf">{screens[page]}</div>;
}
