import { apiOk, configured } from "@/lib/server";
export async function GET() { return apiOk({ status: configured() ? "ready" : "configuration_required" }); }
