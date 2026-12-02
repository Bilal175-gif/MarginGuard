import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function configured() {
  return Boolean(url() && key() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function userClient() {
  if (!url() || !key()) throw new Error("Supabase is not configured");
  const cookieStore = await cookies();
  return createServerClient(url()!, key()!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => {
        try { items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
        catch { /* Server components cannot set cookies; route handlers can. */ }
      },
    },
  });
}

export function adminClient() {
  if (!url() || !process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Supabase is not configured");
  return createClient(url()!, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export type Context = { userId: string; organizationId: string; role: "owner" | "clerk"; organizationName: string };

export async function requireContext(ownerOnly = false): Promise<Context | NextResponse> {
  if (!configured()) return apiError(503, "The live workspace is not configured yet.");
  const client = await userClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return apiError(401, "Sign in to continue.");
  const admin = adminClient();
  const { data: membership, error: membershipError } = await admin.from("memberships")
    .select("organization_id,role,organizations(name)").eq("user_id", user.id).limit(1).maybeSingle();
  if (membershipError) return apiError(500, "Could not load workspace membership.");
  if (!membership) return apiError(403, "Create or join a workspace first.");
  if (ownerOnly && membership.role !== "owner") return apiError(403, "Business Owner access is required.");
  const org = membership.organizations as unknown as { name: string } | null;
  return { userId: user.id, organizationId: membership.organization_id, role: membership.role, organizationName: org?.name ?? "Workspace" };
}

export function apiError(status: number, message: string) {
  return NextResponse.json({ ok: false, error: message }, { status, headers: { "Cache-Control": "no-store" } });
}
export function apiOk(data: unknown, status = 200) {
  return NextResponse.json({ ok: true, data }, { status, headers: { "Cache-Control": "no-store" } });
}
export function isResponse(value: Context | NextResponse): value is NextResponse { return value instanceof NextResponse; }
export function dbFailure(error: { code?: string; message?: string } | null) {
  if (error?.code === "23505") return apiError(409, "A record with this reference already exists.");
  return apiError(500, "The database operation failed.");
}
