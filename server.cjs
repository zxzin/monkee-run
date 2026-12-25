'use strict';
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createAmap}=require('./cloud/amap.cjs');
const {createIntentClient,validateModelUrl,validateModelName,isLoopbackModelUrl}=require('./cloud/intent.cjs');
const isPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=120.29&&p[0]<=120.99&&p[1]>=31.03&&p[1]<=31.58;
const matches=(data,keys)=>data&&typeof data==='object'&&Object.keys(data).length===keys.length&&keys.every(k=>Object.hasOwn(data,k));
function validate(task,data,maps){
 if(task==='search'&&matches(data,['keyword','center','radius'])){
  return typeof data.keyword==='string'&&data.keyword.trim().length>0&&data.keyword.length<=42&&
    /^[\p{L}\p{N}· -（）()&'’]+$/u.test(data.keyword)&&isPoint(data.center)&&Number.isInteger(data.radius)&&data.radius>=100&&data.radius<=30000;
 }
 if(task==='walk'&&matches(data,['from','to']))return isPoint(data.from)&&isPoint(data.to)&&data.from.some((v,i)=>v!==data.to[i]);
 if(task==='map'&&maps&&matches(data,['line']))return Array.isArray(data.line)&&data.line.length>=2&&data.line.length<=120&&data.line.every(isPoint);
 return false;
}
const reject=code=>Object.assign(new Error('Gateway rejected request'),{statusCode:code});
async function readBody(req,maxBytes=8192){
 let len=0,raw=[];
 for await(const b of req){len+=b.length;if(len>maxBytes)throw reject(413);raw.push(b)}
 try{return JSON.parse(Buffer.concat(raw).toString())}catch{throw reject(400)}
}
function checkSameOrigin(req){
 const site=req.headers['sec-fetch-site'];
 if(site&&site!=='same-origin')throw reject(403);
 if(req.headers.origin){
  let originHost;
  try{originHost=new URL(req.headers.origin).host}catch{throw reject(403)}
  if(originHost!==req.headers.host)throw reject(403);
 }
 if(req.headers.referer){
  let refHost;
  try{refHost=new URL(req.headers.referer).host}catch{throw reject(403)}
  if(refHost!==req.headers.host)throw reject(403);
 }
}
async function mapView(line,key,safeFetch,signal){
 const url=new URL('https://restapi.amap.com/v3/staticmap');
 const format=p=>p.map(v=>v.toFixed(6)).join(',');
 const lng=line.map(p=>p[0]),lat=line.map(p=>p[1]);
 const mid=a=>(Math.max(...a)+Math.min(...a))/2;
 const span=a=>Math.max(...a)-Math.min(...a);
 const meters=Math.max(span(lng)*95000,span(lat)*111200,1);
 const zoom=Math.max(1,Math.min(17,Math.floor(Math.log2(134000*451/meters))));
 const values={key,location:format([mid(lng),mid(lat)]),zoom,size:'580*580',markers:'mid,0x23232b,A:'+format(line[0])+'|mid,0x7652ce,B:'+format(line.at(-1)),paths:'6,0x7952ce,1,,:'+line.map(format).join(';')};
 for(const [k,v] of Object.entries(values))url.searchParams.set(k,v);
 const r=await safeFetch(url,{signal,redirect:'error'});
 const type=r.headers.get('content-type')?.split(';')[0];
 if(!r.ok||!['image/png','image/jpeg'].includes(type))throw reject(502);
 const body=Buffer.from(await r.arrayBuffer());
 if(!body.length||body.length>3*1024*1024)throw reject(502);
 return {type,body};
}
// Development-only serviceHost. Forward only the map startup, style and walking calls used by this page.
const jsPaths=new Map([
 ['/v3/log/init','restapi.amap.com'],['/web/init','restapi.amap.com'],
 ['/v4/map/styles','webapi.amap.com'],
 ['/v3/direction/walking','restapi.amap.com'],['/v5/direction/walking','restapi.amap.com']
]);
function localOrigin(req){
 const {remoteAddress,localPort}=req.socket;
 const host=req.headers.host;
 const suffix=localPort===80?'':':'+localPort;
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remoteAddress)||
    !['127.0.0.1','localhost','[::1]'].some(name=>host===name+suffix)||
    Object.keys(req.headers).some(k=>k==='forwarded'||k.startsWith('x-forwarded-')))throw reject(403);
 return 'http://'+host;
}
function sdkRequest(req,origin,browserKey){
 const h=req.headers,site=h['sec-fetch-site'],ref=h.referer;
 if((site&&site!=='same-origin')||(h.origin&&h.origin!==origin)||(ref&&!ref.startsWith(origin+'/'))||
    (!site&&!ref&&!h.origin))throw reject(403);
 if(req.method!=='GET'||req.url.length>8192||req.url.includes('#'))throw reject(400);
 const route=req.url.split('?')[0].slice('/_AMapService'.length);
 const host=jsPaths.get(route);
 if(!host)throw reject(404);
 const url=new URL('https://'+host+route);
 const q=url.searchParams;
 for(const [key,value] of new URL(req.url,origin).searchParams){
  // AMap.Walking 2.0 supplies its s parameter twice. Preserve the pair in wire order.
  if(route==='/v3/direction/walking'&&key==='s'&&q.getAll('s').length===1&&/^\w{1,10}$/.test(value)){
   q.append(key,value);continue;
  }
  if(!/^[a-zA-Z0-9_]{1,48}$/.test(key)||q.has(key)||/[\x00-\x1f\x7f]/.test(value)||
     /^(?:jscode|securityJsCode|url|redirect|target|host|proxy)$/i.test(key)||
     (/^(?:key|callback|origin|destination)$/i.test(key)&&key!==key.toLowerCase()))throw reject(400);
  q.set(key,value);
 }
 if(q.get('key')!==browserKey)throw reject(403);
 if(q.has('callback')&&!/^(?:[a-zA-Z_$][\w$]{0,63}\.){0,3}[a-zA-Z_$][\w$]{0,95}$/.test(q.get('callback')))throw reject(400);
 if(route.endsWith('/walking')){
  const coord=k=>{
   const value=q.get(k);
   if(!/^\d{3}(?:\.\d+)?[,]\d{2}(?:\.\d+)?$/.test(value))throw reject(400);
   return value.split(',').map(Number);
  };
  if(!validate('walk',{from:coord('origin'),to:coord('destination')}))throw reject(400);
 }
 return url;
}
async function serveSdk(url,origin,securityCode,safeFetch,signal,send){
 url.searchParams.set('jscode',securityCode);
 const r=await safeFetch(url,{signal,headers:{Referer:origin+'/'}});
 const max=3*1024*1024;
 if(!r.ok||!r.body||Number(r.headers.get('content-length'))>max)throw reject(502);
 const chunks=[];let size=0;
 for await(const b of r.body){
  size+=b.length;if(size>max)throw reject(502);
  chunks.push(b);
 }
 const body=Buffer.concat(chunks);
 if(!body.length||body.includes(securityCode))throw reject(502);
 if(url.pathname==='/v4/map/styles'&&r.headers.get('content-type')?.split(';')[0]==='application/octet-stream'){
  return send(200,body,'application/octet-stream');
 }
 // The SDK may request JSONP. Rebuild the requested wrapper from parsed data only.
 const callback=url.searchParams.get('callback');
 let value=body.toString('utf8').trim();
 if(callback){
  value=value.replace(/^\/\*\*\/\s*/,'').replace(/;$/,'').trim();
  if(!value.startsWith(callback+'(')||!value.endsWith(')'))throw reject(502);
  value=value.slice(callback.length+1,-1);
 }
 let json;
 try{json=JSON.stringify(JSON.parse(value))}catch{throw reject(502)}
 if(json.includes(securityCode))throw reject(502);
 return callback?send(200,Buffer.from(callback+'('+json+');'),'application/javascript; charset=utf-8')
                :send(200,Buffer.from(json));
}
function makeServer({
 webKey,mcpKey,browserKey,securityCode,mapStyle,proxyReady=false,live=false,staticMaps=false,daily=0,
 minGapMs=0,
 fetchImpl=globalThis.fetch,
 modelUrl,modelName,modelApiKey,modelTimeoutMs,modelFetchImpl=globalThis.fetch,
 intentRateLimit=20,intentConcurrency=2
}={}){
 const site=readFileSync(join(__dirname,'site/index.html'));
 let day=0,total=0,occupied=0,intentOccupied=0;
 const clients=new Map();
 const intentClients=new Map();
 const budget=Number.isSafeInteger(daily)&&daily>0;
 const ready=Boolean(live&&webKey&&budget);
 const maps=ready&&staticMaps;
 const checkedModelUrl=validateModelUrl(modelUrl);
 const checkedModelName=validateModelName(modelName);
 const intentReady=Boolean(checkedModelUrl&&checkedModelName);
 const intentClient=intentReady?createIntentClient({
  url:checkedModelUrl.url,
  model:checkedModelName,
  apiKey:modelApiKey,
  timeoutMs:modelTimeoutMs,
  fetchImpl:modelFetchImpl
 }):null;
 const intentClientTimeout=intentClient?Math.min(13000,intentClient.timeoutMs+400):0;
 const secrets=[webKey,mcpKey,securityCode,modelApiKey].filter(Boolean);
 const jsPublic=budget&&!secrets.includes(browserKey)&&/^[A-Za-z0-9]{20,64}$/.test(browserKey||'');
 const localJs=jsPublic&&!proxyReady&&/^[A-Za-z0-9]{20,64}$/.test(securityCode||'');
 const custom=localJs||(jsPublic&&proxyReady&&!securityCode);
 const theme=!secrets.includes(mapStyle)&&/^[a-f0-9]{32}$/.test(mapStyle||'')?mapStyle:'normal';
 // Publish only the domain-restricted browser ID. External and development proxies are mutually exclusive.
 // Only the optional SDK page uses runtime module evaluation in JS API 2.0.
 let pageHtml=site.toString();
 if(custom){
  pageHtml=pageHtml
   .replace('<title>',`<meta name="amap-browser" content="${browserKey}" data-style="${theme}" data-walking="${ready?'web':'sdk'}"><title>`)
   .replace("script-src 'unsafe-inline';","script-src 'unsafe-inline' 'unsafe-eval' 'self' https://webapi.amap.com https://jsapi.amap.com;")
   .replace("style-src 'unsafe-inline';","style-src 'unsafe-inline' https://*.amap.com;")
   .replace("connect-src 'self';","connect-src 'self' https://*.amap.com https://*.autonavi.com; worker-src blob:;")
   .replace('img-src data: blob:;', 'img-src data: blob: https://*.amap.com https://*.autonavi.com;');
 }
 if(ready){
  pageHtml=pageHtml.replace('<title>','<meta name="monkee-live" content="1"><title>');
 }
 if(intentReady){
  pageHtml=pageHtml.replace('<title>',`<meta name="monkee-intent" content="1" data-timeout="${intentClientTimeout}"><title>`);
 }
 const page=(custom||intentReady||ready)?Buffer.from(pageHtml):site;
 // Count upstream requests including protocol setup and any enrichment calls.
 const upstreamGap=Number.isFinite(minGapMs)&&minGapMs>0?Math.min(5000,Math.round(minGapMs)):0;
 let nextUpstreamAt=0;
 async function waitGap(signal){
  if(!upstreamGap)return;
  if(signal?.aborted)throw reject(499);
  const now=Date.now();
  const startAt=Math.max(now,nextUpstreamAt);
  nextUpstreamAt=startAt+upstreamGap;
  const delay=startAt-now;
  if(delay<=0)return;
  await new Promise((resolve,rejectWait)=>{
   const onAbort=()=>{clearTimeout(t);rejectWait(reject(499))};
   const t=setTimeout(()=>{signal?.removeEventListener('abort',onAbort);resolve()},delay);
   signal?.addEventListener('abort',onAbort,{once:true});
  });
 }
 async function safeFetch(url,init){
  let current=Math.floor((Date.now()+8*3600000)/86400000);
  if(current!==day){day=current;total=0}
  if(total>=daily)throw reject(429);
  if(upstreamGap){
   await waitGap(init?.signal);
   current=Math.floor((Date.now()+8*3600000)/86400000);
   if(current!==day){day=current;total=0}
   if(total>=daily)throw reject(429);
  }
  total++;
  return fetchImpl(url,{...init,redirect:'error'});
 }
 const amap=createAmap({key:webKey,mcpKey,fetchImpl:safeFetch,timeoutMs:10500});
 function quota(address){
  const now=Date.now();
  for(const [key,v] of clients)if(now-v.start>60000)clients.delete(key);
  if(clients.size>2048||occupied>=4)return false;
  const client=clients.get(address)||{start:now,n:0};clients.set(address,client);
  return ++client.n<=40;
 }
 function intentQuota(address){
  const now=Date.now();
  for(const [key,v] of intentClients)if(now-v.start>60000)intentClients.delete(key);
  if(intentClients.size>2048||intentOccupied>=intentConcurrency)return false;
  const client=intentClients.get(address)||{start:now,n:0};intentClients.set(address,client);
  return ++client.n<=intentRateLimit;
 }
 return createServer({requestTimeout:15000,headersTimeout:12000},async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Referrer-Policy',custom?'strict-origin-when-cross-origin':'no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"frame-ancestors 'none'");
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  const send=(status,obj,type='application/json; charset=utf-8')=>{
   if(res.destroyed||res.writableEnded)return;
   res.writeHead(status,{'Content-Type':type});res.end(Buffer.isBuffer(obj)?obj:JSON.stringify(obj));
  };
  let timer,c,ic;
  function beginUpstream(){
   if(!quota(req.socket.remoteAddress))throw reject(429);
   occupied++;c=new AbortController();timer=setTimeout(()=>c.abort(),11000);
   res.once('close',()=>c.abort());
  }
  try{
   const origin=localJs?localOrigin(req):null;
   if(req.method==='GET'&&['/','/index.html'].includes(req.url))return send(200,page,'text/html; charset=utf-8');
   if(req.url==='/api/status'&&req.method==='GET'){
    const payload={ready,maps,jsMap:custom,search:ready?(mcpKey?'mcp':'web'):null};
    if(intentReady)payload.intent=true;
    return send(200,payload);
   }
   if(localJs&&req.url.startsWith('/_AMapService/')){
    const url=sdkRequest(req,origin,browserKey);
    beginUpstream();
    return await serveSdk(url,origin,securityCode,safeFetch,c.signal,send);
   }
   if(req.method==='POST'&&req.url==='/api/intent'){
    if(!intentReady)throw reject(503);
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw reject(415);
    checkSameOrigin(req);
    const input=await readBody(req,1024);
    if(!matches(input,['text'])||typeof input.text!=='string'||!input.text.trim()||input.text.length>200)throw reject(400);
    if(!intentQuota(req.socket.remoteAddress))throw reject(429);
    intentOccupied++;ic=new AbortController();
    res.once('close',()=>ic.abort());
    const result=await intentClient.suggest(input.text,{signal:ic.signal});
    return send(200,{want:result.want});
   }
   if(req.method!=='POST'||!['/api/search','/api/walk','/api/map'].includes(req.url))throw reject(404);
   if(!ready)throw reject(503);
   if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw reject(415);
   checkSameOrigin(req);
   const task=req.url.slice(5);
   const input=await readBody(req);
   if(!validate(task,input,maps))throw reject(400);
   beginUpstream();
   if(task==='map'){
    const {body,type}=await mapView(input.line,webKey,safeFetch,c.signal);
    return send(200,body,type);
   }
   const values=await amap[task]({...input,signal:c.signal});
   const safe=task==='search'?values.filter(p=>isPoint(p.point)):values.filter(p=>p.line.length<=4500&&p.line.every(isPoint));
   return send(200,safe);
  }catch(err){
   const code=err.statusCode||((total>=daily&&ready)?429:502);
   return send(code,{error:code===429?'limit':code===503?'offline':code===504?'timeout':'unavailable'});
  }finally{
   if(c){clearTimeout(timer);occupied--}
   if(ic){intentOccupied--}
  }
 });
}
if(require.main===module){
 const {
  AMAP_WEB_KEY:webKey,AMAP_MCP_KEY:mcpKey,AMAP_JS_SECURITY_CODE:securityCode,
  MONKEE_DAILY_LIMIT,MONKEE_LIVE,MONKEE_STATIC_MAP,PORT,
  MONKEE_MODEL_URL:modelUrl,MONKEE_MODEL_NAME:modelName,
  MONKEE_MODEL_API_KEY:modelApiKey,MONKEE_MODEL_TIMEOUT_MS:modelTimeoutMs
 }=process.env;
 const hasModelUrl=typeof modelUrl==='string'&&modelUrl.trim().length>0;
 const hasModelName=typeof modelName==='string'&&modelName.trim().length>0;
 if(hasModelUrl||hasModelName){
  if(!validateModelUrl(modelUrl)||!validateModelName(modelName)){
   process.stderr.write('Invalid MONKEE_MODEL_URL or MONKEE_MODEL_NAME configuration.\n');
   process.exit(1);
  }
 }
 const bindHost=(securityCode||isLoopbackModelUrl(modelUrl))?'127.0.0.1':'0.0.0.0';
 makeServer({webKey,mcpKey,securityCode,browserKey:process.env.AMAP_JS_PUBLIC_KEY,mapStyle:process.env.AMAP_STYLE_ID,
  proxyReady:process.env.MONKEE_JS_PROXY_READY==='1',live:MONKEE_LIVE==='1',staticMaps:MONKEE_STATIC_MAP==='1',
  daily:Number(MONKEE_DAILY_LIMIT),minGapMs:Number(process.env.MONKEE_UPSTREAM_GAP_MS||0),modelUrl,modelName,modelApiKey,modelTimeoutMs}).listen(Number(PORT||8080),bindHost);
}
module.exports={makeServer};
