"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { endpoints, entities } from "../../lib/architecture";
import "./architecture.css";

const sections = ["System map", "API explorer", "Data model", "Security"] as const;
const workflows = ["Authentication","Order creation","Courier reconciliation","Margin validation"];
const flows = [
  ["Session request","Session metadata","Verify identity","Membership lookup","Role and organization","Session result"],
  ["Order form","Typed request","Authorize write","Pricing engine","Order + ledger","Audit event"],
  ["Courier batch","Validate rows","Authorize batch","Match tracking","Post variances","Audit event"],
  ["Discount preview","Validate inputs","Verify membership","Margin engine","Policy snapshot","Decision"],
];
const descriptions = [
  "The browser renders the workspace for a Business Owner or Billing Clerk. All input crosses a trust boundary.",
  "The browser sends same-origin requests. The route handler validates inputs again before any financial write.",
  "The route handler verifies the Supabase user, loads database membership and checks the role.",
  "A Route Handler calls the domain service with the verified tenant context and validated data.",
  "PostgreSQL applies tenant-scoped keys and RLS. Financial postings share one transaction.",
  "Financial writes return a result and create an audit record in PostgreSQL.",
];
const layers = ["Presentation","API route","Authentication","Domain service","Data access","Outcome"];
const coordinates = [[124,68],[364,68],[604,68],[604,184],[364,184],[124,184]];
function FlowMap() {
  const [flow, setFlow] = useState(1);
  const [selected, select] = useState(1);
  const [zoom,setZoom] = useState(1);
  const [expanded,setExpanded] = useState(false);
  const labels = flows[flow];
  return <section className={'arc-panel '+(expanded?'arc-full':'')} onKeyDown={e=>{if(e.key==="Escape")setExpanded(false)}}>
    <div className="arc-heading"><div><small>REQUEST LIFECYCLE</small><h2>Workflow canvas</h2></div><button onClick={()=>setExpanded(!expanded)}>{expanded?"Close fullscreen":"Fullscreen ↗"}</button></div>
    <div className="arc-tabs">{workflows.map((w,i)=><button key={w} aria-pressed={flow===i} onClick={()=>{setFlow(i); select(0)}}>{w}</button>)}</div>
    <div className="arc-canvas"><svg viewBox={`0 0 ${730/zoom} ${255/zoom}`} aria-label={workflows[flow]+" architecture flow"}>
      <defs><marker id="arc-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="#6f92c7"/></marker></defs>
      {coordinates.slice(1).map(([x,y],i)=>{const [a,b]=coordinates[i]; const dx=Math.sign(x-a),dy=Math.sign(y-b); return <line key={i} x1={a+dx*95} y1={b+dy*31} x2={x-dx*99} y2={y-dy*35} stroke="#7795ba" strokeWidth="2" markerEnd="url(#arc-arrow)"/>})}
      {coordinates.map(([x,y],i)=><g key={i} role="button" tabIndex={0} aria-label={labels[i]} onClick={()=>select(i)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(i)}}} className={selected===i?"arc-selected":""}><rect x={x-95} y={y-31} width="190" height="62" rx="8"/><text x={x-78} y={y-6} className="arc-svg-small">{layers[i].toUpperCase()}</text><text x={x-78} y={y+15}>{labels[i]}</text></g>)}
    </svg></div>
    <div className="arc-tools"><span>Browser → Next.js route → PostgreSQL</span><div><button aria-label="Zoom out" onClick={()=>setZoom(Math.max(.8,zoom-.1))}>−</button><button onClick={()=>setZoom(1)}>Fit view</button><button aria-label="Zoom in" onClick={()=>setZoom(Math.min(1.4,zoom+.1))}>+</button></div></div>
    <div className="arc-inspect" aria-live="polite"><strong>{labels[selected]}</strong><span>{descriptions[selected]}</span></div>
  </section>
}
function Explorer(){
 const [term,search]=useState(""),[method,filter]=useState("All"),[index,pick]=useState(0),[copied,copy]=useState("");
 const rows=endpoints.filter(e=>(method==="All"||e.method===method)&&(e.path+" "+e.purpose).toLowerCase().includes(term.toLowerCase()));
 const ep=rows[index]||rows[0];
 return <section className="arc-panel"><small>IMPLEMENTED SOURCE ROUTES · LIVE USE REQUIRES SUPABASE</small><h2>API explorer</h2><div className="arc-controls"><input aria-label="Search endpoints" placeholder="Search endpoints…" value={term} onChange={e=>{search(e.target.value);pick(0)}}/><select aria-label="Filter HTTP method" value={method} onChange={e=>{filter(e.target.value);pick(0)}}>{["All","GET","POST","PATCH"].map(v=><option key={v}>{v}</option>)}</select></div>
 {ep?<div className="arc-split"><div className="arc-scroll">{rows.map((e,i)=><button key={e.method+e.path} aria-pressed={ep===e} onClick={()=>{pick(i);copy("")}}><b>{e.method}</b> {e.path}</button>)}</div><div><h3>{ep.purpose}</h3><p>{ep.ownerOnly?"Business Owner":"Business Owner · Billing Clerk"} · Organization scoped</p><p>{ep.validation}</p>{[["Request",ep.request],["Example response",{requestId:"preview-001",data:ep.response}]].map(([title,example])=><div key={String(title)}><div className="arc-heading"><strong>{String(title)}</strong><button onClick={async()=>{try{await navigator.clipboard.writeText(JSON.stringify(example,null,2));copy(String(title))}catch{copy("unavailable")}}}>{copied===title?"Copied":"Copy"}</button></div><pre>{JSON.stringify(example,null,2)}</pre></div>)}{copied==="unavailable"&&<p>Clipboard unavailable. Select the example to copy it.</p>}</div></div>:<p>No matching endpoints.</p>}</section>
}
function Model(){
 const [entity,set]=useState("orders"),data=entities[entity];
 const children=Object.keys(entities).filter(k=>entities[k].parents.includes(entity));
 return <section className="arc-panel"><small>POSTGRESQL · MIGRATION SCHEMA</small><h2>Entity relationships</h2><p>Select a table to trace its keys and relationships. Each arrow follows one parent to many child rows.</p><div className="arc-entities">{Object.keys(entities).map(k=><button key={k} aria-pressed={k===entity} onClick={()=>set(k)}>{k}</button>)}</div><div className="arc-relation">{[["Parent tables",data.parents],["Selected table",[entity]],["Child tables",children]].map(([label,items])=><div key={String(label)}><small>{label}</small>{(items as string[]).length?(items as string[]).map(k=><button key={k} onClick={()=>set(k)}>{k}</button>):<p>None</p>}</div>)}</div><h3>{entity}</h3><p>Primary key <code>id UUID</code> · Fields <code>{data.fields}</code></p><p>Tenant tables carry an organization key. Composite foreign keys enforce organization ownership across relationships.</p></section>
}
function Security(){
 return <section id="security" className="arc-panel"><small>SERVER AND DATABASE SECURITY</small><h2>Security boundaries</h2><div className="arc-steps">{["Untrusted browser","Verify session","Authorize membership","Validate input","Enforce pricing","Apply database RLS"].map((s,i)=><div key={s}><b>{i+1}</b>{s}</div>)}</div><h3>Role permissions</h3><table><thead><tr><th>Capability</th><th>Business Owner</th><th>Billing Clerk</th></tr></thead><tbody>{[["Read & record orders","Organization","Permitted records"],["Reconcile settlements","Organization","Permitted records"],["Financial reports & audit","Allowed","Restricted"],["Change margin settings","Allowed","Restricted"],["Delete posted entries","Denied","Denied"]].map(r=><tr key={r[0]}>{r.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table><p>Live API routes verify Supabase users and membership. Financial table writes are limited to server-held credentials; RLS limits direct tenant reads. The public demo remains browser-simulated.</p></section>
}
export default function Architecture(){
 const [tab,set]=useState<typeof sections[number]>("System map");const panel=useRef<HTMLDivElement>(null);
 return <main className="arc"><header><Link href="/" className="arc-brand"><span>Ｍ</span> MarginGuard</Link><span className="arc-divider">/</span><strong>Engineering</strong><Link className="arc-back" href="/">← Back to site</Link></header><div className="arc-body"><div className="arc-intro"><div><small>INTRATECH 3.0 &nbsp; / &nbsp; ENGINEERING CONSOLE</small><h1>System Architecture &amp; API Flow</h1><p>Trace an order from the workspace to its financial record.</p></div><div className="arc-actions"><a href="https://github.com/Bilal175-gif/MarginGuard">View GitHub ↗</a><button onClick={()=>{set("API explorer");panel.current?.scrollIntoView({behavior:"smooth"})}}>Open API explorer →</button></div></div>
 <nav className="arc-nav" aria-label="Architecture sections">{sections.map(s=><button key={s} aria-pressed={s===tab} onClick={()=>set(s)}>{s}</button>)}</nav>
 <div ref={panel}>{tab==="System map"?<FlowMap/>:tab==="API explorer"?<Explorer/>:tab==="Data model"?<Model/>:<Security/>}</div>
 <div className="arc-bottom"><section className="arc-panel"><small>DEPLOYMENT STACK</small><h2>Technology stack</h2>{[["▲","Next.js + React","App Router and typed client"],["TS","TypeScript","Shared contracts and policy inputs"],["▲","Vercel","Application hosting"],["▱","Supabase · connection required","Identity, PostgreSQL and RLS"]].map(([icon,name,what])=><div className="arc-line" key={name}><span className="arc-icon">{icon}</span><b>{name}</b><span>{what}</span></div>)}</section><section className="arc-panel"><small>COMPETITION ROADMAP</small><h2>Implementation scope</h2>{[["Day1-P1","Problem & Scope"],["Day1-P2","Architecture & Security"],["Day1-P3","Frontend & Middleware demo"],["Day2","Server routes & SQL migrations; production database pending"]].map(([id,name])=><div className="arc-line" key={id}><code>{id}</code><b>{name}</b></div>)}</section></div></div></main>
}
