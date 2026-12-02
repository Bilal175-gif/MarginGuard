"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export const money = (n: number) => "PKR " + n.toLocaleString("en-PK", {maximumFractionDigits:2});
export function Header({title,description,children}:{title:string;description:string;children?:ReactNode}) {
 return <header className="wf-head"><div><h1>{title}</h1><p>{description}</p></div><div className="wf-actions">{children}</div></header>
}
export function VisualGuide({image,title,description,onAskAi,prompt}:{image:string;title:string;description:string;onAskAi?:(p?:string)=>void;prompt?:string}) {
 return <section className="wf-visual-banner" aria-label={title}><img src={image} alt={title}/><div><h3>{title}</h3><p>{description}</p></div>{onAskAi&&<div className="wf-visual-actions"><button type="button" onClick={()=>onAskAi(prompt)}>Ask Mina</button></div>}</section>
}
export function Panel({title,sub,children}:{title:string;sub?:string;children:ReactNode}) {
 return <section className="wf-panel"><h2>{title}</h2>{sub && <p className="wf-sub">{sub}</p>}{children}</section>
}
export function Stats({items}:{items:[string,ReactNode][]}) {
 return <div className="wf-stats">{items.map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="wf-field"><span>{label}</span>{children}</label>}
export function Choice({label,value,options,change,all}:{label:string;value:string;options:readonly string[];change:(v:string)=>void;all?:boolean}) {
 return <Field label={label}><select value={value} onChange={e=>change(e.target.value)}>{all&&<option value="">All {label.toLowerCase()}</option>}{options.map(v=><option key={v}>{v}</option>)}</select></Field>
}
export function Numeric({label,value,change,min=0,max,step="0.01"}:{label:string;value:number;change:(n:number)=>void;min?:number;max?:number;step?:string}) {
 return <Field label={label}><input type="number" required min={min} max={max} step={step} value={Number.isFinite(value)?value:""} onChange={e=>change(e.currentTarget.valueAsNumber)}/></Field>
}
export function Dates({start,end,setStart,setEnd}:{start:string;end:string;setStart:(s:string)=>void;setEnd:(s:string)=>void}) {return <><Field label="From"><input type="date" value={start} max={end||undefined} onChange={e=>setStart(e.target.value)}/></Field><Field label="Through"><input type="date" value={end} min={start||undefined} onChange={e=>setEnd(e.target.value)}/></Field></>}
export function dateMatch(date:string,start:string,end:string){return (!start||date.slice(0,10)>=start)&&(!end||date.slice(0,10)<=end)}
export function Pill({children,tone=""}:{children:ReactNode;tone?:string}){return <span className={'wf-pill '+tone}>{children}</span>}
export function Table({heads,rows,empty="No records match these filters."}:{heads:string[];rows:ReactNode[][];empty?:string}){return <div className="wf-scroll" tabIndex={0} role="region" aria-label={heads[0]+" table"}><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="wf-empty">{empty}</p>}</div>}
export function Modal({title,children,close}:{title:string;children:ReactNode;close:()=>void}) {
 const ref=useRef<HTMLDialogElement>(null), id=useId();
 useEffect(()=>{const el=ref.current;el?.showModal();return ()=>el?.close()},[]);
 return <dialog ref={ref} aria-labelledby={id} className="wf-dialog" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="wf-dialogbody"><header><h2 id={id}>{title}</h2><button onClick={close} aria-label="Close dialog">×</button></header>{children}</div></dialog>
}
export function useCommand(){const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");async function run(fn:()=>Promise<unknown>,success:string,after?:()=>void){if(busy)return;setBusy(true);setError("");setMessage("");try{await fn();setMessage(success);after?.()}catch(e){setError(e instanceof Error?e.message:"Request failed. Please retry.")}finally{setBusy(false)}}return {busy,error,message,run,clear(){setError("");setMessage("")}}}
export function Notice({c}:{c:ReturnType<typeof useCommand>}) {return <>{c.error&&<div role="alert" className="wf-notice bad">{c.error}</div>}{c.message&&<div role="status" className="wf-notice good">{c.message}</div>}</>}
export function downloadCsv(name:string,headers:string[],rows:(string|number)[][]){const escape=(v:string|number)=>{let s=String(v);if(typeof v==="string"&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const url=URL.createObjectURL(new Blob([[headers,...rows].map(r=>r.map(escape).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function parseCsv(text:string){const rows:string[][]=[];let row:string[]=[],cell="",quoted=false,closed=false;const push=()=>{row.push(cell.trim());cell="";closed=false};for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c}else if(c==='"'&&!cell&&!closed)quoted=true;else if(c===",")push();else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;push();if(row.some(Boolean))rows.push(row);row=[]}else if(c==='"'||(closed&&!/\s/.test(c)))throw Error("Invalid quoting in CSV.");else cell+=c}if(quoted)throw Error("Unclosed quote in CSV.");push();if(row.some(Boolean))rows.push(row);return rows}
export function CsvDialog<T>({title,columns,sample,decode,save,close,done}:{title:string;columns:string[];sample:(string|number)[];decode:(r:Record<string,string>,i:number)=>T;save:(r:T[])=>Promise<unknown>;close:()=>void;done:()=>void}){
 const [preview,setPreview]=useState<string[][]>([]),[records,setRecords]=useState<T[]>([]),[errors,setErrors]=useState<string[]>([]),cmd=useCommand();
 async function read(f?:File){setPreview([]);setRecords([]);setErrors([]);cmd.clear();if(!f)return;try{if(f.size>1024*1024)throw Error("File exceeds 1 MB.");if(!/\.csv$/i.test(f.name))throw Error("Select a .csv file.");const [header,...rows]=parseCsv((await f.text()).replace(/^\uFEFF/,""));if(!header||columns.some(c=>!header.includes(c))||new Set(header).size!==header.length)throw Error("Column headers must match the template.");if(!rows.length||rows.length>1000)throw Error("Upload between 1 and 1,000 rows.");let issues:string[]=[];const good:T[]=[];rows.forEach((r,i)=>{try{if(r.length!==header.length)throw Error("Wrong column count.");good.push(decode(Object.fromEntries(header.map((k,j)=>[k,r[j]])),i))}catch(e){issues=[...issues,'Row '+(i+2)+': '+(e instanceof Error?e.message:"Invalid value")]}});setErrors(issues);setPreview(rows.map(r=>columns.map(c=>r[header.indexOf(c)])));setRecords(good)}catch(e){setErrors([e instanceof Error?e.message:"Unable to read file."])}}
 return <Modal title={title} close={close}><p>Upload up to 1,000 rows in a CSV file (1 MB maximum). Monetary values use PKR.</p><button onClick={()=>downloadCsv("marginguard-template",columns,[sample])}>Download CSV template</button><Field label="CSV file"><input type="file" accept=".csv,text/csv" onChange={e=>void read(e.target.files?.[0])}/></Field>{preview.length>0&&<><p>{records.length} valid of {preview.length} rows · First 5 shown</p><Table heads={columns} rows={preview.slice(0,5)}/></>}{errors.length>0&&<div className="wf-notice bad" role="alert">{errors.slice(0,8).map(e=><div key={e}>{e}</div>)}{errors.length>8&&<div>{errors.length-8} more errors</div>}</div>}<Notice c={cmd}/><button className="wf-primary" disabled={!records.length||!!errors.length||cmd.busy} onClick={()=>void cmd.run(()=>save(records),"Imported",done)}>{cmd.busy?"Importing…":"Import validated rows"}</button></Modal>
}
