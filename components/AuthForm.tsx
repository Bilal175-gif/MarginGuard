"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Brand from "./Brand";
import "./live.css";

export default function AuthForm({mode}:{mode:"login"|"signup"}){
  const router=useRouter(),search=useSearchParams();
  const[email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[dark,setDark]=useState(false);
  useEffect(()=>{setDark(localStorage.getItem("mg-theme")==="dark");},[]);
  const configured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
  async function submit(event:React.FormEvent){
    event.preventDefault();setMessage("");
    if(!configured){setMessage("Live accounts are not configured yet. You can explore the public demo.");return;}
    setBusy(true);
    const client=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!);
    try{
      if(mode==="signup"){
        const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${window.location.origin}/auth/callback?next=/workspace/setup`}});
        if(error)throw error;
        if(data.session)router.push("/workspace/setup");else setMessage("Check your email to verify your account, then return to create your workspace.");
      }else{
        const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;
        const next=search.get("next")||"/dashboard";
        router.push(next.startsWith("/")&&!next.startsWith("//")?next:"/dashboard");router.refresh();
      }
    }catch(error){setMessage(error instanceof Error?error.message:"Authentication failed.");}finally{setBusy(false);}
  }
  return <div className={`live-auth ${dark?"dark":""}`}><div className="live-auth-art"><Link href="/"><Brand/></Link><div><span className="live-kicker">MARGINGUARD · INTRATECH 3.0</span><h1>Every order.<br/>Every rupee.<br/><em>Accounted for.</em></h1><p>Follow a COD parcel from sale to courier payout and see where profit slips away.</p></div><small>Zepra-tech · Pakistani ecommerce finance</small></div><main className="live-auth-main"><div className="live-auth-card"><div className="live-auth-head"><span className="live-kicker">{mode==="signup"?"CREATE ACCOUNT":"WELCOME BACK"}</span><button type="button" onClick={()=>{setDark(!dark);localStorage.setItem("mg-theme",dark?"light":"dark");}}>{dark?"Light mode":"Dark mode"}</button></div><h2>{mode==="signup"?"Create your workspace":"Sign in to MarginGuard"}</h2><p>{mode==="signup"?"Verify your email, then set up an organization.":"Use your verified account to access your financial records."}</p><form onSubmit={submit}>{mode==="signup"&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} autoComplete="name"/></label>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode==="signup"?"new-password":"current-password"}/></label>{message&&<div role="alert" className="live-message">{message}</div>}<button disabled={busy} className="live-primary">{busy?"Please wait…":mode==="signup"?"Create account":"Sign in"} →</button></form><div className="live-auth-links">{mode==="signup"?<Link href="/login">Already have an account? Sign in</Link>:<Link href="/signup">New here? Create an account</Link>}<Link href="/demo">Explore the public demo</Link></div></div></main></div>;
}
