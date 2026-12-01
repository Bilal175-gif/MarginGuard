/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner loads the TS fixture through its CommonJS loader. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), ts=require('typescript');
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,file);
const {finance,defaultPolicy}=require('./finance.ts'),{seed}=require('./seed.ts');
const data=seed(),o={...data.orders[0],price:1000,cost:600,quantity:1,discount:0,other:0,packaging:0,courierFee:100,status:'Delivered',taxRateSnapshot:2};
test('COD profit and payout account for withholding once',()=>{const f=finance(o);assert.equal(f.profit,280);assert.equal(f.tax,20);assert.equal(f.expected,880);});
test('discount ceiling admits the last paisa and blocks the next',()=>{const policy={...defaultPolicy,minProfit:40};const max=finance(o,policy).maxDiscount;assert.equal(finance({...o,discount:max},policy).approved,true);assert.equal(finance({...o,discount:(Math.round(max*100)+1)/100},policy).approved,false);});
test('invalid values and impossible margin',()=>{assert.throws(()=>finance({...o,price:-1}));assert.throws(()=>finance({...o,quantity:0}));assert.equal(finance(o,{...defaultPolicy,minMargin:100}).maxDiscount,null);assert.equal(finance({...o,discount:1000}).margin,0);});
test('returns charge both freight legs and actual stock damage',()=>{const f=finance({...o,status:'Returned',returnFee:50,stockLoss:120});assert.equal(f.revenue,0);assert.equal(f.profit,-270);assert.equal(f.tax,0);});
test('matching engine reports seeded discrepancy cases',()=>{for(const flag of ['Duplicate','Missing','Underpaid','Overpaid','Unmatched','Partial','Excess deduction'])assert.ok(data.results.some(r=>r.flags.includes(flag)),flag);});
test('middleware enforces demo roles and applies CSV changes atomically',async()=>{
  const values=new Map();global.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const {commands}=require('./demo.ts');
  await assert.rejects(commands.runReconciliation(),{status:401});
  await commands.login('Clerk');
  await assert.rejects(commands.savePolicy(defaultPolicy),{status:403});
  const ok={...o,tracking:'IM-TEST',id:'IM-TEST'};
  await assert.rejects(commands.importOrders([ok,ok]),{status:409});
  const saved=()=>JSON.parse(values.get('mg:demo:v1'));
  assert.equal(saved().orders.length,data.orders.length);
  await commands.saveOrder(ok);await commands.saveOrder({...ok,price:1250},true);
  assert.equal(saved().orders.find(x=>x.id===ok.id).price,1250);
  await commands.runReconciliation();
  assert.equal(saved().history.length,1);assert.ok(saved().audit[0].requestId);
});
