'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../app/engine.js'),town=require('../app/suzhou.js');
const cityPlan=(text,opts={})=>T.plan({intent:T.read(text),origin:town.home,...opts});
const demoPlan=(text,opts={})=>T.plan({intent:T.read(text),...opts});

test('half-hour loops, colloquial durations, return negations, and false-positive number guards',async()=>{
 for(const phrase of ['半小时闭环','走个半小时闭环','半小时绕一圈','半小时回出发点','30分钟回原点','半个多小时回来','0.5小时回来','两刻钟回来']){
  const a=T.read(phrase);
  assert.equal(a.minutes,30,phrase);
  assert.equal(a.roundTrip,true,phrase);
  assert.equal(a.backNow,false,phrase);
  const p=await cityPlan(phrase);
  assert.ok(p.minutes<=30,phrase+' -> '+p.minutes);
  assert.equal(p.legs.at(-1).back,true,phrase);
  assert.equal(p.legs.at(-1).to.id,town.home.id,phrase);
  assert.equal(p.meters,null);
 }
 for(const phrase of ['半小时，不回来','半小时单程','半小时，只去不回','半小时，不走闭环','半小时先不回去']){
  const a=T.read(phrase);
  assert.equal(a.minutes,30,phrase);
  assert.equal(a.roundTrip,false,phrase);
  assert.equal(a.noReturn,true,phrase);
  const p=await cityPlan(phrase);
  assert.ok(p.minutes<=30);
  assert.equal(p.legs.at(-1).back,false,phrase);
 }
 assert.equal(T.read('一分钱也不花，沿河散步').minutes,null);
 assert.ok(T.read('一分钱也不花，沿河散步').avoid.includes('spend'));
 assert.equal(T.read('十分安静，沿河走走').minutes,null);
 assert.ok(T.read('特别安静，沿河走半小时回来').want.includes('quiet'));
 assert.ok(!T.read('特别安静，沿河走半小时回来').avoid.includes('quiet'));
 assert.ok(T.read('特别饿，找点吃的').want.includes('food'));
 assert.ok(!T.read('特别饿，找点吃的').avoid.includes('food'));
 const cameBack=T.read('刚从平江路回来，想喝杯咖啡');
 assert.equal(cameBack.roundTrip,false);
 assert.ok(cameBack.exclude.includes('平江路'));
 assert.ok(cameBack.want.includes('coffee'));
});

test('walk-only wishes and no-spend constraints with opposite expressions across modes',async()=>{
 for(const phrase of ['只想散步','就想随便散散步，半小时回来','纯粹溜达一下，半小时闭环']){
  const a=T.read(phrase);
  assert.equal(a.onlyWalk,true,phrase);
  for(let seed=0;seed<12;seed++){
   const c=await cityPlan(phrase,{seed});
   assert.ok(c.legs.every(l=>l.back||(l.to.free&&l.to.tags.includes('walk'))),phrase+' city');
   const d=await demoPlan(phrase,{seed});
   assert.ok(d.legs.every(l=>l.back||(l.to.free&&l.to.tags.includes('walk'))),phrase+' demo');
  }
 }
 const walkCoffee=await cityPlan('只想散步，顺便喝杯咖啡，45分钟回来');
 assert.ok(walkCoffee.legs.some(l=>l.to.tags.includes('coffee')));
 for(const phrase of ['不要消费，半小时闭环','沿河走走不消费，半小时回来','一分钱也不花，散步半小时回来','不进店，逛逛公园，半小时回来','免门票，半小时闭环','无消费，随便走走，半小时回来']){
  const a=T.read(phrase);
  assert.ok(a.avoid.includes('spend'),phrase);
  const p=await cityPlan(phrase);
  assert.ok(p.minutes<=30&&p.legs.at(-1).back);
  assert.ok(p.legs.every(l=>l.back||l.to.free),phrase);
 }
 await assert.rejects(cityPlan('不要消费，去园林路咖啡店旁'),/冲突/);
 const fakeProvider={search:async()=>[],walk:async()=>[]};
 await assert.rejects(T.plan({intent:T.read('不要消费，沿河走走'),origin:{name:'起点',id:'o',k:'o',point:[120.62,31.32]},provider:fakeProvider}),/无法保证免费/);
 for(const phrase of ['不用免费，想喝杯咖啡，45分钟回来','可以消费，吃点甜的，45分钟回来','不怕花钱，想吃甜的，45分钟回来']){
  const a=T.read(phrase);
  assert.ok(!a.avoid.includes('spend'),phrase);
  assert.ok(a.relax.includes('spend'),phrase);
  const p=await cityPlan(phrase);
  assert.ok(p.legs.some(l=>!l.back&&!l.to.free),phrase);
 }
});

