import { NextRequest } from "next/server";
import { z } from "zod";
import { adminClient, apiError, apiOk, configured, userClient } from "@/lib/server";
export async function POST(request:NextRequest){
  if(!configured())return apiError(503,"The live workspace is not configured yet.");
  const client=await userClient();const{data:{user}}=await client.auth.getUser();
  if(!user)return apiError(401,"Sign in to continue.");
  let body:unknown;try{body=await request.json();}catch{return apiError(400,"Invalid JSON.");}
  const parsed=z.object({name:z.string().trim().min(2).max(100)}).safeParse(body);
  if(!parsed.success)return apiError(422,"Enter an organization name (2–100 characters).");
  const admin=adminClient();
  const existing=await admin.from("memberships").select("organization_id,role").eq("user_id",user.id).limit(1).maybeSingle();
  if(existing.error)return apiError(500,"Could not verify workspace membership.");
  if(existing.data)return apiOk({
    organizationId:existing.data.organization_id,
    role:existing.data.role,
    existing:true,
  });

  const rpc=await client.rpc("create_workspace",{org_name:parsed.data.name});
  if(rpc.error){
    const membership=await admin.from("memberships").select("organization_id,role").eq("user_id",user.id).limit(1).maybeSingle();
    if(membership.data)return apiOk({
      organizationId:membership.data.organization_id,
      role:membership.data.role,
      existing:true,
    });
    const message=/workspace already exists/i.test(rpc.error.message)
      ? "Workspace membership could not be verified. Please sign in again."
      : "Workspace creation failed. Please try again.";
    return apiError(500,message);
  }

  const membership=await admin.from("memberships").select("organization_id,role").eq("user_id",user.id).limit(1).maybeSingle();
  if(membership.error||!membership.data){
    return apiError(500,"Workspace was created, but membership could not be verified. Please sign in again.");
  }
  return apiOk({
    organizationId:membership.data.organization_id,
    role:membership.data.role,
    existing:rpc.data===membership.data.organization_id ? false : true,
  },201);
}
