import { NextRequest } from "next/server";
import { z } from "zod";
import { adminClient, apiError, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";

export async function GET(_request: NextRequest,{params}:{params:Promise<{id:string}>}) {
  const context=await requireContext(); if (isResponse(context)) return context;
  const {id}=await params;
  const {data,error}=await adminClient().from("orders").select("*,products(name),couriers(name)").eq("organization_id",context.organizationId).eq("id",id).maybeSingle();
  if (error) return dbFailure(error); if (!data) return apiError(404,"Order not found.");
  return apiOk(data);
}
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const context=await requireContext();if(isResponse(context))return context;
  const{id}=await params;if(!z.uuid().safeParse(id).success)return apiError(404,"Order not found.");
  let body:unknown;try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const parsed=z.object({channel:z.string().trim().min(1).max(80),tracking:z.string().trim().min(1).max(100),status:z.enum(["Pending","Shipped"])}).safeParse(body);
  if(!parsed.success)return apiError(422,"Only operational fields on pending or shipped orders can be edited.");
  const{data,error}=await adminClient().rpc("update_operational_order",{target_order:id,tenant:context.organizationId,actor:context.userId,new_channel:parsed.data.channel,new_tracking:parsed.data.tracking,new_status:parsed.data.status});
  if(error){if(error.code==="23505")return apiError(409,"Tracking reference already exists.");return apiError(422,"Order cannot be edited in its current state.");}
  return apiOk({id:data});
}
