import type {Order, Batch, Policy, Result} from './types';
import { finance } from './finance';
export function reconcile(orders:Order[], batches:Batch[], policy:Policy):Result[]{
  const key=(courier:string,tracking:string)=>courier.toLowerCase().trim()+'/'+tracking.toUpperCase().trim();
  const rows = new Map<string,Result>();
  for(const o of orders.filter(o=>o.status==='Delivered' && o.method==='COD')){
    const k=key(o.courier,o.tracking);
    rows.set(k,{key:k,orderId:o.id,courier:o.courier,tracking:o.tracking,date:o.date,expected:finance(o,policy).expected,actual:0,deductions:0,variance:0,status:'Missing',flags:[]});
  }
  const counts = new Map<string,number>();
  for(const b of batches) for(const item of b.items){
    const k=key(b.courier,item.tracking);
    const row=rows.get(k)??{key:k,orderId:'',courier:b.courier,tracking:item.tracking,date:b.date,expected:0,actual:0,deductions:0,variance:0,status:'Unmatched',flags:[]};
    row.actual=Math.round((row.actual+item.actual)*100)/100;
    row.deductions=Math.round((row.deductions+item.deductions)*100)/100;
    if(item.partial&&!row.flags.includes('Partial')) row.flags.push('Partial');
    counts.set(k,(counts.get(k)??0)+1); rows.set(k,row);
  }
  for(const row of rows.values()){
    row.variance=Math.round((row.actual-row.expected)*100)/100;
    const n=counts.get(row.key)??0;
    const order=orders.find(o=>o.id===row.orderId);
    const flags:string[]=[];
    if(!order) flags.push('Unmatched');
    if(n>1) flags.push('Duplicate');
    if(!n) flags.push('Missing');
    if(order&&n&&Math.round((row.deductions-order.courierFee)*100)>1) flags.push('Excess deduction');
    if(order&&n&&Math.abs(Math.round(row.variance*100))>1) flags.push(row.variance<0?'Underpaid':'Overpaid');
    row.flags=[...flags,...row.flags];
    row.status=row.flags[0]??'Matched';
  }
  return [...rows.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
