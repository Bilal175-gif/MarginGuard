"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {ArrowLeftRight,ArrowRight,BarChart3,Bell,Box,Building2,ChevronDown,ChevronRight,ClipboardList,GitFork,House,LogOut,Menu,Moon,PanelLeftClose,ReceiptText,Search,Settings,ShieldCheck,Store,Sun,Truck,Upload} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import {useDemo} from "@/lib/demo";
import Brand from "./Brand";
import Dashboard from "./Dashboard";
import Login from "./Login";
import Workflows from "./Workflows";
import "./shell.css";

const groups:Array<[string,Array<[string,string,LucideIcon]>]>=[
 ["Workspace",[["dashboard","Overview",House],["orders","Orders",Box],["settlements","Courier settlements",Truck],["reconciliation","Reconciliation",ArrowLeftRight]]],
 ["Financial intelligence",[["margin-guard","Margin Guard",ShieldCheck],["tax-ledger","Tax ledger",ReceiptText],["reports","Reports",BarChart3]]],
 ["Administration",[["audit-logs","Audit logs",ClipboardList],["settings","Settings",Settings]]],
 ["Developer",[["architecture","Architecture",GitFork]]],
];
const restricted=["dashboard","reports","settings","audit-logs","tax-ledger"];
export default function Workspace({page}:{page:string}){
 const demo=useDemo(), router=useRouter(), session=demo.session;
 const [mobile,showMobile]=useState(false),[compact,collapse]=useState(false),[dark,theme]=useState(false),[panel,setPanel]=useState(""),[query,search]=useState("");
 const home=page==="home", isLogin=page==="login", clerk=session?.role==="Clerk", overview=home||page==="dashboard"||page==="clerk/dashboard";
 useEffect(()=>{theme(localStorage.getItem("mg-theme")==="dark");},[]);
 useEffect(()=>{if(demo.ready&&!home&&!isLogin&&!session) router.replace("/login?next="+encodeURIComponent("/"+page));},[demo.ready,home,isLogin,session,router,page]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){setPanel("");showMobile(false)}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[]);
 const title=overview?"Overview":groups.flatMap(g=>g[1]).find(n=>n[0]===page)?.[1]??"Workspace";
 const link=(s:string)=>s==="dashboard"&&clerk?"/clerk/dashboard":!session&&s!=="architecture"?"/login?next="+encodeURIComponent("/"+s):"/"+s;
 const navs=groups.map(([g,items])=>[g,items.filter(([key])=>!clerk||key==="dashboard"||!restricted.includes(key))] as const);
 function toggle(s:string){setPanel(panel===s?"":s)}
 if(!demo.ready || (!home&&!isLogin&&!session))return <main className="mg-skeleton" aria-busy="true" aria-label="Loading workspace"><Brand/><div/><div/><div/></main>;
 if(isLogin)return <Login/>;
 const denied=clerk&&restricted.includes(page)||page==="clerk/dashboard"&&!clerk;
 return <div className={'mg-app '+(dark?'dark ':'')+(compact?'compact ':'')+(mobile?'open':'')}>
 {mobile&&<button className="mg-scrim" onClick={()=>showMobile(false)} aria-label="Close menu"/>}
 <aside className="mg-side"><Link href="/" className="mg-logo" aria-label="MarginGuard home"><Brand/></Link>
 <button className="mg-org" onClick={()=>toggle("org")}><Store size={19}/><span>{demo.policy.business}</span><ChevronDown size={14}/></button>
 {panel==="org"&&<div className="mg-org-detail"><Building2 size={15}/> PKR · Demo workspace</div>}
 <nav>{navs.map(([group,items])=>items.length>0&&<section key={group}><small>{group}</small>{items.map(([key,label,Icon])=><Link key={key} title={label} href={link(key)} className={page===key||(overview&&key==="dashboard")?"active":""}><Icon size={18}/><span>{label}</span></Link>)}</section>)}</nav>
 <div className="mg-profile"><span className="mg-avatar">{clerk?"BC":"BO"}</span><div><b>{session?.name??"Demo workspace"}</b><small>{clerk?"Billing Clerk":"Business Owner"}</small></div>{session?<button aria-label="Sign out" onClick={async()=>{await demo.logout();router.push("/login")}}><LogOut size={16}/></button>:<Link aria-label="Sign in" href="/login"><ArrowRight size={16}/></Link>}</div></aside>
 <section className="mg-main"><header className="mg-top"><button className="mg-collapse" aria-label="Toggle sidebar" onClick={()=>window.innerWidth<900?showMobile(!mobile):collapse(!compact)}>{compact?<Menu size={18}/>:<PanelLeftClose size={18}/>}</button><span className="mg-crumb">Workspace <i>/</i> <b>{title}</b></span><div className="mg-tools"><span className="mg-demo"><i/> Demo mode</span><button title="Search workspace" aria-label="Search workspace" onClick={()=>toggle("search")}><Search/></button><button aria-label="Review notifications" onClick={()=>toggle("alerts")}><Bell/></button><button aria-label="Switch theme" onClick={()=>{theme(!dark);localStorage.setItem("mg-theme",dark?"light":"dark")}}>{dark?<Sun/>:<Moon/>}</button><Link className="mg-primary" href={link("orders?action=import")}><Upload size={16}/> Import orders</Link></div></header>
 {panel==="search"&&<div className="mg-pop"><label>Search workspace<input autoFocus value={query} onChange={e=>search(e.target.value)} placeholder="Find a page…"/></label>{navs.flatMap(g=>g[1]).filter(n=>n[1].toLowerCase().includes(query.toLowerCase())).map(([k,l])=><Link href={link(k)} key={k} onClick={()=>setPanel("")}>{l}<ChevronRight size={14}/></Link>)}{!navs.flatMap(g=>g[1]).some(n=>n[1].toLowerCase().includes(query.toLowerCase()))&&<p>No pages found.</p>}</div>}
 {panel==="alerts"&&<div className="mg-pop"><b>Review queue</b><Link href={link("reconciliation")}>{demo.results.filter(r=>r.status.toLowerCase()!=="matched"&&!demo.notes[r.key]?.resolved).length} open discrepancies <ChevronRight size={14}/></Link></div>}
 <main className="mg-content">{denied?<div className="mg-card"><ShieldCheck/><h1>Access denied</h1><p>This page requires a different demo role.</p><Link href={link("dashboard")}>Open my dashboard</Link></div>:overview?<Dashboard clerk={clerk} link={link}/>:<Workflows page={page}/>}</main>
 </section></div>
}
