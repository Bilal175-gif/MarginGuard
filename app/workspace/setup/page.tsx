import {redirect} from "next/navigation";
import {adminClient,configured,userClient} from "@/lib/server";
import SetupWorkspace from "@/components/SetupWorkspace";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page(){if(!configured())redirect("/login");const client=await userClient();const{data:{user}}=await client.auth.getUser();if(!user)redirect("/login?next=/workspace/setup");const{data:membership}=await adminClient().from("memberships").select("role").eq("user_id",user.id).limit(1).maybeSingle();if(membership)redirect(membership.role==="clerk"?"/clerk/dashboard":"/dashboard");return <SetupWorkspace/>;}
