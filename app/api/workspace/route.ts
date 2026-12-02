import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk, configured, userClient } from "@/lib/server";
export async function POST(request:NextRequest){
  if(!configured())return apiError(503,"The live workspace is not configured yet.");
  const client=await userClient();const{data:{user}}=await client.auth.getUser();
  if(!user)return apiError(401,"Sign in to continue.");
  let body:unknown;try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const parsed=z.object({name:z.string().trim().min(2).max(100)}).safeParse(body);
  if(!parsed.success)return apiError(422,"Enter an organization name (2–100 characters).");
  const{data,error}=await client.rpc("create_workspace",{org_name:parsed.data.name});
  if(error)return apiError(error.message.includes("already exists")?409:422,error.message.includes("already exists")?"Workspace already exists.":"Could not create workspace.");
  return apiOk({organizationId:data},201);
}
