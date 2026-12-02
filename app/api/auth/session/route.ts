import { adminClient, apiOk, configured, userClient } from "@/lib/server";
export async function GET() {
  if (!configured()) return apiOk({ authenticated: false, configured: false });
  const client = await userClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return apiOk({ authenticated: false, configured: true });
  const { data: membership } = await adminClient().from("memberships").select("organization_id,role,organizations(name)").eq("user_id", user.id).limit(1).maybeSingle();
  return apiOk({ authenticated: true, configured: true, email: user.email, userId: user.id, membership });
}
