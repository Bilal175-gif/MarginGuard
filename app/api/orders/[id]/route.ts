import { NextRequest } from "next/server";
import { adminClient, apiError, apiOk, dbFailure, isResponse, requireContext } from "@/lib/server";

export async function GET(_request: NextRequest,{params}:{params:Promise<{id:string}>}) {
  const context=await requireContext(); if (isResponse(context)) return context;
  const {id}=await params;
  const {data,error}=await adminClient().from("orders").select("*,products(name),couriers(name)").eq("organization_id",context.organizationId).eq("id",id).maybeSingle();
  if (error) return dbFailure(error); if (!data) return apiError(404,"Order not found.");
  return apiOk(data);
}
