import {redirect} from "next/navigation";
import {configured,userClient} from "@/lib/server";
import SetupWorkspace from "@/components/SetupWorkspace";
export default async function Page(){if(!configured())redirect("/login");const client=await userClient();const{data:{user}}=await client.auth.getUser();if(!user)redirect("/login?next=/workspace/setup");return <SetupWorkspace/>;}
