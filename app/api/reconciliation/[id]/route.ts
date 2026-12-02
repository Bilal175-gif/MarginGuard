import { NextRequest } from "next/server";
import { z } from "zod";
import { adminClient, apiError, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const context=await requireContext();if(isResponse(context))return context;
  const{id}=await params;let body:unknown;try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const p=z.object({note:z.string().max(2000),resolved:z.boolean()}).safeParse(body);if(!p.success)return apiError(422,"Invalid investigation update.");
  if(p.data.resolved&&!p.data.note.trim())return apiError(422,"Add an investigation note before resolving.");
  const admin=adminClient();const{data,error}=await admin.from("reconciliation_records").update({note:p.data.note.trim(),resolved:p.data.resolved,resolved_by:p.data.resolved?context.userId:null,resolved_at:p.data.resolved?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq("organization_id",context.organizationId).eq("id",id).select("id,status,resolved").maybeSingle();
  if(error)return dbFailure(error);if(!data)return apiError(404,"Discrepancy not found.");
  await admin.from("audit_logs").insert({organization_id:context.organizationId,actor_id:context.userId,action:p.data.resolved?"reconciliation.resolve":"reconciliation.note",resource:id,details:{status:data.status}});
  return apiOk(data);
}
