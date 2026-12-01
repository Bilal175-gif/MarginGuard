'use client';
import {useEffect,useSyncExternalStore} from 'react';
import type {Data, Order, Batch, Policy, Role} from './types';
import {finance,minor,taxRate} from './finance';
import {reconcile} from './reconcile';
import {seed} from './seed';
export type * from './types';
const initial=seed(), storage='mg:demo:v1';
let current=initial, ready=false;
const listeners=new Set<()=>void>();
function emit(){listeners.forEach(l=>l());}
function subscribe(l:()=>void){listeners.add(l);return ()=>{listeners.delete(l);};}
function hydrate(){
  if(ready)return;
  try{const saved=localStorage.getItem(storage);if(saved) current=JSON.parse(saved);}catch{current=initial;}
  ready=true;emit();
}
export class ApiError extends Error{
  constructor(public status:number,message:string,public requestId:string){super(message);}
}
const errors:Record<number,string>={400:'Invalid request.',401:'Sign in to a demo session.',403:'Requires the Business Owner role.',404:'Record not found.',409:'Duplicate record.',422:'Invalid data.',429:'Too many requests. Retry shortly.',500:'Demo service unavailable. Retry.'};
export async function previewError(status:number){throw new ApiError(status,errors[status]??'Request failed.',crypto.randomUUID());}
function commit(next:Data){localStorage.setItem(storage,JSON.stringify(next));current=next;emit();}
async function request(action:string,resource:string,apply:(d:Data,id:string)=>void,owner=false){
  hydrate();
  const id=crypto.randomUUID();
  await new Promise(resolve=>setTimeout(resolve,120));
  const session=current.session;
  if(!session)throw new ApiError(401,errors[401],id);
  if(owner&&session.role!=='Owner')throw new ApiError(403,errors[403],id);
  const next=structuredClone(current);
  try{
    apply(next,id);
    next.audit.unshift({id,actor:session.name,role:session.role,action,resource,requestId:id,time:new Date().toISOString(),result:'Success'});
    commit(next);
    return {requestId:id,ok:true};
  }catch(e){if(e instanceof ApiError) throw e;throw new ApiError(422,e instanceof Error?e.message:'Invalid request.',id);}
}
function word(value:string,label:string){
  if(typeof value!=='string'||!value.trim()||value.length>160||/[\u0000-\u001f]/.test(value))throw Error('Invalid '+label+'.');
  return value.trim();
}
function date(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||new Date(value).toISOString().slice(0,10)!==value)throw Error('Invalid date.');}
function putOrder(d:Data,input:Order,editing:boolean,id:string){
  const o={...input};
  for(const key of ['id','tracking','product','courier','channel'] as const)o[key]=word(o[key],key);
  o.tracking=o.tracking.toUpperCase();
  date(o.date);
  if(!['Active','Non-filer'].includes(o.taxpayer)||!['COD','Digital'].includes(o.method)||!['Pending','Shipped','Delivered','Returned','Cancelled'].includes(o.status))throw Error('Invalid order classification.');
  if(!d.policy.couriers.includes(o.courier))throw Error('Unknown courier.');
  const at=d.orders.findIndex(old=>old.id.toUpperCase()===o.id.toUpperCase());
  if(editing&&at===-1)throw new ApiError(404,errors[404],id);
  if(!editing&&at>=0||d.orders.some((old,i)=>i!==at&&old.courier===o.courier&&old.tracking===o.tracking))throw new ApiError(409,'Duplicate order reference or tracking number.',id);
  const existing=d.orders[at];
  o.taxRateSnapshot=existing&&existing.method===o.method&&existing.taxpayer===o.taxpayer?existing.taxRateSnapshot??taxRate(o,d.policy):taxRate(o,d.policy);
  const f=finance(o,d.policy);
  if(!f.approved&&!['Returned','Cancelled'].includes(o.status))throw Error(f.reason);
  if(editing)d.orders[at]=o;else d.orders.unshift(o);
}
function putBatch(d:Data,input:Batch,id:string){
  const b={...input,id:word(input.id,'batch reference'),courier:word(input.courier,'courier')};
  date(b.date);
  if(!d.policy.couriers.includes(b.courier))throw Error('Unknown courier.');
  if(d.batches.some(x=>x.id.toUpperCase()===b.id.toUpperCase()))throw new ApiError(409,'Duplicate batch reference.',id);
  if(!b.items.length)throw Error('Add at least one tracking record.');
  b.items=b.items.map(item=>{minor(item.actual);minor(item.deductions);return {...item,tracking:word(item.tracking,'tracking').toUpperCase()};});
  d.batches.unshift(b);
}
function refresh(d:Data){d.results=reconcile(d.orders,d.batches,d.policy);}
export const commands={
  async login(role:Role){hydrate();if(!['Owner','Clerk'].includes(role))throw Error('Invalid role');commit({...current,session:{role,name:role==='Owner'?'Ayesha Khan':'Hamza Ali',organization:'Lahore Goods'}});},
  async logout(){hydrate();commit({...current,session:null});},
  saveOrder:(o:Order,editing=false)=>request(editing?'Edited order':'Added order',o.id,(d,id)=>{putOrder(d,o,editing,id);refresh(d);}),
  importOrders:(rows:Order[])=>request('Imported orders',rows.length+' orders',(d,id)=>{if(rows.length<1||rows.length>1000)throw Error('Import 1 to 1,000 rows.');rows.forEach(o=>putOrder(d,o,false,id));refresh(d);}),
  saveBatch:(b:Batch)=>request('Recorded settlement',b.id,(d,id)=>{putBatch(d,b,id);refresh(d);}),
  importBatches:(rows:Batch[])=>request('Imported settlements',rows.length+' batches',(d,id)=>{if(rows.length<1||rows.length>1000)throw Error('Import 1 to 1,000 batches.');rows.forEach(b=>putBatch(d,b,id));refresh(d);}),
  runReconciliation:()=>request('Ran reconciliation','Courier settlements',(d,id)=>{refresh(d);const matched=d.results.filter(r=>r.status==='Matched').length;d.history.unshift({id,time:new Date().toISOString(),matched,exceptions:d.results.length-matched});}),
  setNote:(key:string,text:string,resolved:boolean)=>request('Updated investigation',key,d=>{if(!d.results.some(r=>r.key===key))throw Error('Unknown record.');if(text.length>2000)throw Error('Note exceeds 2,000 characters.');d.notes[key]={text:text.trim(),resolved};}),
  savePolicy:(p:Policy)=>request('Updated policy','Margin policy',d=>{minor(p.minProfit);if(minor(p.minMargin)>10000||Object.values(p.rates).some(r=>minor(r)>10000))throw Error('Percentages must be between 0 and 100.');word(p.business,'business name');if(!p.couriers.length||p.couriers.some(c=>!c.trim()))throw Error('Enter a courier.');d.policy=structuredClone(p);},true),
  reset:()=>request('Reset demo','Workspace',d=>Object.assign(d,seed(),{session:d.session}),true),
};
export function useDemo(){
  const d=useSyncExternalStore(subscribe,()=>current,()=>initial);
  const hydrated=useSyncExternalStore(subscribe,()=>ready,()=>false);
  useEffect(hydrate,[]);
  return {...d,...commands,ready:hydrated};
}
