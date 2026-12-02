import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { adminClient, apiError, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";
import { minor } from "@/lib/finance";
const schema=z.object({reference:z.string().trim().min(1).max(80),courierId:z.string().uuid(),date:z.iso.date(),items:z.array(z.object({tracking:z.string().trim().min(1).max(100),actual:z.number().nonnegative(),deductions:z.number().nonnegative(),withholding:z.number().nonnegative().default(0),partial:z.boolean().default(false)})).min(1).max(1000)});
export async function GET(request:NextRequest){const context=await requireContext();if(isResponse(context))return context;const page=Math.max(1,Number(request.nextUrl.searchParams.get("page")||1)||1);const limit=25;const{data,error,count}=await adminClient().from("courier_batches").select("id,reference,settled_on,couriers(name),settlement_items(tracking,actual_minor,deductions_minor,withholding_minor,partial)",{count:"exact"}).eq("organization_id",context.organizationId).order("settled_on",{ascending:false}).range((page-1)*limit,page*limit-1);return error?dbFailure(error):apiOk({items:data,page,total:count||0});}
export async function POST(request:NextRequest){
  const context=await requireContext();if(isResponse(context))return context;
  let body:unknown;try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const parsed=schema.safeParse(body);if(!parsed.success)return apiError(422,parsed.error.issues[0]?.message||"Invalid settlement.");
  const input=parsed.data;
  const{data:courier}=await adminClient().from("couriers").select("id").eq("organization_id",context.organizationId).eq("id",input.courierId).maybeSingle();
  if(!courier)return apiError(422,"Select an authorized courier.");
  let items;try{items=input.items.map(i=>({tracking:i.tracking.toUpperCase(),actual_minor:minor(i.actual),deductions_minor:minor(i.deductions),withholding_minor:minor(i.withholding),partial:i.partial}));}catch{return apiError(422,"Amounts must use at most two decimal places.");}
  const hash=createHash("sha256").update(JSON.stringify({courierId:input.courierId,date:input.date,items})).digest("hex");
  const{data,error}=await adminClient().rpc("create_settlement_batch",{payload:{organization_id:context.organizationId,created_by:context.userId,reference:input.reference,courier_id:input.courierId,settled_on:input.date,import_hash:hash,items}});
  return error?dbFailure(error):apiOk({id:data},201);
}
