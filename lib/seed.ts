import type {Data, Order, Batch, Status} from './types';
import {finance, defaultPolicy,taxRate} from './finance';
import {reconcile} from './reconcile';
export function seed():Data {
  const names=['Canvas weekender','Embroidered kurta','Stoneware cup set','Leather cardholder','Cotton throw','Linen co-ord','Desk organiser','Woven tote'];
  const orders:Order[]=Array.from({length:84},(_,i)=>{
    const date='2026-'+(i<48?'11':'10')+'-'+String(1+(i*7+Math.floor(i/4))%30).padStart(2,'0');
    const status:Status=i%17===7?'Returned':i%23===9?'Cancelled':i%18===4?'Pending':i%21===6?'Shipped':'Delivered';
    const o:Order={id:'MG-'+(10482-i),product:names[i%8],channel:['Daraz','Shopify','Storefront'][i%3],date,quantity:1+i%4,price:3200+(i%9)*450,cost:1700+(i%6)*130,discount:i%4*100,courierFee:180+i%4*20,packaging:65,other:45,returnFee:status==='Returned'?170:0,stockLoss:0,method:i%5===2?'Digital':'COD',taxpayer:i%3===2?'Non-filer':'Active',courier:defaultPolicy.couriers[i%4],tracking:'PK'+(8076001+i), status};
    if([0,13,31].includes(i)) o.cost=o.price+150;
    o.taxRateSnapshot=taxRate(o,defaultPolicy);
    return o;
  });
  const batches:Batch[]=[];
  orders.filter(o=>o.status==='Delivered'&&o.method==='COD').forEach((o,i)=>{
    if(i%11===2) return;
    const id='ST-'+o.date.slice(5,7)+'-'+o.courier;
    let b=batches.find(b=>b.id===id);
    if(!b){ b={id,courier:o.courier,date:o.date.slice(0,8)+'30',items:[]};batches.push(b); }
    const expected=finance(o).expected;
    const item={tracking:o.tracking,actual:Math.max(0,Math.round((expected+(i%12===4?-200:i%19===6?125:0))*100)/100),deductions:o.courierFee+(i%12===4?200:0),partial:i%12===4};
    b.items.push(item);
    if(i===8) b.items.push({...item});
  });
  batches[0].items.push({tracking:'PK8000000',actual:2150,deductions:180});
  return {session:null,orders,batches,policy:structuredClone(defaultPolicy),audit:[{id:'initial',actor:'Lahore Goods',role:'Owner',action:'Loaded demonstration records',resource:'Workspace',requestId:'seed-2026',time:'2026-11-30T12:15:00Z',result:'Success'}],results:reconcile(orders,batches,defaultPolicy),history:[],notes:{}};
}
