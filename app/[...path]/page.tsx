import { notFound } from "next/navigation";
import Workspace from "@/components/Workspace";

const routes = [
  "login",
  "demo",
  "dashboard",
  "clerk/dashboard",
  "orders",
  "settlements",
  "reconciliation",
  "margin-guard",
  "tax-ledger",
  "reports",
  "audit-logs",
  "settings",
];
export const dynamicParams = false;
export function generateStaticParams() {
  return routes.map((route) => ({ path: route.split("/") }));
}
export default async function Page({ params }: { params: Promise<{ path: string[] }> }) {
  const page = (await params).path.join("/");
  if (!routes.includes(page)) notFound();
  return <Workspace page={page} />;
}
