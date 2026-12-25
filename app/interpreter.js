(function(g){
'use strict';
const ALLOWED=new Set(['water','quiet','busy','rest','walk','dessert','coffee','food','park','views']);
function scrub(raw){
 let s=String(raw||'').normalize('NFKC').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim().slice(0,200);
 if(!s)return '';
 s=s
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,' ')
  .replace(/https?:\/\/\S+/gi,' ')
  .replace(/(^|[^\d])\d{17}[\dXx](?![\dA-Za-z])/g,'$1 ')
  .replace(/(^|[^\d])1[3-9]\d{9}(?!\d)/g,'$1 ')
  .replace(/(^|[^\d])(?:\+?\d{1,3}[-\s]?)?(?:\d{3,4}[-\s]?){2,}\d{3,4}(?!\d)/g,'$1 ')
  .replace(/(^|[^\d])\d{10,}(?!\d)/g,'$1 ')
  .replace(/(?:[\u4e00-\u9fa5]{1,8}(?:小区|花园|公寓|大厦|广场|宿舍))?\d{1,4}[号栋幢座](?:\d{1,3}单元)?\d{1,5}[室户房]/g,' ')
  .replace(/(?:我叫|名字是|姓名[是为：:]?|联系人[是为：:]?)[\u4e00-\u9fa5A-Za-z·]{1,6}(?=[，,。.\s电话手机联系]|$)/g,' ')
  .replace(/\s+/g,' ').trim().slice(0,160);
 return s;
}
function createRemoteSuggest({endpoint='/api/intent',fetchImpl=g.fetch?.bind(g)}={}){
 return async function suggest(text,{signal}={}){
  if(typeof fetchImpl!=='function')return null;
  const clean=scrub(text);
  if(!clean)return {want:[]};
  const resp=await fetchImpl(endpoint,{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({text:clean}),
   signal,
   credentials:'omit',
   redirect:'error'
  });
  if(!resp||!resp.ok)return null;
  const data=await resp.json();
  if(!data||typeof data!=='object'||Array.isArray(data)||!Array.isArray(data.want))return null;
  const keys=Object.keys(data);
  if(keys.length!==1||keys[0]!=='want')return null;
  const want=[];
  for(const tag of data.want){
   if(typeof tag!=='string'||!ALLOWED.has(tag))return null;
   if(!want.includes(tag))want.push(tag);
  }
  if(want.length>3||(want.includes('quiet')&&want.includes('busy')))return null;
  return {want};
 };
}
let serverEnabled=false;
let serverTimeoutMs=4900;
const isHttp=()=>typeof location!=='undefined'&&/^https?:$/.test(location.protocol);
if(typeof document!=='undefined'&&isHttp()){
 const meta=document.querySelector('meta[name="monkee-intent"]');
 if(meta?.getAttribute('content')==='1'){
  serverEnabled=true;
  const t=Number(meta.dataset?.timeout);
  if(Number.isFinite(t)&&t>=200&&t<=20000)serverTimeoutMs=Math.round(t);
 }
}
const remoteSuggest=createRemoteSuggest();
const existing=g.MonkeeInterpreter;
const customPreloaded=typeof existing?.suggest==='function';
const api=existing&&typeof existing==='object'?existing:{};
if(!customPreloaded){
 api.suggest=serverEnabled?remoteSuggest:null;
}
if(api.timeoutMs==null&&serverEnabled)api.timeoutMs=serverTimeoutMs;
api.enableRemote=function(timeoutMs){
 if(!isHttp())return;
 if(Number.isFinite(timeoutMs)&&timeoutMs>=200&&timeoutMs<=20000)serverTimeoutMs=Math.round(timeoutMs);
 serverEnabled=true;
 if(api.suggest==null)api.suggest=remoteSuggest;
 if(api.timeoutMs==null)api.timeoutMs=serverTimeoutMs;
};
api.scrub=scrub;
api.createRemoteSuggest=createRemoteSuggest;
g.MonkeeInterpreter=api;
if(typeof module==='object'&&module.exports)module.exports={scrub,createRemoteSuggest,ALLOWED};
})(globalThis);
