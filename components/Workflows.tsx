"use client";
import {useSearchParams} from "next/navigation";
import {Orders} from "./Orders";
import {Settlements,Reconciliation} from "./SettlementViews";
import {Margin,LedgerReports,Audit,Settings} from "./FinanceViews";
import "./workflow.css";
export default function Workflows({page}:{page:string}){const action=useSearchParams()?.get("action")||"";const screens:Record<string,React.ReactNode>={orders:<Orders key={"orders"+action} action={action}/>,settlements:<Settlements key={"settlements"+action} action={action}/>,reconciliation:<Reconciliation/>,"margin-guard":<Margin/>,"tax-ledger":<LedgerReports/>,reports:<LedgerReports reports/>,"audit-logs":<Audit/>,settings:<Settings/>};return <div className="wf">{screens[page]}</div>}
