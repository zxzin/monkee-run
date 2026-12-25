const {lab}=require('./fixture.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const search={keyword:'公园',center:[120.619,31.31],radius:1300};
const opts=(body,headers={})=>({method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
test('server defaults to an isolated demo and serves only the compiled page',async t=>{
 const x=await lab({live:false,webKey:undefined});t.after(x.close);
 assert.equal((await (await fetch(x.url+'/api/status')).json()).ready,false);
 assert.equal((await fetch(x.url+'/api/search',opts(search))).status,503);
 for(const uri of ['/server.cjs','/cloud/amap.cjs','/.env','/qa/smoke.cjs','/api/other'])assert.equal((await fetch(x.url+uri)).status,404);
 assert.equal(x.calls.length,0);
});
test('allowlist, origin, quotas, coordinates, map transport and no secrets in response',async t=>{
 const x=await lab({daily:3});t.after(x.close);
 assert.ok(!(await (await fetch(x.url)).text()).includes('fake-testing-only'));
 for(const bad of [{...search,url:'no'}, {...search,center:[0,0]}, {...search,radius:50001},{...search,keyword:''}]){
  assert.equal((await fetch(x.url+'/api/search',opts(bad))).status,400);
 }
 assert.equal((await fetch(x.url+'/api/search',opts(search,{Origin:'https://example.com'}))).status,403);
 assert.equal(x.calls.length,0);
 const places=await (await fetch(x.url+'/api/search',opts(search))).json();
 assert.equal(places[0].name,'公园（测试）');assert.equal(places[0].source,'web');
 const walk=await (await fetch(x.url+'/api/walk',opts({from:search.center,to:places[0].point}))).json();
 assert.equal(walk[0].meters,655);assert.equal(walk[0].seconds,480);
 const map=await fetch(x.url+'/api/map',opts({line:walk[0].line}));assert.equal(map.headers.get('content-type'),'image/png');
 assert.equal((await fetch(x.url+'/api/search',opts(search))).status,429);
 assert.equal(x.calls.length,3);
 assert.ok(x.calls.every(x=>x.redirect==='error'));
});
const jsDev={browserKey:'custommaptestbrowseridonly',securityCode:'simulatedlocaljssecretvalue',webKey:undefined,live:false};
const service=(x,path,query='')=>x.url+'/_AMapService/'+path+'?key='+jsDev.browserKey+query;
const leg='&origin=120.619,31.31&destination=120.623,31.324';
test('local JS map serves Walking, styles, and init without Web Services or publishing the security code',async t=>{
 const requests=[];
 const x=await lab({...jsDev,daily:3,fetchImpl:async(url,init)=>{
  requests.push([url.origin,url.pathname,url.searchParams.get('jscode')===jsDev.securityCode,init.headers,init.redirect]);
  if(url.pathname.endsWith('/styles'))return new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'application/octet-stream'}});
  if(url.searchParams.has('callback'))return new Response('/**/AMap.cb({"status":"1"});');
  return Response.json({status:'1'});
 }});t.after(x.close);
 const html=await (await fetch(x.url)).text();
 assert.ok(html.includes('content="'+jsDev.browserKey+'" data-style="normal" data-walking="sdk"'));
 assert.ok(!html.includes(jsDev.securityCode));
 assert.deepEqual(await (await fetch(x.url+'/api/status')).json(),{ready:false,maps:false,jsMap:true,search:null});
 assert.equal((await fetch(x.url+'/api/search',opts(search))).status,503);
 const headers={Origin:x.url,Referer:x.url+'/',Cookie:'omit-me=yes',Authorization:'omit-me'};
 assert.deepEqual(await (await fetch(service(x,'v3/log/init'),{headers})).json(),{status:'1'});
 const walking=await fetch(service(x,'v5/direction/walking',leg+'&callback=AMap.cb'),{headers});
 assert.match(walking.headers.get('content-type'),/^application\/javascript/);
 assert.equal(await walking.text(),'AMap.cb({"status":"1"});');
 const style=await fetch(service(x,'v4/map/styles'),{headers});
 assert.deepEqual(Array.from(new Uint8Array(await style.arrayBuffer())),[1,2,3]);
 assert.equal((await fetch(service(x,'v3/direction/walking',leg),{headers})).status,429);
 const details=[true,{Referer:x.url+'/'},'error'];
 assert.deepEqual(requests,[
  ['https://restapi.amap.com','/v3/log/init',...details],
  ['https://restapi.amap.com','/v5/direction/walking',...details],
  ['https://webapi.amap.com','/v4/map/styles',...details]
 ]);
});
test('JS proxy rejects cross-site, forwarded, malformed and out-of-area requests before dispatch',async t=>{
 const x=await lab({...jsDev,daily:1});t.after(x.close);
 const url=service(x,'v3/direction/walking',leg);
 const headers={Origin:x.url};
 for(const [address,params,status] of [
  [url,{},403],[url,{Origin:'https://elsewhere.invalid'},403],
  [url,{...headers,Referer:x.url+'.invalid/'},403],
  [url,{...headers,'X-Forwarded-For':'127.0.0.1'},403],
  [service(x,'v3/place/around'),headers,404],
  [url.replace(jsDev.browserKey,'wrong'),headers,403],
  [url+'&key='+jsDev.browserKey,headers,400],
  [url+'&jscode=client',headers,400],
  [url+'&callback=cb%28%29',headers,400],
  [url+'&host=elsewhere.invalid',headers,400],
  [url.replace('120.619','119.619'),headers,400],
  [url.replace('120.619','invalid'),headers,400]
 ])assert.equal((await fetch(address,{headers:params})).status,status);
 assert.equal((await fetch(url,{headers,method:'POST'})).status,400);
 assert.equal(x.calls.length,0);
 assert.equal((await fetch(url,{headers:{Referer:x.url+'/'}})).status,200);
 assert.equal(x.calls.length,1);
});
test('JS proxy redacts errors, rejects reflected secrets and unexpected response wrappers',async t=>{
 const cases=[
  ()=>Response.json({reflected:jsDev.securityCode}),
  ()=>new Response('other({"status":1});'),
  ()=>new Response('cb({"status":1});alert(1);'),
  ()=>new Response('cb({});',{headers:{'content-length':'4000000'}}),
  ()=>{throw Error(jsDev.securityCode)}
 ];
 const x=await lab({...jsDev,fetchImpl:async()=>cases.shift()()});t.after(x.close);
 const headers={Origin:x.url};
 for(let n=0;n<5;n++){
  const r=await fetch(service(x,'web/init',n?'&callback=cb':''),{headers});
  assert.equal(r.status,502);assert.deepEqual(await r.json(),{error:'unavailable'});
 }
 assert.equal(cases.length,0);
});
test('JS proxy and Web Services share one budget',async t=>{
 const x=await lab({...jsDev,live:true,webKey:'simulatedwebservices',daily:1});t.after(x.close);
 const walk=await fetch(service(x,'v3/direction/walking',leg),{headers:{Origin:x.url}});
 assert.equal(walk.status,200);
 assert.equal((await fetch(x.url+'/api/search',opts(search))).status,429);
 assert.equal(x.calls.length,1);
});
test('local JS mode checks the listener Host and prevents an accidental security code as style ID',async t=>{
 const id='ab'.repeat(16);
 const x=await lab({...jsDev,securityCode:id,mapStyle:id});t.after(x.close);
 const html=await(await fetch(x.url)).text();
 assert.ok(!html.includes(id));
 assert.ok(html.includes('data-style="normal"'));
 const code=await new Promise((resolve,reject)=>{
  require('node:http').get(x.url,{headers:{Host:'elsewhere.invalid'}},r=>{
   r.resume();resolve(r.statusCode);
  }).on('error',reject);
 });
 assert.equal(code,403);assert.equal(x.calls.length,0);
});

test('accept the SDK 2.0 walking pair of s flags only on its v3 route',async t=>{
 const seen=[];
 const x=await lab({...jsDev,fetchImpl:async url=>{seen.push(url.searchParams.getAll('s'));return Response.json({ok:1})}});
 t.after(x.close);
 const headers={Referer:x.url+'/'};
 const call=(path,args)=>fetch(service(x,path,leg+args),{headers}).then(r=>r.status);
 assert.equal(await call('v3/direction/walking','&s=rsv3&s=rsv3'),200);
 assert.equal(await call('v3/direction/walking','&s=1&s=2&s=3'),400);
 assert.equal(await call('v5/direction/walking','&s=1&s=2'),400);
 assert.equal(await call('v3/direction/walking','&key=other'),400);
 assert.deepEqual(seen,[['rsv3','rsv3']]);
});
