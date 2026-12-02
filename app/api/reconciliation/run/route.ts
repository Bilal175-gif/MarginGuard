import { adminClient, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";
import { reconcile } from "@/lib/reconcile";
import { defaultPolicy } from "@/lib/finance";
import type { Batch, Order, Policy } from "@/lib/types";

export async function POST(){
  const context=await requireContext();if(isResponse(context))return context;
  const db=adminClient(),org=context.organizationId;
  const [ordersQuery,batchesQuery,policyQuery,couriersQuery,existingQuery]=await Promise.all([
    db.from("orders").select("id,reference,tracking,channel,ordered_on,delivered_on,status,method,taxpayer,quantity,price_minor,cost_minor,discount_minor,courier_fee_minor,packaging_minor,other_minor,return_fee_minor,stock_loss_minor,tax_rate_bps,couriers(name,settlement_days,agreed_fee_minor),products(name)").eq("organization_id",org).limit(1000),
    db.from("courier_batches").select("reference,settled_on,couriers(name),settlement_items(tracking,actual_minor,deductions_minor,partial)").eq("organization_id",org).limit(1000),
    db.from("margin_policies").select("min_profit_minor,min_margin_bps,rates").eq("organization_id",org).single(),
    db.from("couriers").select("name,settlement_days,agreed_fee_minor").eq("organization_id",org),
    db.from("reconciliation_records").select("record_key,note,resolved,resolved_by,resolved_at,status").eq("organization_id",org).limit(2000),
  ]);
  if(ordersQuery.error||batchesQuery.error||policyQuery.error||couriersQuery.error||existingQuery.error)return dbFailure(ordersQuery.error||batchesQuery.error||policyQuery.error||couriersQuery.error||existingQuery.error);
  const policy:Policy={...defaultPolicy,business:context.organizationName,minProfit:Number(policyQuery.data.min_profit_minor)/100,minMargin:Number(policyQuery.data.min_margin_bps)/100,rates:policyQuery.data.rates as Policy["rates"]};
  const couriers=new Map((couriersQuery.data||[]).map(c=>[c.name,c]));
  const allOrders=(ordersQuery.data||[]).map(row=>{
    const courier=row.couriers as unknown as {name:string}|null,product=row.products as unknown as {name:string}|null;
    const o:Order={id:row.reference,tracking:row.tracking,product:product?.name||"Product",courier:courier?.name||"Courier",channel:row.channel,date:row.ordered_on,status:row.status as Order["status"],method:row.method as Order["method"],taxpayer:row.taxpayer as Order["taxpayer"],quantity:row.quantity,price:Number(row.price_minor)/100,cost:Number(row.cost_minor)/100,discount:Number(row.discount_minor)/100,courierFee:Number(row.courier_fee_minor)/100,packaging:Number(row.packaging_minor)/100,other:Number(row.other_minor)/100,returnFee:Number(row.return_fee_minor)/100,stockLoss:Number(row.stock_loss_minor)/100,taxRateSnapshot:Number(row.tax_rate_bps)/100};
    return {dbId:row.id,deliveredOn:row.delivered_on,order:o};
  });
  const batches:Batch[]=(batchesQuery.data||[]).map(row=>({id:row.reference,date:row.settled_on,courier:(row.couriers as unknown as {name:string}|null)?.name||"Courier",items:(row.settlement_items||[]).map(item=>({tracking:item.tracking,actual:Number(item.actual_minor)/100,deductions:Number(item.deductions_minor)/100,partial:item.partial}))}));
  const today=new Date().toISOString().slice(0,10);
  const paidKeys=new Set(batches.flatMap(b=>b.items.map(i=>`${b.courier.toLowerCase().trim()}/${i.tracking.toUpperCase().trim()}`)));
  const dueOrders=allOrders.filter(({order,deliveredOn})=>{
    if(order.status!=="Delivered"||order.method!=="COD")return true;
    const key=`${order.courier.toLowerCase().trim()}/${order.tracking.toUpperCase().trim()}`;
    const due=new Date(`${deliveredOn||order.date}T00:00:00Z`);due.setUTCDate(due.getUTCDate()+(couriers.get(order.courier)?.settlement_days??7));
    return paidKeys.has(key)||due.toISOString().slice(0,10)<=today;
  });
  const results=reconcile(dueOrders.map(x=>x.order),batches,policy);
  const existing=new Map((existingQuery.data||[]).map(x=>[x.record_key,x]));
  const ids=new Map(allOrders.map(x=>[x.order.id,x.dbId]));
  const records=results.map(r=>{
    const old=existing.get(r.key),same=old?.status===r.status;
    return {organization_id:org,record_key:r.key,order_id:ids.get(r.orderId)||null,expected_minor:Math.round(r.expected*100),actual_minor:Math.round(r.actual*100),deductions_minor:Math.round(r.deductions*100),variance_minor:Math.round(r.variance*100),status:r.status,flags:r.flags,note:old?.note||"",resolved:same?old?.resolved||false:false,resolved_by:same?old?.resolved_by||null:null,resolved_at:same?old?.resolved_at||null:null,updated_at:new Date().toISOString()};
  });
  if(records.length){const{error}=await db.from("reconciliation_records").upsert(records,{onConflict:"organization_id,record_key"});if(error)return dbFailure(error);}
  await db.from("audit_logs").insert({organization_id:org,actor_id:context.userId,action:"reconciliation.run",resource:"workspace",details:{matched:results.filter(r=>r.status==="Matched").length,exceptions:results.filter(r=>r.status!=="Matched").length}});
  return apiOk({matched:results.filter(r=>r.status==="Matched").length,exceptions:results.filter(r=>r.status!=="Matched").length,total:results.length});
}