test('uncrowded vs lively and short-walk vs more-walk opposite expressions',async()=>{
 for(const phrase of ['人少一点，沿河半小时回来','少点人，半小时闭环','避开人群，沿河走半小时回来','躲开人流，半小时闭环','怕人多，别太挤，半小时回来']){
  const p=await cityPlan(phrase);
  assert.ok(p.minutes<=30&&p.legs.at(-1).back);
  assert.ok(!p.legs.some(l=>!l.back&&l.to.tags.includes('busy')),phrase);
 }
 for(const phrase of ['不要人少，热闹点，半小时回来','不怕人多，去热闹的地方，半小时回来','不怕挤，逛热闹的街，半小时回来','别太冷清，想凑热闹，半小时回来']){
  const a=T.read(phrase);
  assert.ok(!a.avoid.includes('busy'),phrase);
  assert.ok(a.want.includes('busy'),phrase);
  const p=await cityPlan(phrase);
  assert.ok(p.legs.some(l=>!l.back&&l.to.tags.includes('busy')),phrase);
 }
 const dontMind=await cityPlan('不介意人多，去平江路，半小时回来');
 assert.equal(dontMind.legs[0].to.id,'boat');

 const quietShort=await cityPlan('少走点，安静些，半小时回来');
 assert.deepEqual(quietShort.legs.map(l=>l.to.id),['library','museum']);
 const nearFree=await cityPlan('不想走太远，不要消费，半小时闭环');
 assert.equal(nearFree.intent.shortWalk,true);
 assert.ok(!nearFree.intent.want.includes('rest'));
 assert.deepEqual(nearFree.legs.map(l=>l.to.id),['bridge','museum']);

 for(const [phrase,expectedIds] of [
  ['不想多走，半小时回来',['bridge','museum']],
  ['不用多走，就想吃点甜的',['ice']],
  ['不要走远点',['bridge']],
  ['别多走，半小时闭环',['bridge','museum']],
  ['不想多逛，找家咖啡馆',['coffee']]
 ]){
  const a=T.read(phrase);
  assert.equal(a.moreWalk,false,phrase);
  assert.equal(a.shortWalk,true,phrase);
  const p=await cityPlan(phrase);
  assert.deepEqual(p.legs.map(l=>l.to.id),expectedIds,phrase);
 }

 const keepMore=T.read('不用少走，多走点');
 assert.equal(keepMore.shortWalk,false);
 assert.equal(keepMore.moreWalk,true);
 assert.equal(keepMore.noShortWalk,true);
 assert.ok((await cityPlan('不用少走，多走点')).legs.filter(l=>!l.back).length>=2);

 for(const phrase of ['不用少走，想多逛逛，45分钟回来','不用少走，多走点，45分钟回来','不要少走，多逛几个地方，45分钟回来','不用就近，走远一点，45分钟回来','不怕绕路，不累，多走走，45分钟回来']){
  const a=T.read(phrase);
  assert.equal(a.shortWalk,false,phrase);
  assert.equal(a.moreWalk,true,phrase);
  assert.ok(!a.want.includes('rest'),phrase);
  const p=await cityPlan(phrase);
  assert.ok(p.minutes<=45&&p.legs.at(-1).back);
  assert.ok(p.legs.filter(l=>!l.back).length>=2,phrase+' should pick multiple stops');
 }
});

test('compound conditions, ordered stops, prefix-safe matching, and multi-candidate variable slots',async()=>{
 const ordered=await cityPlan('先去平江路，再去狮子林，最后去拙政园，60分钟回来');
 assert.deepEqual(ordered.legs.map(l=>l.to.name),['平江路','狮子林','拙政园','苏州博物馆']);
 assert.equal(ordered.legs.at(-1).back,true);

 const prefixSafe=await cityPlan('去平江路茶饮店旁，再去悬桥巷，60分钟');
 assert.deepEqual(prefixSafe.legs.map(l=>l.to.name),['平江路茶饮店旁','悬桥巷']);

 const reversed=await cityPlan('去平江路之前先去狮子林，60分钟回来');
 assert.deepEqual(reversed.legs.map(l=>l.to.name),['狮子林','平江路','苏州博物馆']);

 const retOrigin=await cityPlan('先去平江路，再回苏州博物馆，30分钟');
 assert.deepEqual(retOrigin.legs.map(l=>l.to.name),['平江路','苏州博物馆']);
 assert.equal(retOrigin.legs[1].back,true);
 assert.equal(retOrigin.legs[1].stay,0);

 // Starting from 悬桥巷, 大新桥巷糖粥铺旁 fits 30 min after 平江路 while 东北街甜品店旁 does not.
 const alley=town.points.find(p=>p.id==='alley');
 const tightSlot=await T.plan({intent:T.read('先去平江路，再去吃点甜的，30分钟回来'),origin:alley});
 assert.deepEqual(tightSlot.legs.map(l=>l.to.id),['boat','sugar','alley']);
 assert.ok(tightSlot.minutes<=30);

 const compound=await cityPlan('想喝咖啡，但不吃甜的，也别去人多的地方，45分钟回来');
 assert.ok(compound.legs.some(l=>l.to.tags.includes('coffee')));
 assert.ok(!compound.legs.some(l=>!l.back&&(l.to.tags.includes('dessert')||l.to.tags.includes('busy'))));
 assert.ok(compound.minutes<=45&&compound.legs.at(-1).back);

 const stopPlusRest=await cityPlan('先去平江路，再找个地方歇脚，60分钟回来');
 assert.equal(stopPlusRest.legs[0].to.id,'boat');
 assert.ok(stopPlusRest.legs[1].to.tags.includes('rest'));
 assert.equal(stopPlusRest.legs[2].back,true);

 const sweetThenCoffee=await cityPlan('先吃甜品再喝咖啡，45分钟回来');
 const dIdx=sweetThenCoffee.legs.findIndex(l=>!l.back&&l.to.tags.includes('dessert'));
 const cIdx=sweetThenCoffee.legs.findIndex(l=>!l.back&&l.to.tags.includes('coffee'));
 assert.ok(dIdx>=0&&cIdx>=0&&dIdx<=cIdx);

 const noCakeSweet=await cityPlan('想吃甜品，不要蛋糕，45分钟回来');
 assert.ok(noCakeSweet.legs.some(l=>l.to.id==='sugar'));
 assert.ok(!noCakeSweet.legs.some(l=>l.to.hat==='cake'));
});

