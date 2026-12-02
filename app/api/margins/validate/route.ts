import { NextRequest } from "next/server";
import { apiError, apiOk, isResponse, requireContext } from "@/lib/server";
import { orderInput, validateOrder } from "@/lib/order-service";
export async function POST(request:NextRequest) {
  const context=await requireContext(); if (isResponse(context)) return context;
  let body:unknown; try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const parsed=orderInput.safeParse(body); if(!parsed.success)return apiError(422,parsed.error.issues[0]?.message||"Invalid order.");
  const checked=await validateOrder(context,parsed.data);
  if(checked.error)return checked.error;
  return apiOk({finance:checked.result,approved:checked.result?.approved});
}
