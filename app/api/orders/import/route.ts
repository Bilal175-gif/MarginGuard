import { NextRequest } from "next/server";
import { z } from "zod";
import { adminClient, apiError, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";
import { loadOrderResources, orderInput, prepareOrder } from "@/lib/order-service";
export async function POST(request:NextRequest){
  const context=await requireContext();if(isResponse(context))return context;
  let body:unknown;try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const parsed=z.object({rows:z.array(orderInput).min(1).max(1000)}).safeParse(body);
  if(!parsed.success)return apiError(422,parsed.error.issues[0]?.message||"Invalid import.");
  const resources=await loadOrderResources(context);if(!resources)return apiError(503,"Could not load trusted financial settings.");
  const payloads=[];
  for(let i=0;i<parsed.data.rows.length;i++){
    const checked=await prepareOrder(context,parsed.data.rows[i],resources);
    if(checked instanceof Response)return apiError(422,`Row ${i+2}: ${((await checked.json()) as {error?:string}).error||"Invalid order."}`);
    payloads.push(checked.payload);
  }
  const{data,error}=await adminClient().rpc("import_financial_orders",{payloads});
  return error?dbFailure(error):apiOk({accepted:(data as string[]).length},201);
}
