import { z } from "zod";
import { adminClient, apiError, dbFailure, type Context } from "./server";
import { finance, minor, taxRate } from "./finance";
import type { Order, Policy } from "./types";

export const orderInput = z.object({
  reference: z.string().trim().min(1).max(80), tracking: z.string().trim().min(1).max(100),
  productId: z.string().uuid(), courierId: z.string().uuid(), channel: z.string().trim().min(1).max(80),
  date: z.iso.date(), status: z.enum(["Pending","Shipped","Delivered","Returned","Cancelled"]),
  method: z.enum(["COD","Digital"]), taxpayer: z.enum(["Active","Non-filer"]),
  quantity: z.number().int().min(1).max(10000), price: z.number().nonnegative().max(999999999),
  discount: z.number().nonnegative().max(999999999), packaging: z.number().nonnegative().max(999999999),
  other: z.number().nonnegative().max(999999999), returnFee: z.number().nonnegative().max(999999999).default(0),
  stockLoss: z.number().nonnegative().max(999999999).default(0),
});
export type OrderInput = z.infer<typeof orderInput>;

export async function validateOrder(context: Context, input: OrderInput) {
  const admin = adminClient();
  const [productQuery,courierQuery,policyQuery] = await Promise.all([
    admin.from("products").select("id,name,trusted_cost_minor").eq("organization_id",context.organizationId).eq("id",input.productId).eq("active",true).maybeSingle(),
    admin.from("couriers").select("id,name,agreed_fee_minor").eq("organization_id",context.organizationId).eq("id",input.courierId).maybeSingle(),
    admin.from("margin_policies").select("min_profit_minor,min_margin_bps,rates").eq("organization_id",context.organizationId).single(),
  ]);
  if (!productQuery.data || !courierQuery.data || !policyQuery.data) return { error: apiError(422,"Select a trusted product, courier and policy.") };
  const courierFee = Number(courierQuery.data.agreed_fee_minor ?? 0)/100;
  const policy: Policy = {
    business: context.organizationName, couriers: [courierQuery.data.name],
    minProfit: Number(policyQuery.data.min_profit_minor)/100, minMargin: Number(policyQuery.data.min_margin_bps)/100,
    rates: policyQuery.data.rates as Policy["rates"],
  };
  const order: Order = {
    id: input.reference, tracking: input.tracking.toUpperCase(), product: productQuery.data.name,
    courier: courierQuery.data.name, channel: input.channel, date: input.date, status: input.status,
    method: input.method, taxpayer: input.taxpayer, quantity: input.quantity, price: input.price,
    cost: Number(productQuery.data.trusted_cost_minor)/100, discount: input.discount, courierFee,
    packaging: input.packaging, other: input.other, returnFee: input.returnFee, stockLoss: input.stockLoss,
  };
  try {
    const result = finance(order,policy);
    if (!result.approved && !["Returned","Cancelled"].includes(order.status)) return { error: apiError(422,result.reason) };
    return { order, result, taxRateBps: minor(taxRate(order,policy)), policy };
  } catch (error) {
    return { error: apiError(422,error instanceof Error ? error.message : "Invalid order values.") };
  }
}

export async function createOrder(context: Context, input: OrderInput) {
  const checked = await validateOrder(context,input);
  if (checked.error || !checked.order || !checked.result || checked.taxRateBps === undefined) return checked.error!;
  const o = checked.order, f = checked.result;
  const payload = {
    organization_id: context.organizationId, created_by: context.userId,
    reference: o.id, tracking: o.tracking, product_id: input.productId, courier_id: input.courierId,
    channel: o.channel, ordered_on: o.date, status: o.status, method: o.method, taxpayer: o.taxpayer,
    quantity: o.quantity, price_minor: minor(o.price), cost_minor: minor(o.cost), discount_minor: minor(o.discount),
    courier_fee_minor: minor(o.courierFee), packaging_minor: minor(o.packaging), other_minor: minor(o.other),
    return_fee_minor: minor(o.returnFee), stock_loss_minor: minor(o.stockLoss),
    tax_rate_bps: checked.taxRateBps, tax_minor: minor(f.tax), revenue_minor: minor(f.revenue),
    profit_minor: Math.round(f.profit*100), expected_payout_minor: minor(f.expected),
  };
  const { data, error } = await adminClient().rpc("create_financial_order", { payload });
  if (error) return dbFailure(error);
  return { id: data, finance: f };
}
