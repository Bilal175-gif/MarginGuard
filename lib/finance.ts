import type { Order, Policy } from './types';

export const defaultPolicy:Policy = {
  business:'Lahore Goods', couriers:['Leopards','TCS','PostEx','Trax'], minProfit:0, minMargin:0,
  rates:{activeCOD:2, activeDigital:1, nonFilerCOD:4, nonFilerDigital:2},
};

// Form fields and display use PKR. The engine compares integer paisa and basis points.
export function minor(value:number) {
  if (!Number.isFinite(value) || value<0 || value>999999999 || !/^\d+(\.\d{1,2})?$/.test(String(value))) throw Error('Enter a nonnegative amount with up to two decimal places.');
  const [whole,decimal=''] = String(value).split('.');
  return Number(whole)*100+Number(decimal.padEnd(2,'0'));
}
export function taxRate(order:Pick<Order,'method'|'taxpayer'>, policy:Policy) {
  if(order.taxpayer==='Active') return order.method==='COD'?policy.rates.activeCOD:policy.rates.activeDigital;
  return order.method==='COD'?policy.rates.nonFilerCOD:policy.rates.nonFilerDigital;
}
function withheld(amount:number,bps:number) {
  return Math.floor(amount/10000)*bps+Math.floor(((amount%10000)*bps+5000)/10000);
}
export function finance(o:Order, policy:Policy=defaultPolicy) {
  if(!Number.isSafeInteger(o.quantity)||o.quantity<1||o.quantity>10000) throw Error('Quantity must be a whole number from 1 to 10,000.');
  const price=minor(o.price), cost=minor(o.cost), discount=minor(o.discount);
  const gross=price*o.quantity, product=cost*o.quantity, outbound=minor(o.courierFee);
  const packaging=minor(o.packaging), other=minor(o.other), back=minor(o.returnFee), lost=minor(o.stockLoss);
  if(discount>gross) throw Error('Discount exceeds the gross selling amount.');
  if(lost>product) throw Error('Inventory loss exceeds product cost.');
  const normalCosts=product+packaging+outbound+other;
  const rate=o.taxRateSnapshot??taxRate(o,policy), bps=minor(rate), minimum=minor(policy.minProfit), marginTarget=minor(policy.minMargin);
  if(bps>10000||marginTarget>10000) throw Error('Percentages must be between 0 and 100.');
  const net=gross-discount;
  function qualifies(revenue:number){
    const gain=revenue-normalCosts-withheld(revenue,bps);
    if(gain<minimum) return false;
    return BigInt(gain)*BigInt(10000)>=BigInt(revenue)*BigInt(marginTarget);
  }
  let maxDiscount:number|null=null;
  if(qualifies(gross)){
    let lo=0,hi=gross;
    while(lo<hi){
      const mid=lo+Math.ceil((hi-lo)/2);
      if(qualifies(gross-mid)) lo=mid; else hi=mid-1;
    }
    maxDiscount=lo/100;
  }
  const approved=qualifies(net);
  const projected=net-normalCosts-withheld(net,bps);
  const reason=approved?'Meets profit and margin policy':projected<0?'Discount creates a loss':projected<minimum?'Below minimum contribution profit':'Below minimum contribution margin';
  const delivered=o.status==='Delivered', returned=o.status==='Returned', cancelled=o.status==='Cancelled';
  const revenue=delivered?net:0, tax=delivered?withheld(net,bps):0;
  const expenses=delivered?normalCosts:returned?packaging+outbound+other+back+lost:cancelled?packaging+outbound+other+lost:0;
  const profit=revenue-expenses-tax;
  const breakEven=bps===10000&&normalCosts>0?null:Math.ceil((normalCosts/(1-bps/10000||1)+discount)/o.quantity)/100;
  return {gross:gross/100,revenue:revenue/100,rate,tax:tax/100,expenses:expenses/100,profit:profit/100,margin:revenue?profit/revenue*100:0,
    expected:delivered&&o.method==='COD'?(net-outbound-tax)/100:0, returnLoss:returned?expenses/100:0,approved,reason,maxDiscount,breakEven};
}
