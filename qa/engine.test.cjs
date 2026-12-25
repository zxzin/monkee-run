'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),T=require('../app/engine');
const run=(text,opts)=>T.plan({intent:T.read(text),...opts});
const names=p=>p.legs.map(l=>l.to.name);
for(const [text,expected] of require('./phrases.cjs')){
 test('中文偏好 · '+text,()=>{
  const a=T.read(text);
  for(const [k,v] of Object.entries(expected)){
   if(Array.isArray(v)&&v.length&&k!=='stops')for(const term of v)assert.ok(a[k].includes(term));
   else assert.deepEqual(a[k],v);
  }
  assert.ok(a.want.every(t=>!a.avoid.includes(t)));
 });
}
test('preferred waterside, round trip, time and exclusions hold for 12 tie breakers',async()=>{
 for(let seed=0;seed<12;seed++){
  const p=await run('刚吃饱，不想再吃，沿河静静走走，不花钱，半小时回来',{seed});
  assert.ok(p.minutes<=30);assert.ok(p.legs.some(l=>l.to.tags.includes('water')));
  assert.equal(p.legs.at(-1).back,true);assert.equal(p.legs.at(-1).to.k,T.home.k);
  for(const l of p.legs){assert.ok(l.back||l.to.free);assert.ok(l.line.length>=2)}
 }
});
test('ordered food, explicitly provided destinations and a variable stop in between',async()=>{
 assert.deepEqual(names(await run('想吃蛋糕再吃烤鸭，半小时')),['雪莓酥房','老灶烤鸭铺']);
 assert.deepEqual(names(await run('先喝咖啡，再去平江路，最后吃烤鸭')),['柳下咖啡','平江路','老灶烤鸭铺']);
 assert.deepEqual(names(await run('一定要去苏州博物馆，再找个蛋糕店，不要咖啡，九十分钟。')),['苏州博物馆','雪莓酥房']);
 assert.deepEqual(names(await run('先去平江路再去拙政园，两小时')),['平江路','拙政园']);
 await assert.rejects(run('先去平江路再去拙政园，五分钟'),e=>e.code==='time'&&e.minimum>5);
});
test('negative preference scopes and actual stair filters',async()=>{
 assert.ok(!names(await run('想吃甜的，不要蛋糕')).includes('雪莓酥房'));
 const coffee=await run('不吃甜的想喝咖啡，别爬台阶');
 assert.ok(names(coffee).includes('柳下咖啡'));
 assert.ok(coffee.legs.every(l=>!l.streets.join('').includes('石阶')&&!l.to.tags.includes('dessert')));
 await assert.rejects(run('不要咖啡',{via:[T.places.find(p=>p.id==='coffee')]}),/冲突/);
});
test('return from the last arrival does not add stops or charges for a visit',async()=>{
 const start=T.places[1];
 const p=await run('我累了想回家，只有两分钟',{start});
 assert.equal(p.legs.length,1);assert.equal(p.legs[0].from,start);assert.equal(p.legs[0].stay,0);
 assert.equal(p.legs[0].to,T.home);assert.ok(p.minutes>2);
});
test('provider cannot rewrite hard requirements, rejected suggestions and timeout',async()=>{
 const text='先去平江路，再到拙政园，不喝咖啡，两小时回来';
 const intent=await T.interpret(text,{suggest:async()=>({want:['coffee','__proto__','quiet','stairs'],stops:['金鸡湖'],minutes:300,roundTrip:false})});
 assert.equal(intent.minutes,120);assert.equal(intent.roundTrip,true);assert.ok(intent.want.includes('quiet'));assert.ok(!intent.want.includes('coffee'));assert.deepEqual(intent.stops,['平江路','拙政园']);
 assert.deepEqual(await T.interpret(text,{suggest:()=>new Promise(()=>{}),timeout:18}),T.read(text));
 assert.deepEqual(await T.interpret(text,{suggest:async()=>{throw new Error()}}),T.read(text));
 const c=new AbortController();c.abort();await assert.rejects(run('三十分钟',{signal:c.signal}),e=>e.code==='cancel');
});
test('online only uses genuine provided lines, with per leg padding and a separate way back',async()=>{
 const calls=[];
 const origin={name:'起点',id:'start',k:'o',point:[120.612,31.305]};
 const provider={search:async()=>[{name:'滨河公园',id:'p',category:'公园',point:[120.615,31.311],source:'mcp'}],
  walk:async({from,to})=>{calls.push([from,to]);return [{line:[from,to],types:[20],meters:362,seconds:300},{line:[from,to],types:[0,6],meters:410,seconds:321}]}};
 const p=await run('河边走走，不爬台阶，三十分钟回来',{provider,origin});
 assert.equal(calls.length,2);assert.deepEqual(calls[0].slice().reverse(),calls[1]);
 assert.equal(p.minutes,19);assert.equal(p.meters,820);assert.equal(p.legs[0].to.source,'mcp');
 await assert.rejects(run('公园',{provider:{...provider,walk:async()=>[]},origin}),/没找到/);
 await assert.rejects(run('沿河走走',{provider:{...provider,search:async()=>{throw new Error('unavailable')}},origin}),/unavailable/);
});
test('when to leave and when to return are independent',async()=>{
 const later=T.read('我现在想出去走走，45 分钟后回家');
 assert.equal(later.backNow,false);assert.equal(later.roundTrip,true);
 assert.deepEqual(names(await run('先去平江路再去拙政园，最后直接回去')),['平江路','拙政园','青桥小院']);
 assert.ok(T.read('现在回起点').backNow);
 assert.ok(T.read('怕人多，别太挤').avoid.includes('busy'));
});
test('model failure to meet a suggestion can never force a longer trip',async()=>{
 const a=await T.interpret('只走十分钟，不喝咖啡',{suggest:async()=>({want:['food','coffee'],minutes:60})});
 const p=await T.plan({intent:a});
 assert.ok(!a.want.includes('coffee'));assert.ok(p.minutes<=10);
});
test('every demo stop has a reachable route and a custom wearable',async()=>{
 const hats=require('../src/hats').HAT_META;
 for(const p of T.catalog){
  const q=await run('2小时回来',{via:[p]});
  assert.equal(q.legs[0].to.k,p.k);
  assert.ok(q.legs[0].meters>0);assert.ok(hats[p.hat]);
  assert.equal(q.legs.at(-1).to,T.home);
 }
});
test('the offered extension always works on the next attempt, including across the twenty minute mark',async()=>{
 const a=T.read('两分钟去平江路再去观前街');
 let offer;
 await assert.rejects(T.plan({intent:a}),err=>{offer=err.minimum;return err.code==='time'});
 const p=await T.plan({intent:{...a,minutes:offer}});
 assert.equal(p.minutes,offer);assert.deepEqual(names(p),['平江路','观前街']);
});
