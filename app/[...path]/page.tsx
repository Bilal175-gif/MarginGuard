import { notFound, redirect } from "next/navigation";
import Workspace from "@/components/Workspace";
import LiveWorkspace from "@/components/LiveWorkspace";
import { adminClient, configured, userClient } from "@/lib/server";

const routes = [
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
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function Page({ params }: { params: Promise<{ path: string[] }> }) {
  const page = (await params).path.join("/");
  if (!routes.includes(page)) notFound();
  if (page === "demo") return <Workspace page={page} />;
  if (!configured()) return <LiveWorkspace page={page} unavailable />;
  const client = await userClient();
  const {data:{user}} = await client.auth.getUser();
  if (!user) redirect("/login?next="+encodeURIComponent("/"+page));
  const {data:member}=await adminClient().from("memberships").select("role").eq("user_id",user.id).limit(1).maybeSingle();
  if (!member) redirect("/workspace/setup");
  if (member.role === "clerk" && ["dashboard","reports","settings","audit-logs","tax-ledger"].includes(page)) redirect("/clerk/dashboard");
  return <LiveWorkspace page={page} role={member.role} />;
}
