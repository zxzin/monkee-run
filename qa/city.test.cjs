'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../app/engine.js'),town=require('../app/suzhou.js'),{lab}=require('./fixture.cjs');
const plan=(text,opts={})=>T.plan({intent:T.read(text),origin:town.home,...opts});
test('public meeting points stay distinct from offline venues and estimates stay off the map',async()=>{
 const p=await plan('去平江路，再去狮子林，60分钟回来');
 assert.equal(p.meters,null);assert.equal(p.legs.length,3);
 for(const l of p.legs){
  assert.equal(l.line,undefined);assert.equal(l.meters,undefined);
  assert.ok(l.from.district&&l.to.district);assert.ok(l.minutes>0);
  const href=new URL(town.compose(l)),q=href.searchParams;
  assert.equal(href.origin+href.pathname,'https://www.amap.com/ssr/embed/dir');
  assert.ok(Number(q.get('zoom'))>=15);assert.equal(q.get('platform'),'pc');assert.equal(q.get('type'),'walk');
  assert.equal(q.get('to'),l.to.point.join(',')+','+(l.back?town.home.name:'Monkee 的藏点'));
  assert.equal(new URL(town.compose(l,false)).searchParams.get('mode'),'walk');
 }
 assert.deepEqual(p.legs.map(l=>l.to.name),['平江路','狮子林','苏州博物馆']);
});
test('ordered wishes, rerouting, and public origin with return',async()=>{
 const p=await plan('想吃点甜的，再喝杯咖啡');
 assert.equal(p.legs[0].to.hat,'cake');assert.ok(p.legs[1].to.tags.includes('coffee'));
 const r=await plan('现在回起点',{start:p.legs[0].to});assert.equal(r.legs.length,1);
 assert.equal(r.legs[0].to,town.home);assert.equal(r.legs[0].back,true);
 const v=await plan('想吃点甜的，再去平江路吹吹风，一小时回来');
 assert.equal(v.legs.length,3);assert.equal(v.legs[1].to.name,'平江路');
});
test('unsupported locations, unverifiable attributes, and missing vendors stay explicit',async()=>{
 await assert.rejects(plan('想吃蛋糕和烤鸭'),e=>e.code==='specialty');
 await assert.rejects(plan('金鸡湖走走'),/只收录/);
 await assert.rejects(plan('沿河散步，不走台阶'),/台阶/);
 await assert.rejects(plan('只去狮子林，1分钟'),e=>e.code==='time');
 await assert.rejects(plan('',{via:[T.catalog[0]]}),/只收录/);
});
test('JS maps require a distinct public ID, budget and exactly one proxy, independent of Web Services',async t=>{
 const id='custommaptestbrowseridonly';
 for(const [config,allow] of [
  [{browserKey:id},false],
  [{browserKey:id,proxyReady:true,live:false,webKey:undefined},true],
  [{browserKey:id,proxyReady:true,webKey:id},false],
  [{browserKey:id,proxyReady:true,mcpKey:id},false],
  [{browserKey:id,proxyReady:true,daily:0},false],
  [{browserKey:id,proxyReady:true,securityCode:'fixturedevelopmentonly'},false],
  [{browserKey:id,securityCode:id},false],
  [{browserKey:id,securityCode:'fixturedevelopmentonly',daily:0},false],
  [{browserKey:id,proxyReady:true},true]
 ]){
  const labServer=await lab(config);t.after(labServer.close);
  const html=await(await fetch(labServer.url)).text();
  assert.equal(html.includes('content="'+id+'"'),allow);assert.equal(html.includes('fake-testing-only'),false);
  assert.equal(html.includes('https://*.amap.com'),allow);
  if(allow)assert.ok(html.includes('data-walking="'+(config.live===false?'sdk':'web')+'"'));
  assert.equal((await fetch(labServer.url+'/_AMapService/v3/log/init?key='+id,{headers:{Origin:labServer.url}})).status,404);
  assert.equal(labServer.calls.length,0);
 }
});
test('mask reserved characters when creating the external walking link',()=>{
 const pos={point:[120.623,31.323],name:'foo ,|?&src=other+bar'};
 const u=new URL(town.compose({from:pos,to:pos},false));
 assert.equal(u.searchParams.get('src'),'monkee.run');
 assert.equal(u.searchParams.get('to').split(',').length,3);
 assert.ok(u.searchParams.get('to').endsWith('other+bar'));
});


test('the opening riverside sample avoids busy suggestions for every shuffle',async()=>{
 const intent=T.read('想沿河走半小时，清静点，走完回来');
 for(let seed=0;seed<997;seed++){
  const p=await T.plan({intent,origin:town.home,seed});
  assert.ok(p.minutes<=30&&p.legs.at(-1).back);
  assert.ok(p.legs.some(l=>l.to.tags.includes('water')));
  assert.ok(!p.legs.some(l=>!l.back&&l.to.tags.includes('busy')));
 }
 for(const phrase of ['清静','清净','安静','人少']){
  const p=await plan('沿河，'+phrase+'点，半小时回来');
  assert.ok(!p.legs.some(l=>!l.back&&l.to.tags.includes('busy')));
 }
 const manual=await plan('清静些，还是想去平江路，半小时回来');
 assert.equal(manual.legs[0].to.id,'boat');
 assert.ok(!T.read('不想太安静，去热闹点的地方').want.includes('quiet'));
});
test('short walks prefer direct returns without dropping requested stops',async()=>{
 const intent=T.read('少走点，找个甜品店，半小时回来');
 for(let seed=0;seed<997;seed++){
  const p=await T.plan({intent,origin:town.home,seed});
  assert.deepEqual(p.legs.map(l=>l.to.id),['ice','museum']);
  assert.ok(p.minutes<=30&&p.legs.at(-1).back);
 }
 const multi=await plan('少走点，喝咖啡再吃甜的，45分钟回来');
 assert.deepEqual(multi.legs.map(l=>l.to.id),['coffee','ice','museum']);
 assert.equal(T.read('不用少走，想多逛逛').shortWalk,false);
});
test('an SDK walking time replaces one estimate, retaining the pause, slow pace and planned return',async()=>{
 const p=await plan('慢慢走，去平江路，一小时回来');
 const [leg,home]=p.legs,before=leg.minutes,pause=leg.stay;
 const route={line:[leg.from.point,leg.to.point],meters:235,seconds:219};
 T.applyWalking(leg,route,p.intent);
 assert.equal(leg.minutes,5);
 assert.equal(leg.stay,pause);
 assert.equal(T.stat(p.legs).minutes,p.minutes-before+5);
 assert.equal(T.stat(p.legs).meters,null);
 T.applyWalking(home,{...route,seconds:90},p.intent);
 assert.deepEqual(T.stat(p.legs),{minutes:5+pause+2,meters:470});
});
