export type Role = 'Owner' | 'Clerk';
export type Status = 'Pending'|'Shipped'|'Delivered'|'Returned'|'Cancelled';
export type Method = 'COD'|'Digital';
export type Taxpayer = 'Active'|'Non-filer';
export interface Session {role:Role; name:string; organization:string}
export interface Order {taxRateSnapshot?:number; id:string; product:string; channel:string; date:string; quantity:number; price:number; cost:number; discount:number; courierFee:number; packaging:number; other:number; returnFee:number; stockLoss:number; method:Method; taxpayer:Taxpayer; courier:string; tracking:string; status:Status}
export interface SettlementItem {tracking:string; actual:number; deductions:number; partial?:boolean}
export interface Batch {id:string; courier:string; date:string; items:SettlementItem[]}
export interface Policy {minProfit:number; minMargin:number; rates:{activeCOD:number;activeDigital:number;nonFilerCOD:number;nonFilerDigital:number}; business:string; couriers:string[]}
export interface Audit {id:string; actor:string; role:Role; action:string; resource:string; requestId:string; time:string; result:string}
export interface Result {key:string; orderId:string; courier:string; tracking:string; date:string; expected:number; actual:number; deductions:number; variance:number; status:string; flags:string[]}
export interface Run {id:string; time:string; matched:number; exceptions:number}
export interface Data {session:Session|null; orders:Order[]; batches:Batch[]; policy:Policy; audit:Audit[]; results:Result[]; history:Run[]; notes:Record<string,{text:string;resolved:boolean}>}
