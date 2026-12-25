'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../app/engine.js'),town=require('../app/suzhou.js');

test('all 132 origin x target trailing-origin spoken routes return as back=true and serialize for restore',async()=>{
 const now=1760000000000;
 let count=0;
 for(const origin of town.points){
  for(const target of town.points){
   if(origin.id===target.id)continue;
   count++;
   const text=`先去${target.name}，再去${origin.name}，120分钟`;
   const p=await T.plan({intent:T.read(text),origin});
   assert.deepEqual(p.legs.map(l=>l.to.id),[target.id,origin.id],`${origin.name} -> ${target.name}`);
   assert.equal(p.legs[0].back,false);
   assert.equal(p.legs[1].back,true);
   assert.equal(p.legs[1].stay,0);
   const raw=T.citySession.encode({origin,budget:120,intent:p.intent,fixed:p.fixedIds,past:[],queue:p.legs,skipped:[],extra:0},'chase',now);
   assert.ok(raw,`session encode failed for ${origin.name} -> ${target.name}`);
   const dec=T.citySession.decode(raw,now+1000);
   assert.ok(dec);
   assert.deepEqual(dec.trip.queue.map(l=>l.to.id),[target.id,origin.id]);
   assert.equal(dec.trip.queue[1].back,true);
   assert.deepEqual(dec.trip.fixed,[target.id]);
  }
 }
 assert.equal(count,132);
});

test('all 132 manual stop + spoken return-to-origin combos keep exact stop and back without category-word leaks',async()=>{
 const now=1760000000000;
 let count=0;
 for(const origin of town.points){
  for(const target of town.points){
   if(origin.id===target.id)continue;
   count++;
   const text=`最后回${origin.name}，120分钟`;
   const p=await T.plan({intent:T.read(text),origin,via:[target]});
   assert.deepEqual(p.legs.map(l=>l.to.id),[target.id,origin.id],`${origin.name} via ${target.name}`);
   assert.equal(p.legs[0].back,false);
   assert.equal(p.legs[1].back,true);
   assert.equal(p.legs[1].stay,0);
   const raw=T.citySession.encode({origin,budget:120,intent:p.intent,fixed:p.fixedIds,past:[],queue:p.legs,skipped:[],extra:0},'chase',now);
   assert.ok(raw);
   assert.ok(T.citySession.decode(raw,now+1000));
  }
 }
 assert.equal(count,132);
 // Independent spoken wish still works when origin name itself contains another category word.
 const iceOrigin=town.points.find(p=>p.id==='ice');
 const gate=town.points.find(p=>p.id==='gate');
 const withIndependent=await T.plan({intent:T.read('先喝咖啡，最后回东北街甜品店旁，120分钟'),origin:iceOrigin,via:[gate]});
 assert.deepEqual(withIndependent.legs.map(l=>l.to.id),['gate','coffee','ice']);
 assert.equal(withIndependent.legs.at(-1).back,true);
});