test('visited places in speech and mid-trip avoidIds, time shortages, and estimate vs live boundaries',async()=>{
 const visited1=await cityPlan('平江路去过了，沿河散步半小时回来');
 assert.ok(visited1.legs.some(l=>!l.back&&l.to.tags.includes('water')));
 assert.ok(!visited1.legs.some(l=>l.to.name==='平江路'));

 const visited2=await cityPlan('刚去过拙政园，逛逛别的园林，半小时回来');
 assert.ok(visited2.legs.some(l=>l.to.id==='lion'));
 assert.ok(!visited2.legs.some(l=>l.to.id==='gate'));

 await assert.rejects(cityPlan('拙政园和狮子林都去过了，逛逛公园'),/没找到/);

 const skipPair=await cityPlan('不去平江路和跨塘桥，想看水，45分钟回来');
 assert.ok(skipPair.legs.some(l=>l.to.id==='alley'));
 assert.ok(!skipPair.legs.some(l=>['boat','bridge'].includes(l.to.id)));

 const notVisited=await cityPlan('没去过平江路，想去看看，半小时回来');
 assert.equal(notVisited.legs[0].to.id,'boat');

 const midAvoid=await cityPlan('逛逛园林，半小时回来',{start:town.points.find(p=>p.id==='gate'),avoidIds:['gate']});
 assert.ok(midAvoid.legs.some(l=>l.to.id==='lion'));
 assert.ok(!midAvoid.legs.some(l=>!l.back&&l.to.id==='gate'));

 // Tight budgets produce honest estimate wording and guaranteed-working extension minimum.
 for(const phrase of ['去悬桥巷，5分钟回来','去平江路再去悬桥巷，10分钟回来']){
  let offer;
  await assert.rejects(cityPlan(phrase),err=>{
   offer=err.minimum;
   assert.equal(err.code,'time');
   assert.match(err.message,/建议预留/);
   return true;
  });
  const extended=await cityPlan(phrase,{intent:{...T.read(phrase),minutes:offer}});
  assert.equal(extended.minutes,offer);
 }

 // Boundary checks: out-of-range duration, >5 stops, already at origin return, navigation link transitions.
 await assert.rejects(T.plan({intent:{...T.read('沿河走'),minutes:500},origin:town.home}),/1 到 480/);
 await assert.rejects(T.plan({intent:T.read(''),origin:town.home,via:town.points.slice(1,7)}),/五站/);
 await assert.rejects(cityPlan('现在回起点'),/起点/);

 const trip=await cityPlan('先去平江路，再去狮子林，60分钟回来');
 const navs=trip.legs.map(l=>new URL(town.compose(l,false)));
 assert.equal(navs.length,3);
 for(let i=0;i<navs.length;i++){
  const u=navs[i],l=trip.legs[i];
  assert.equal(u.host,'uri.amap.com');
  assert.equal(u.searchParams.get('mode'),'walk');
  assert.equal(u.searchParams.get('coordinate'),'gaode');
  assert.ok(u.searchParams.get('from').endsWith(','+l.from.name));
  assert.ok(u.searchParams.get('to').endsWith(','+l.to.name));
 }
 // Estimate vs verified AMap boundary per leg.
 assert.equal(T.stat(trip.legs).meters,null);
 T.applyWalking(trip.legs[0],{line:[trip.legs[0].from.point,trip.legs[0].to.point],meters:710,seconds:600},trip.intent);
 assert.equal(trip.legs[0].allowance,false);
 assert.equal(trip.legs[1].allowance,true);
 assert.equal(T.stat(trip.legs).meters,null);
});

