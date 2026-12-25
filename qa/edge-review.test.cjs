'use strict';
// Acceptance cases for the release candidate. Run with node --test qa/edge-review.test.cjs.
// Public planner APIs only. All route geometry and POIs below are synthetic.
const assert = require('node:assert/strict');
const path = require('node:path');
const base = path.resolve(__dirname, '..');
if (!base || !path.isAbsolute(base)) throw new Error('需要 product 的绝对路径');
globalThis.fetch = () => { throw new Error('本测试禁止外部请求'); };
const T = require(path.join(base,'app/engine.js'));
const {suggest} = require(path.join(base,'app/judge-intent.js'));
const origin = {id:'judge-museum',k:'live-judge-museum',name:'苏州博物馆',point:[120.62792,31.32259]};
const shops = [1,2,3,4].map(i=>({id:'c'+i,name:'冷萃'+i+'号',category:'餐饮服务;咖啡厅',point:[120.62792+.001*i,31.3226],source:'mcp'}));
const riversideShop = {...shops[0],name:'河畔咖啡'};
const promenade = {...shops[2],id:'bank',name:'护城河滨河步道',category:'风景名胜;公园'};
const coffee = '想来杯冷萃，就一站，45分钟回来';
const water = '不想进店，沿河走走，半小时回来';
const {test:check}=require('node:test');
function makeFixture(points=shops, failAt=0, reason='limit') {
  const walks=[],searches=[];
  const problem = reason==='AbortError' ? new DOMException('已终止','AbortError') :
    new T.Issue(reason,reason,{status:reason==='limit'?429:reason==='auth'?401:403});
  const provider = {
    async search({keyword}){
      searches.push(keyword);
      return structuredClone(points);
    },
    async walk({from,to}){
      const i=walks.length+1;
      const line=[from,[(from[0]+to[0])/2,(from[1]+to[1])/2+.00003*i],to];
      const route={line,meters:170+i,seconds:100+5*i,types:[0]};
      walks.push(structuredClone(route));
      if(i===failAt)throw problem;
      return [route];
    }
  };
  return {walks,searches,problem,plan:async(text=coffee)=>T.plan({
    intent:await T.interpret(text,{suggest}),origin,provider,seed:11
  })};
}
function validateRoundTrip(plan, id, budget){
  assert.deepEqual(plan.legs.map(l=>l.to.id),[id,origin.id]);
  assert.deepEqual(plan.legs.map(l=>l.from.id),[origin.id,id]);
  assert.equal(plan.legs[1].back,true);
  assert.ok(plan.minutes>0 && plan.minutes<=budget);
  assert.equal(plan.meters,plan.legs.reduce((n,l)=>n+l.meters,0));
  assert.ok(plan.legs.every(l=>!l.allowance&&l.line.length>=3&&l.seconds>0));
}
for(const index of [3,4]){
  check('429 第'+index+'段保留首个完整合规往返，停止继续比较',async()=>{
    const f=makeFixture(shops,index);
    const plan=await f.plan();
    validateRoundTrip(plan,shops[0].id,45);
    assert.equal(f.walks.length,index);
    assert.deepEqual(plan.legs.map(l=>l.line),f.walks.slice(0,2).map(w=>w.line));
    assert.deepEqual(plan.legs.map(l=>l.meters),[171,172]);
  });
}
for(const index of [1,2]){
  check('429 缺少首个'+(index===1?'去程':'返程')+'时明确拒绝',async()=>{
    const f=makeFixture(shops,index);
    await assert.rejects(f.plan(),e=>e.code==='limit');
    assert.equal(f.walks.length,index);
  });
}
for(const reason of ['auth','expired','AbortError']){
  check('已有完整往返时仍透传 '+reason,async()=>{
    const f=makeFixture(shops,3,reason);
    await assert.rejects(f.plan(),e=>reason==='AbortError'?e.name==='AbortError':e.code===reason);
    assert.equal(f.walks.length,3);
  });
}
check('不想进店，有步道时只选步道',async()=>{
  const f=makeFixture([riversideShop,promenade]);
  const plan=await f.plan(water);
  validateRoundTrip(plan,promenade.id,30);
  assert.equal(f.walks.some(l=>l.line[0][0]===riversideShop.point[0]||l.line.at(-1)[0]===riversideShop.point[0]),false,'排除商户后再计算路程');
});
check('不想进店，只有河畔咖啡时不应推荐也不计算商户步行',async()=>{
  const f=makeFixture([riversideShop]);
  await assert.rejects(f.plan(water),e=>e instanceof T.Issue && Boolean(e.message));
  assert.equal(f.walks.length,0);
});

check('撤回旧地标时，保留已指定的其他站点和返程',async()=>{
  const a=await T.interpret('先去平江路，再去拙政园，算了，改去狮子林，45分钟回来',{suggest});
  assert.deepEqual(a.stops,['平江路','狮子林']);
  assert.equal(a.roundTrip,true);
  assert.equal(a.minutes,45);
  const b=await T.interpret('本想去拙政园，改去狮子林',{suggest});
  assert.deepEqual(b.stops,['狮子林']);
  const c=await T.interpret('先去平江路，再去拙政园，然后去狮子林',{suggest});
  assert.deepEqual(c.stops,['平江路','拙政园','狮子林']);
});