test('mixed manual via stops and spoken wishes align by place identity and reject contradictions',async()=>{
 const origin=town.home;
 const gate=town.points.find(p=>p.id==='gate');
 const boat=town.points.find(p=>p.id==='boat');
 const lion=town.points.find(p=>p.id==='lion');
 const coffee=town.points.find(p=>p.id==='coffee');
 const mixed=await T.plan({
  intent:T.read('先喝咖啡，再去平江路，最后回苏州博物馆，90分钟'),
  origin,
  via:[gate,boat]
 });
 assert.deepEqual(mixed.legs.map(l=>l.to.id),['coffee','gate','boat','museum']);
 assert.equal(mixed.legs.at(-1).back,true);
 assert.deepEqual(mixed.fixedIds,['gate','boat']);

 // Full 2-stop matrix: coffee before second stop + full manual order + back to origin.
 const nonCoffee=town.points.filter(p=>p.id!==origin.id&&p.id!=='coffee');
 let checked=0;
 for(const a of nonCoffee){
  for(const b of nonCoffee){
   if(a.id===b.id)continue;
   checked++;
   const res=await T.plan({
    intent:T.read(`先喝咖啡，再去${b.name}，最后回${origin.name}，120分钟`),
    origin,
    via:[a,b]
   });
   const ids=res.legs.map(l=>l.to.id);
   assert.equal(ids.at(-1),origin.id);
   assert.equal(res.legs.at(-1).back,true);
   const ci=ids.indexOf('coffee'),ai=ids.indexOf(a.id),bi=ids.indexOf(b.id);
   assert.ok(ci>=0&&ai>=0&&bi>=0,`missing stop in ${ids}`);
   assert.ok(ci<bi,`coffee must precede ${b.name}`);
   assert.ok(ai<bi,`manual order ${a.name} < ${b.name} must hold`);
  }
 }
 assert.equal(checked,90);

 // Order contradictions, return-now vs via, and one-way negation semantics.
 await assert.rejects(T.plan({intent:T.read('先去平江路，再去拙政园，90分钟'),origin,via:[gate,boat]}),/顺序不一致/);
 await assert.rejects(T.plan({intent:T.read('先喝咖啡，再去平江路，90分钟'),origin,via:[boat,coffee]}),/不一致/);
 await assert.rejects(T.plan({intent:T.read('先回苏州博物馆'),origin,via:[gate]}),/先回起点/);
 await assert.rejects(T.plan({intent:T.read('先去平江路，再去苏州博物馆，单程'),origin}),/冲突/);

 const noBack=await T.plan({intent:T.read('先去平江路，不回苏州博物馆，60分钟'),origin});
 assert.deepEqual(noBack.legs.map(l=>l.to.id),['boat']);
 assert.equal(noBack.legs[0].back,false);

 const backNowFromMid=await T.plan({intent:T.read('先回苏州博物馆'),origin,start:lion});
 assert.deepEqual(backNowFromMid.legs.map(l=>l.to.id),['museum']);
 assert.equal(backNowFromMid.legs[0].back,true);

 // Spoken explicit origin + same-name trailing return keeps return leg & restores cleanly.
 const explicitOriginLoop=await T.plan({intent:T.read('从苏州博物馆出发，去平江路，再去苏州博物馆，60分钟'),origin});
 assert.deepEqual(explicitOriginLoop.legs.map(l=>l.to.id),['boat','museum']);
 assert.equal(explicitOriginLoop.legs[0].back,false);
 assert.equal(explicitOriginLoop.legs[1].back,true);
 assert.ok(T.citySession.encode({origin,budget:60,intent:explicitOriginLoop.intent,fixed:explicitOriginLoop.fixedIds,past:[],queue:explicitOriginLoop.legs,skipped:[],extra:0},'chase',1760000000000));

 // Mid-trip return to origin as a hiding stop must be rejected at plan time rather than breaking restore.
 await assert.rejects(T.plan({intent:T.read('先去平江路，再去苏州博物馆，再去狮子林，90分钟'),origin}),/起点/);
 await assert.rejects(T.plan({intent:T.read('从苏州博物馆出发，去平江路，再去苏州博物馆，再去狮子林，90分钟'),origin}),/起点/);
});

test('citySession preserves onlyWalk and remaining fixed mandatory stops and rejects invalid flags',async()=>{
 const now=1760000000000;
 const walkOnly=await T.plan({intent:T.read('只想走走不消费，半小时闭环'),origin:town.home});
 const walkTrip={origin:town.home,budget:30,intent:walkOnly.intent,fixed:walkOnly.fixedIds,past:[],queue:walkOnly.legs,skipped:[],extra:0};
 const rawWalk=T.citySession.encode(walkTrip,'chase',now);
 assert.ok(rawWalk);
 const decWalk=T.citySession.decode(rawWalk,now+1000);
 assert.equal(decWalk.trip.intent.onlyWalk,true);
 assert.ok(decWalk.trip.intent.avoid.includes('spend'));
 assert.deepEqual(decWalk.trip.fixed,[]);

 const fixedPlan=await T.plan({intent:T.read('先去平江路，再去狮子林，60分钟回来'),origin:town.home});
 const fixedTrip={origin:town.home,budget:60,intent:fixedPlan.intent,fixed:fixedPlan.fixedIds,past:[fixedPlan.legs[0]],queue:fixedPlan.legs.slice(1),skipped:['gate'],extra:0};
 const rawFixed=T.citySession.encode(fixedTrip,'chase',now);
 assert.ok(rawFixed);
 const decFixed=T.citySession.decode(rawFixed,now+1000);
 assert.deepEqual(decFixed.trip.fixed,['lion']);
 assert.deepEqual(decFixed.trip.skipped,['gate']);

 const obj=JSON.parse(rawFixed);
 assert.equal(T.citySession.decode(JSON.stringify({...obj,ow:2}),now),null);
 assert.equal(T.citySession.decode(JSON.stringify({...obj,fx:['boat']}),now),null);
 assert.equal(T.citySession.decode(JSON.stringify({...obj,fx:['lion','lion']}),now),null);
});