test('citySession minimal validated schema, privacy boundaries, expiry, and corruption rejection',async()=>{
 const now=1760000000000;
 const planned=await cityPlan('先去平江路，再去狮子林，60分钟回来');
 // Even if AMap walking data is attached in memory, session serialization must never persist it.
 T.applyWalking(planned.legs[0],{line:[planned.legs[0].from.point,planned.legs[0].to.point],meters:642,seconds:510},planned.intent);
 const trip={origin:town.home,budget:60,intent:{...planned.intent,exclude:['跨塘桥']},seed:7,past:[planned.legs[0]],queue:planned.legs.slice(1),skipped:['gate'],extra:0};

 for(const step of ['chase','hide','found']){
  const raw=T.citySession.encode(trip,step,now);
  assert.ok(raw&&raw.length<300);
  // Strict privacy & minimal-data assertions: zero coords, zero AMap route data, zero raw text.
  assert.doesNotMatch(raw,/120\.6|31\.3|642|510|line|meters|point|coord|amap|http|平江路|狮子林|跨塘桥|苏州/);
  const decoded=T.citySession.decode(raw,now+60000);
  assert.ok(decoded);
  assert.equal(decoded.step,step);
  assert.equal(decoded.trip.origin.id,'museum');
  assert.deepEqual(decoded.trip.past.map(l=>l.to.id),['boat']);
  assert.deepEqual(decoded.trip.queue.map(l=>l.to.id),['lion','museum']);
  assert.equal(decoded.trip.queue.at(-1).back,true);
  assert.deepEqual(decoded.trip.skipped,['gate']);
  assert.deepEqual(decoded.trip.intent.exclude,['跨塘桥']);
  // Restored legs must be local allowance only (no fabricated or persisted third-party metrics).
  for(const l of decoded.trip.past.concat(decoded.trip.queue)){
   assert.equal(l.allowance,true);
   assert.equal(l.line,undefined);
   assert.equal(l.meters,undefined);
  }
  assert.equal(T.stat(decoded.trip.past.concat(decoded.trip.queue)).meters,null);
 }

 // Return-only leg restores cleanly on chase, rejects hide.
 const retTrip={...trip,queue:[planned.legs[2]]};
 const retRaw=T.citySession.encode(retTrip,'chase',now);
 assert.ok(retRaw);
 assert.equal(T.citySession.decode(retRaw,now).trip.queue[0].back,true);
 assert.equal(T.citySession.encode(retTrip,'hide',now),null);

 // Non-city (demo) trips and finished steps must never serialize.
 const demo=await demoPlan('沿河散步半小时回来');
 assert.equal(T.citySession.encode({origin:T.home,budget:30,intent:demo.intent,past:[],queue:demo.legs},'chase',now),null);
 assert.equal(T.citySession.encode(trip,'end',now),null);
 assert.equal(T.citySession.encode(trip,'home',now),null);

 // Expiry, future clock skew, corruption, tampering, and invariant violations must all return null.
 const validRaw=T.citySession.encode(trip,'chase',now);
 const validObj=JSON.parse(validRaw);
 assert.equal(T.citySession.decode(validRaw,now+T.citySession.TTL+1),null);
 assert.equal(T.citySession.decode(validRaw,now-120000),null);
 const badPayloads=[
  '',
  '{broken',
  '[]',
  'null',
  'x'.repeat(1200),
  JSON.stringify({...validObj,v:2}),
  JSON.stringify({...validObj,rawText:'用户原话'}),
  JSON.stringify({...validObj,point:[120.62,31.32]}),
  JSON.stringify({...validObj,s:'end'}),
  JSON.stringify({...validObj,o:'unknown'}),
  JSON.stringify({...validObj,q:['museum']}),
  JSON.stringify({...validObj,q:['lion','lion']}),
  JSON.stringify({...validObj,p:['boat','boat']}),
  JSON.stringify({...validObj,q:[],r:0,s:'chase'}),
  JSON.stringify({...validObj,q:[],r:1,s:'hide'}),
  JSON.stringify({...validObj,p:[],s:'found'}),
  JSON.stringify({...validObj,b:0}),
  JSON.stringify({...validObj,b:481}),
  JSON.stringify({...validObj,w:['water'],a:['water']}),
  JSON.stringify({...validObj,w:['__proto__']}),
  JSON.stringify({...validObj,ex:['not-a-stop']})
 ];
 for(const bad of badPayloads)assert.equal(T.citySession.decode(bad,now),null,bad.slice(0,80));
});
