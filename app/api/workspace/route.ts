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
  const existing=await admin.from("memberships").select("organization_id").eq("user_id",user.id).limit(1).maybeSingle();
  if(existing.error)return apiError(500,"Could not verify workspace membership.");
  if(existing.data)return apiOk({organizationId:existing.data.organization_id,existing:true});

  const rpc=await client.rpc("create_workspace",{org_name:parsed.data.name});
  if(!rpc.error)return apiOk({organizationId:rpc.data,existing:false},201);

  const organization=await admin.from("organizations").insert({name:parsed.data.name}).select("id").single();
  if(organization.error||!organization.data)return apiError(500,"Could not create the organization.");
  const organizationId=organization.data.id;

  const membership=await admin.from("memberships").insert({
    organization_id:organizationId,
    user_id:user.id,
    role:"owner",
  });
  if(membership.error){
    await admin.from("organizations").delete().eq("id",organizationId);
    return apiError(500,"Could not assign workspace ownership.");
  }

  const [profileResult,policyResult,courierResult]=await Promise.all([
    admin.from("profiles").upsert({
      id:user.id,
      display_name:typeof user.user_metadata?.full_name==="string"?user.user_metadata.full_name:"",
    }),
    admin.from("margin_policies").insert({organization_id:organizationId}),
    admin.from("couriers").insert([
      {organization_id:organizationId,name:"TCS",agreed_fee_minor:18000,settlement_days:7},
      {organization_id:organizationId,name:"Leopards",agreed_fee_minor:18000,settlement_days:7},
      {organization_id:organizationId,name:"PostEx",agreed_fee_minor:18000,settlement_days:7},
      {organization_id:organizationId,name:"Trax",agreed_fee_minor:18000,settlement_days:7},
    ]),
  ]);
  if(profileResult.error||policyResult.error||courierResult.error){
    await admin.from("memberships").delete().eq("organization_id",organizationId).eq("user_id",user.id);
    await admin.from("organizations").delete().eq("id",organizationId);
    return apiError(500,"Workspace setup could not initialize all required records.");
  }

  return apiOk({organizationId,existing:false},201);
}
