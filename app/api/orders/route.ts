import { NextRequest } from "next/server";
import { adminClient, apiError, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";
import { createOrder, orderInput } from "@/lib/order-service";

export async function GET(request: NextRequest) {
  const context = await requireContext(); if (isResponse(context)) return context;
  const page = Math.max(1,Math.min(100000,Number(request.nextUrl.searchParams.get("page")||1)||1));
  const limit = Math.max(1,Math.min(100,Number(request.nextUrl.searchParams.get("limit")||25)||25));
  const search = (request.nextUrl.searchParams.get("q")||"").trim().slice(0,80).replace(/[%,()]/g,"");
  let query = adminClient().from("orders").select("id,reference,tracking,channel,ordered_on,status,method,taxpayer,quantity,price_minor,cost_minor,discount_minor,courier_fee_minor,packaging_minor,other_minor,return_fee_minor,stock_loss_minor,tax_rate_bps,revenue_minor,profit_minor,expected_payout_minor,products(name),couriers(name)",{count:"exact"}).eq("organization_id",context.organizationId);
  if (search) query = query.or(`reference.ilike.%${search}%,tracking.ilike.%${search}%`);
  const {data,error,count} = await query.order("ordered_on",{ascending:false}).range((page-1)*limit,page*limit-1);
  if (error) return dbFailure(error);
  return apiOk({items:data, page, limit, total:count||0});
}
export async function POST(request: NextRequest) {
  const context = await requireContext(); if (isResponse(context)) return context;
  let body: unknown; try { body=await request.json(); } catch { return apiError(400,"Invalid JSON."); }
  const parsed=orderInput.safeParse(body); if (!parsed.success) return apiError(422,parsed.error.issues[0]?.message||"Invalid order.");
  const result=await createOrder(context,parsed.data);
  return result instanceof Response ? result : apiOk(result,201);
}
