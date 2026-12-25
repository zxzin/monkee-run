(function(root){
'use strict';
// Character n-gram nearest examples for soft preferences, separate deterministic constraints.
const examples={
 water:'沿着水走|吹风|沿河|看水|水边|河边|河岸|沿江边|沿河走走|我想去河边|沿着水边散步|找个湖畔|去看水|去看湖|去看海|运河边上走|想吹湖风|水边坐坐|河畔|滨水步道|湖边|沿江|水岸|滨河|江边',
 quiet:'安静|清静|人少|特别安静|找个人少的地方|清静一点|想独处|远离喧嚣|清净|找个没人的角落|没人打扰我|放空一下|想散心|冷清|少点人|人不多',
 busy:'热闹|想凑个热闹|热闹的街|人多|人多的地方|有人气|烟火气|逛夜市|人声鼎沸|人潮|人流',
 rest:'坐坐|累了|歇歇|找个座|歇会|坐会|坐一会|坐一会儿|歇一会|歇一会儿|走累了|我好累|想歇一会儿|歇脚|找个地方坐会儿|找地方坐|坐坐吧|找个座位|休息一下|走不动了|没力气了|找长椅|有点累|找地方坐下|茶馆|茶室',
 walk:'散步|逛逛|散散心|想散步|消食|溜达|溜溜弯|遛弯|随便逛逛|压马路|走一圈|出门遛弯|随便走走|出去走一走|散散步',
 dessert:'吃点甜的|蛋糕|甜品|甜的|想吃蛋糕|甜品店|甜食|甜点|吃点甜的|小蛋糕|来份冰淇淋|找甜品|奶茶|冰激凌|一块提拉米苏|面包店|糖粥|糖水',
 coffee:'咖啡|拿铁|想喝杯咖啡|咖啡馆|咖啡店|来一杯拿铁|冰美式|喝美式|卡布奇诺|来杯手冲',
 food:'小吃|逛吃|美食|好吃的|吃东西|找家餐厅|特别饿|本地小吃|吃晚饭|吃饭|烤鸭|苏帮菜|就想吃点东西|找好吃的|尝尝当地菜|饿了|下馆子',
 park:'园林|逛公园|公园|树荫下|草地|植物园|逛园林|绿地',
 views:'风景|日落|夕阳|想看景|看风景|看看风景|拍照|拍点照片|打卡|好看的景色|去看日落|去看夕阳|看夜景|想去看花',
 stairs:'爬楼梯|台阶|石阶|爬坡|楼梯|爬山',
 spend:'花钱|消费|买东西'
};
function gram(x){
 const v=new Map();
 for(let i=0;i<x.length;i++)for(let n=1;n<=3&&i+n<=x.length;n++)v.set(x.slice(i,i+n),n*n);
 return v;
}
// Compare each phrase with its nearest example per label. Similarity is not a probability.
const docs=Object.entries(examples).flatMap(([id,phrases])=>phrases.split('|').map(word=>({id,word,v:gram(word)})));
const freq=new Map();
for(const d of docs)for(const f of d.v.keys())freq.set(f,1+(freq.get(f)||0));
const weight=f=>Math.log(1+docs.length/(freq.get(f)||1));
function norm(v){let a=0;for(const [f,w] of v)a+=(w*weight(f))**2;return Math.sqrt(a)||1}
for(const d of docs)d.norm=norm(d.v);
function classify(text) {
 const q=gram(text),n=norm(q),scores=new Map();
 for(const d of docs){
 let dot=0;
 for(const [f,w] of d.v)dot+=w*(q.get(f)||0)*weight(f)**2;
 let v=dot/n/d.norm;
 if(d.word.length>=2&&text.includes(d.word))v=Math.max(.92,v);
 scores.set(d.id,Math.max(scores.get(d.id)||0,v))
 }
 return [...scores].filter(([k,v])=>v>.26).sort((a,b)=>b[1]-a[1]).map(([k])=>k)
}
const id={'零':0,'〇':0,'一':1,'两':2,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
function num(s){if(!s)return 0;if(/^\d+$/.test(s))return Number(s);if(s.includes('百')){let [a,b]=s.split('百');return(num(a)||1)*100+num(b)}if(s.includes('十')){let [a,b]=s.split('十');return(num(a)||1)*10+num(b)}return Number([...s].map(c=>id[c]).join(''))||0}
const SUZHOU_OFFSET_MS=8*60*60*1000;
function toSuzhouClock(now){
 if(typeof now==='function')now=now();
 if(now&&typeof now==='object'&&!(now instanceof Date)&&Number.isInteger(now.hour)&&Number.isInteger(now.minute)){
  if(now.hour>=0&&now.hour<=23&&now.minute>=0&&now.minute<=59)return {hour:now.hour,minute:now.minute,total:now.hour*60+now.minute};
  return null;
 }
 const ms=now instanceof Date?now.getTime():typeof now==='string'?Date.parse(now):typeof now==='number'?now:Date.now();
 if(!Number.isFinite(ms))return null;
 const d=new Date(ms+SUZHOU_OFFSET_MS);
 const hour=d.getUTCHours(),minute=d.getUTCMinutes();
 return {hour,minute,total:hour*60+minute};
}
function formatClock(total){
 const norm=((total%1440)+1440)%1440;
 return String(Math.floor(norm/60)).padStart(2,'0')+':'+String(norm%60).padStart(2,'0');
}
const PERIOD_SRC='(?:今[天日]?)?(凌晨|清晨|早晨|早上|上午|正午|中午|下午|傍晚|晚上|晚间|今晚|夜里|夜间|半夜)';
const HOUR_SRC='(二十[一二三四]|二十|十[一二三四五六七八九]|十|[零〇一二两三四五六七八九]|(?<!\\d)\\d{1,2})';
const MIN_SRC='(整|半|[一二两三123]刻(?:钟)?|差(?:一刻|[一二三四五]?十[一二三四五六七八九]?|[一二三四五六七八九]|\\d{1,2})分?|[零〇][一二三四五六七八九\\d]分?|0\\d分?|[二三四五六七八九]十[一二三四五六七八九]?分?|十[一二三四五六七八九]?分?|[1-9]\\d分?|[一二三四五六七八九1-9]分)';
const COLON_RE=new RegExp('(?:'+PERIOD_SRC+')?(?<!\\d)(\\d{1,2}):(\\d{2})(?!\\d)','g');
const APPROX_RANGE_RE=new RegExp('(?:'+PERIOD_SRC+')?(?:([一二两三四五六七八九])([二两三四五六七八九])|(?<!\\d)(\\d{1,2})[、\\-~～—](\\d{1,2}))点钟?(?:多|左右|前后|上下)?','g');
const BEFORE_HOUR_RE=new RegExp('(?:'+PERIOD_SRC+')?差(一刻|[一二三四五]?十[一二三四五六七八九]?|[一二三四五六七八九]|\\d{1,2})分?(?:钟)?(?:到)?'+HOUR_SRC+'(?:点钟?|(?<!小)时)','g');
const CLOCK_ZH_RE=new RegExp('(?:'+PERIOD_SRC+')?'+HOUR_SRC+'(点钟?|(?<!小)时)(?:'+MIN_SRC+')?','g');
const ONE_DOT_PRE_BLOCK=/[静净少近远慢快多吃喝甜闹清安热冷轻好差再更稍略还来给省花早晚小大高低长短累饿困烦挤吵凉暖新老鲜香脆软酥滑浓淡咸辣酸苦走逛玩坐歇买找听吹晒透发]$/;
const BARE_DOT_POST_BLOCK=/^(?:点|都|儿|也|小|水|要求|原因|建议|问题|注意|事项|感想|意见|区别|不同|理由|方法|技巧|心得|规则|条件|限制|标准|原则|方向|步|个)/;
const BARE_DOT_PRE_BLOCK=/[第这那有共分哪每某任]$/;
const NOW_PRE_RE=/(?:现在|目前|此时|此刻|当前|眼下|这会儿?|刚看表|表上|已经)(?:是)?$|(?:刚到|刚过|从)$/;
const DEADLINE_PRE_RE=/(?:(?:走|逛|玩|散步|溜达|待|呆|留|持续|一直|最多|最晚|最迟|截止|截至|赶在|抢在|安排)?到|至|截至|截止(?:到|于|在)?|最晚|最迟|赶在|抢在)$/;
const DEADLINE_POST_RE=/^(?:之|以)?前(?!后)|^(?:要|得|需要|必须|得要|打算|准备|计划|想|希望|就)?(?:回|返|到家|回家|结束|走完|逛完|收工|散场|撤|上车|坐车|赶车|开会|上班|上课|集合|接人|约了|离开|要走|得走)|^(?:之前|以前|准时|截止|为止)/;
const APPROX_PRE_RE=/(?:大概|大约|差不多|将近|快到)$/;
const APPROX_POST_RE=/^(?:多|左右|前后|上下|出头|不到|之间|以后|之后|过后)/;

function parseMinSuffix(raw){
 if(!raw)return {m:0,valid:true,subHour:false};
 if(raw==='整')return {m:0,valid:true,subHour:false};
 if(raw==='半')return {m:30,valid:true,subHour:false};
 if(/^[一1]刻/.test(raw))return {m:15,valid:true,subHour:false};
 if(/^[两二2]刻/.test(raw))return {m:30,valid:true,subHour:false};
 if(/^[三3]刻/.test(raw))return {m:45,valid:true,subHour:false};
 if(raw.startsWith('差')){
  const body=raw.slice(1).replace(/分$/,'');
  const d=body==='一刻'?15:num(body);
  return d>=1&&d<=59?{m:60-d,valid:true,subHour:true}:{m:0,valid:false,subHour:true};
 }
 const body=raw.replace(/分$/,'').replace(/^[零〇]/,'');
 const val=/^\d+$/.test(body)?Number(body):num(body);
 return val>=0&&val<=59?{m:val,valid:true,subHour:false}:{m:val,valid:false,subHour:false};
}
function candidates24(tok){
 if(!tok.valid)return [];
 const {period,h,m,is24h}=tok;
 if(period==='凌晨'){
  if(h===12)return [m];
  return h>=0&&h<=6?[h*60+m]:[];
 }
 if(period==='半夜'){
  if(h===12||h===0)return [m];
  return h>=1&&h<=4?[h*60+m]:[];
 }
 if(period==='早上'||period==='早晨'||period==='清晨'||period==='上午'){
  return h>=0&&h<=12?[h*60+m]:[];
 }
 if(period==='中午'||period==='正午'){
  if(h>=11&&h<=14)return [h*60+m];
  if(h===1||h===2)return [(h+12)*60+m];
  return [];
 }
 if(period==='下午'){
  if(h>=1&&h<=11)return [(h+12)*60+m];
  if(h>=12&&h<=20)return [h*60+m];
  return [];
 }
 if(period==='傍晚'){
  if(h>=4&&h<=9)return [(h+12)*60+m];
  if(h>=16&&h<=21)return [h*60+m];
  return [];
 }
 if(period==='晚上'||period==='晚间'||period==='今晚'||period==='夜里'||period==='夜间'){
  if(h===12||h===0)return [24*60+m];
  if(h>=5&&h<=11)return [(h+12)*60+m];
  if(h>=17&&h<=23)return [h*60+m];
  return [];
 }
 if(is24h)return [h*60+m];
 if(h===12)return [12*60+m,m];
 return [h*60+m,(h+12)*60+m];
}
function scanClockTokens(s){
 const taken=new Uint8Array(s.length),tokens=[];
 const isFree=(a,b)=>{for(let i=a;i<b;i++)if(taken[i])return false;return true};
 const claim=(a,b)=>{for(let i=a;i<b;i++)taken[i]=1};
 const clauseSlice=(start,end)=>{
  let cs=start,ce=end;
  while(cs>0&&!/[，、。！；？,;!?]/.test(s[cs-1]))cs--;
  while(ce<s.length&&!/[，、。！；？,;!?]/.test(s[ce]))ce++;
  return {before:s.slice(cs,start),after:s.slice(end,ce)};
 };
 for(const m of s.matchAll(COLON_RE)){
  const start=m.index,end=start+m[0].length;
  if(!isFree(start,end))continue;
  const period=m[1]||null,rawH=m[2],h=Number(rawH),min=Number(m[3]);
  const valid=(h>=0&&h<=23&&min>=0&&min<=59)||(h===24&&min===0);
  const leadingZero=rawH.length===2&&rawH[0]==='0';
  const is24h=Boolean(period||h===0||h>=13||h===24||leadingZero);
  claim(start,end);
  tokens.push({start,end,raw:m[0],period,h,m:min,valid,reason:valid?null:'invalid',is24h,approximate:false});
 }
 for(const m of s.matchAll(APPROX_RANGE_RE)){
  const start=m.index,end=start+m[0].length;
  if(!isFree(start,end))continue;
  const a=m[2]?num(m[2]):Number(m[4]),b=m[3]?num(m[3]):Number(m[5]);
  if(!(a>=0&&b>a&&b<=24))continue;
  claim(start,end);
  tokens.push({start,end,raw:m[0],period:m[1]||null,h:a,m:0,valid:false,reason:'ambiguous',is24h:false,approximate:true});
 }
 for(const m of s.matchAll(BEFORE_HOUR_RE)){
  const start=m.index,end=start+m[0].length;
  if(!isFree(start,end))continue;
  const period=m[1]||null,delta=m[2]==='一刻'?15:num(m[2]),targetH=num(m[3]);
  const valid=delta>=1&&delta<=59&&targetH>=0&&targetH<=24;
  const is24h=Boolean(period||targetH===0||targetH>=13);
  const h=targetH===0?23:(!is24h&&targetH===1)?12:targetH-1;
  claim(start,end);
  tokens.push({start,end,raw:m[0],period,h,m:valid?60-delta:0,valid,reason:valid?null:'invalid',is24h,approximate:false});
 }
 for(const m of s.matchAll(CLOCK_ZH_RE)){
  const start=m.index,end=start+m[0].length;
  if(!isFree(start,end))continue;
  const period=m[1]||null,hourStr=m[2],sep=m[3],minStr=m[4]||'';
  if(sep==='时'&&!period&&!minStr&&!/^\d+$/.test(hourStr))continue;
  const {before,after}=clauseSlice(start,end);
  if(!period&&!minStr&&sep==='点'){
   if(BARE_DOT_POST_BLOCK.test(after)||BARE_DOT_PRE_BLOCK.test(before))continue;
   if(hourStr==='一'){
    if(ONE_DOT_PRE_BLOCK.test(before))continue;
    if(!NOW_PRE_RE.test(before)&&!DEADLINE_PRE_RE.test(before)&&!DEADLINE_POST_RE.test(after)&&!APPROX_POST_RE.test(after)&&!APPROX_PRE_RE.test(before))continue;
   }
  }
  let h=/^\d+$/.test(hourStr)?Number(hourStr):num(hourStr);
  const parsedMin=parseMinSuffix(minStr);
  let valid=parsedMin.valid&&((h>=0&&h<=23)||(h===24&&parsedMin.m===0&&!parsedMin.subHour));
  const is24h=Boolean(period||h===0||h>=13||h===24||(/^\d{2}$/.test(hourStr)&&hourStr[0]==='0'));
  if(parsedMin.subHour&&valid){
   h=h===0?23:(!is24h&&h===1)?12:h-1;
  }
  claim(start,end);
  tokens.push({start,end,raw:m[0],period,h,m:parsedMin.m,valid,reason:valid?null:'invalid',is24h,approximate:false});
 }
 tokens.sort((a,b)=>a.start-b.start);
 for(const tok of tokens){
  const {before,after}=clauseSlice(tok.start,tok.end);
  if(APPROX_PRE_RE.test(before)||APPROX_POST_RE.test(after)){
   tok.approximate=true;
   if(!tok.reason)tok.reason='ambiguous';
  }
  if(tok.valid&&candidates24(tok).length===0){
   tok.valid=false;
   tok.reason='invalid';
  }
  const afterTrim=after.replace(/^(?:左右|前后|多|上下)/,'');
  const strictDeadlinePost=/^(?:之|以)?前(?!后)|^(?:之前|以前|截止|为止)/.test(afterTrim);
  tok.role=strictDeadlinePost?'deadline':NOW_PRE_RE.test(before)?'now':(DEADLINE_POST_RE.test(afterTrim)||DEADLINE_PRE_RE.test(before))?'deadline':'unknown';
  tok.maskEnd=tok.end;
 }
 for(let i=0;i<tokens.length-1;i++){
  const between=s.slice(tokens[i].end,tokens[i+1].start);
  if(/^(?:[-~～—到至]|一直到|逛到|走到)$/.test(between)){
   if(tokens[i].role==='unknown')tokens[i].role='now';
   if(tokens[i+1].role==='unknown')tokens[i+1].role='deadline';
  }
 }
 return tokens;
}
function extractClockBudget(s,{now}={}){
 const tokens=scanClockTokens(s);
 if(!tokens.length)return {minutes:null,endIndex:-1,timeIssue:null,masked:s,hasDeadline:false};
 let masked='',cursor=0;
 for(const tok of tokens){
  masked+=s.slice(cursor,tok.start)+'□'.repeat(tok.maskEnd-tok.start);
  cursor=tok.maskEnd;
 }
 masked+=s.slice(cursor);
 const nowToks=tokens.filter(t=>t.role==='now');
 const endToks=tokens.filter(t=>t.role==='deadline');
 const badTok=tokens.find(t=>t.reason==='invalid');
 if(badTok){
  return {minutes:null,endIndex:badTok.end,timeIssue:{code:'invalid',message:'这个时间格式不太对，请确认具体时刻（如 16:10 前）或直接说分钟数。'},masked,hasDeadline:endToks.length>0};
 }
 if(!endToks.length){
  const unknown=tokens.find(t=>t.role==='unknown');
  if(unknown){
   const msg=unknown.approximate
    ?'时间不够明确，请说清具体时刻（如 16:00 前）或直接说分钟数。'
    :`没确定「${unknown.raw}」是现在时间还是返程截止时刻，请说清「几点前回来」或直接说分钟数。`;
   return {minutes:null,endIndex:unknown.end,timeIssue:{code:'ambiguous',message:msg},masked,hasDeadline:false};
  }
  return {minutes:null,endIndex:-1,timeIssue:null,masked,hasDeadline:false};
 }
 const endTok=endToks.at(-1);
 const nowTok=nowToks.filter(t=>t.start<endTok.start).at(-1)||nowToks.at(-1)||null;
 if(endTok.approximate){
  return {minutes:null,endIndex:endTok.end,timeIssue:{code:'ambiguous',message:'返程时间不够明确，请说清具体时刻（如 16:00 前）或直接说分钟数。'},masked,hasDeadline:true};
 }
 if(nowTok&&nowTok.approximate){
  return {minutes:null,endIndex:endTok.end,timeIssue:{code:'ambiguous',message:'当前时间不够明确，请说清具体时刻或直接说剩余分钟数。'},masked,hasDeadline:true};
 }
 if(nowTok){
  if(!nowTok.period&&!endTok.period&&!nowTok.is24h&&!endTok.is24h){
   const a=(nowTok.h%12)*60+nowTok.m,b=(endTok.h%12)*60+endTok.m;
   const rawDiff=b-a;
   if(rawDiff>0&&rawDiff<=480)return {minutes:rawDiff,endIndex:endTok.end,timeIssue:null,masked,hasDeadline:true};
   if(rawDiff===0)return {minutes:null,endIndex:endTok.end,timeIssue:{code:'expired',message:'截止时刻和当前时间相同，请确认返程时刻或直接说分钟数。'},masked,hasDeadline:true};
   if(rawDiff<0&&rawDiff+720<=360)return {minutes:rawDiff+720,endIndex:endTok.end,timeIssue:null,masked,hasDeadline:true};
   return {minutes:null,endIndex:endTok.end,timeIssue:{code:'expired',message:'截止时刻早于当前时间，请确认上午/下午，或直接说剩余分钟数。'},masked,hasDeadline:true};
  }
  const nowCands=candidates24(nowTok),endCands=candidates24(endTok);
  const diffs=[];
  for(const n0 of nowCands){
   for(const e0 of endCands){
    let d=e0-n0;
    const allowWrap=(nowTok.period||nowTok.is24h)&&(endTok.period||endTok.is24h)
     ?(n0>=18*60&&e0<=6*60)
     :(n0>=20*60&&e0<=3*60);
    if(d<0&&allowWrap&&d+1440<=480)d+=1440;
    diffs.push(d);
   }
  }
  const valid=diffs.filter(d=>d>=1&&d<=480);
  if(valid.length===1)return {minutes:valid[0],endIndex:endTok.end,timeIssue:null,masked,hasDeadline:true};
  if(diffs.some(d=>d<=0&&d>=-360)){
   return {minutes:null,endIndex:endTok.end,timeIssue:{code:'expired',message:'截止时刻已早于当前时间，请确认时刻或直接说剩余分钟数。'},masked,hasDeadline:true};
  }
  return {minutes:null,endIndex:endTok.end,timeIssue:{code:'ambiguous',message:'这段时间跨度超过 8 小时或不够明确，请确认时刻或直接说分钟数。'},masked,hasDeadline:true};
 }
 const cur=toSuzhouClock(now);
 if(!cur){
  return {minutes:null,endIndex:endTok.end,timeIssue:{code:'ambiguous',message:'当前时间不可用，请说明现在几点或直接说分钟数。'},masked,hasDeadline:true};
 }
 const n0=cur.total;
 const endCands=candidates24(endTok);
 const diffs=[];
 for(const e0 of endCands){
  let d=e0-n0;
  const allowWrap=(endTok.period||endTok.is24h)?(n0>=18*60&&e0<=6*60):(n0>=20*60&&e0<=3*60);
  if(d<0&&allowWrap&&d+1440<=480)d+=1440;
  diffs.push({d,e0});
 }
 const valid=diffs.filter(x=>x.d>=1&&x.d<=480);
 if(valid.length===1)return {minutes:valid[0].d,endIndex:endTok.end,timeIssue:null,masked,hasDeadline:true};
 const expired=diffs.find(x=>x.d<=0&&x.d>=-360);
 if(expired){
  const label=(endTok.period||endTok.is24h)?formatClock(expired.e0):endTok.raw;
  return {minutes:null,endIndex:endTok.end,timeIssue:{code:'expired',message:`${label}已经过了（当前苏州时间 ${formatClock(n0)}），请说一个之后的时刻或直接说分钟数。`},masked,hasDeadline:true};
 }
 return {minutes:null,endIndex:endTok.end,timeIssue:{code:'ambiguous',message:`无法确定「${endTok.raw}」对应的可用时长（当前苏州时间 ${formatClock(n0)}），请说明上午/下午或直接说分钟数。`},masked,hasDeadline:true};
}
function clauseDuration(c){
 const hours=c.match(/(\d+(?:\.\d+)?|[一二两三四五六七八九十]+)个?(半|多)?(?:小时|钟头|h)(半)?/i);
 const mins=c.match(/(\d+|[一二两三四五六七八九十百零〇]+)[多来]?(?:分钟|分(?![钱安清静好美舒开高喜满有很之别离享配])|min(?:s)?(?![a-z]))/i);
 const quarters=c.match(/([一两二三123])刻钟/);
 const hVal=hours?(Number(hours[1])||num(hours[1]))*60+((hours[2]==='半'||hours[3]==='半')?30:0):(/半(?:个)?多?(?:小时|钟头)/.test(c)?30:0);
 const result=hVal+(mins?num(mins[1]):0)+(quarters?num(quarters[1])*15:0);
 return Math.round(result)||null;
}
function durationWithPos(s){
 const cleaned=s.replace(/一分[钱也都不]*不花|不[想打算要愿会]?花一分钱/g,m=>'□'.repeat(m.length)).replace(/十分(?=[安清静好美舒开高喜满有很吵挤闹冷])/g,m=>'□'.repeat(m.length));
 const splitRe=/[，、。！；？,;!?]|(?=改成|改为|换成|换为|现在(?:只有|有|剩|改))/g;
 let latest=null,endIndex=-1,lastStart=0;
 const checkPart=(part,start)=>{
  if(!part)return;
  const v=clauseDuration(part);
  if(v!=null){latest=v;endIndex=start+part.length;}
 };
 for(const m of cleaned.matchAll(splitRe)){
  checkPart(cleaned.slice(lastStart,m.index),lastStart);
  lastStart=m.index+m[0].length;
 }
 checkPart(cleaned.slice(lastStart),lastStart);
 return {minutes:latest,endIndex};
}
const NOT_RAIN_RE=/(?:雨停|没下雨|不下雨|下完雨|雨过天晴|不是雨天)/;
const RAIN_SHIELD_RE=/(?:不想|不要|别|怕)(?:被)?淋雨|不想被雨淋|躲个?雨|避个?雨|遮雨/g;
const RAIN_CUE_RE=/雨天|下雨|落雨|小雨|大雨|阵雨|毛毛雨|雷雨|暴雨|没带伞/;
const OUTDOOR_BAN_RE=/(?:不想|不要|别|不去|避免|避开|躲开)(?:去|待在|在)?(?:室外|户外|露天)/g;
const UNVERIFIED_WEATHER_RE=/雨天|下雨|淋雨|躲个?雨|避个?雨|落雨|小雨|大雨|阵雨|毛毛雨|雷雨|暴雨|下雪|刮大?风|天气|晴天|太热|太晒|避暑|暴晒|没带伞/;
const UNVERIFIED_INDOOR_RE=/室内|躲个?雨|避个?雨|不淋雨|遮雨|避暑|吹空调|有空调|遮阳|室外|户外|露天/;
const UNVERIFIED_HOURS_RE=/营业|开门|开着门?|没关门|关门|打烊|还在开|现在开|几点关/;

function parse(text,opts={}){
 let s=String(text||'').normalize('NFKC').replace(/\s+/g,'').slice(0,200);
 const clock=extractClockBudget(s,opts);
 const sClockSafe=clock.masked;
 const dur=durationWithPos(sClockSafe);
 let minutes=null,timeIssue=null;
 if(dur.minutes!=null&&(clock.endIndex<0||dur.endIndex>clock.endIndex)){
  minutes=dur.minutes;
 }else if(clock.timeIssue){
  minutes=null;
  timeIssue=clock.timeIssue;
 }else if(clock.minutes!=null){
  minutes=clock.minutes;
 }else{
  minutes=dur.minutes;
 }
 const avoid=new Set(),want=new Set(),relax=new Set(),stops=[];
 const relaxSpendRe=/(?:不用|不必|不要|不是非要|不限于|不限)免[费票]|(?:可以|不介意|不怕|改成|放宽)(?:消费|花钱|买东西|进店)|(?:花点?钱|消费|进店)(?:没关系|也行|无所谓|没事|可以|都行)/g;
 const relaxBusyRe=/(?:不怕|不介意)(?:人多|挤|拥挤|吵|闹|热闹)|(?:人多|挤|热闹)点?(?:没关系|也行|无所谓|没事|也无妨)/g;
 const relaxRestRe=/(?:一点都|完全)?不觉得?累|不累了?|(?:不用|不想|不要)(?:歇|坐)/g;
 const relaxStairsRe=/(?:不怕|不介意)(?:爬|楼梯|台阶|石阶|爬坡)|(?:楼梯|台阶)(?:没关系|也行|无所谓)/g;
 if(relaxSpendRe.test(sClockSafe))relax.add('spend');
 if(relaxBusyRe.test(sClockSafe))relax.add('busy');
 if(relaxRestRe.test(sClockSafe))relax.add('rest');
 if(relaxStairsRe.test(sClockSafe))relax.add('stairs');
 const rainCue=!NOT_RAIN_RE.test(sClockSafe)&&(RAIN_CUE_RE.test(sClockSafe)||RAIN_SHIELD_RE.test(sClockSafe));
 const outdoorBan=OUTDOOR_BAN_RE.test(sClockSafe);
 const unverified=[];
 if(!NOT_RAIN_RE.test(sClockSafe)&&UNVERIFIED_WEATHER_RE.test(sClockSafe))unverified.push('weather');
 if(UNVERIFIED_INDOOR_RE.test(sClockSafe))unverified.push('indoor');
 if(UNVERIFIED_HOURS_RE.test(sClockSafe))unverified.push('openHours');
 const sSpend=sClockSafe.replace(relaxSpendRe,m=>'□'.repeat(m.length));
 if(/吃(得|太|很|过)?[饱撑]|刚吃(完|过)|吃不下/.test(sClockSafe))avoid.add('food');
 const spendRe=/免[费票]|免门票|零消费|无消费|零预算|0预算|0消费|预算(?:为|是)?[零0]|(?:消费|花销|花费)(?:为|是)?[零0]|不花钱|一分[钱也都不]*不花|(?:不想|不要|别|不愿|不打算|不会)花(?:一分)?钱|不消费|不买东西|不进店|别进店|不逛店|不打算(?:消费|花钱)|省点?钱/g;
 let lastSpend=-1,lastRelaxSpend=-1,mSp;
 while((mSp=spendRe.exec(sSpend)))lastSpend=mSp.index;
 for(const m of sClockSafe.matchAll(relaxSpendRe))lastRelaxSpend=m.index;
 if(lastSpend>=0&&(!relax.has('spend')||lastSpend>lastRelaxSpend))avoid.add('spend');
 const noShop=(!relax.has('spend')||lastSpend>lastRelaxSpend)&&/(?:不想|不要|别|不打算|不准备|不愿)(?:进店|逛店|去店里)|不进店|别进店|不逛店/.test(sSpend);
 if(!relax.has('stairs')&&/(?:别|不要|不想|不走|避开|绕开).{0,4}(?:楼梯|台阶|石阶)|不爬(?:坡|楼梯|山)/.test(sClockSafe))avoid.add('stairs');
 if(outdoorBan){avoid.add('park');avoid.add('water');}
 const VENUE_TAGS=new Set(['coffee','dessert','food','park','water','rest']);
 const NEG_RE=/^(?:.{0,3}(?:不想|不太想|不再|不太(?:热闹|吵|闹|挤|拥挤|人多)|不(?:热闹|挤|拥挤)|不打算|不准备|不要|不吃|不喝|不去|不爬|不花|不消费|不买|不进|不逛|不凑|不用|不喜欢|避免|避开|躲开|不爱|不能|不愿|绕开|没有|拒绝|无消费|除了)|(?:.{0,2}[^特告分个类])?别(?!的|处))|(?:不去了|不要了|不吃了|不喝了|不逛了|别去了|不想去了|喝不下了?|吃不下了?|喝腻了?|吃腻了?|算了|罢了|作罢|就免了|免了)$/;
 const RETRACT_RE=/^(?:我)?(?:还是|就)?(?:算了|罢了|作罢|免了吧?|先免了|不这么走了|改主意了?|反悔了?|不去了|不要了|不喝了|不吃了|不逛了)$/;
 const TENTATIVE_RE=/^(?:我)?(?:原想|原本想|本来想|本想|原先想|原来想|起初想|一开始想|刚想|刚才想|之前想|先前想|原本打算|本来打算|本打算|原来打算|原本准备|本来准备|原计划|本来计划|原先计划|原本要|本来要|原本|本来)/;
 const EXPLICIT_PIVOT_RE=/^(?:(?:现在|其实|要不|干脆|直接|我|还是|就|那|但|但是|不过|可是){0,2})?(?:改为|改成|换为|换成|改去|改到|改吃|改喝|改逛|改看|改找|改走|改坐|改来|改选|改回|换去|换到|换吃|换喝|换逛|换看|换找|换走|换坐|换来|换选|换回|倒不如|不如|宁可|宁愿|干脆(?:去|吃|喝|逛|看|找|走|坐|来|选|回))/;
 const STILL_PIVOT_RE=/^(?:(?:现在|其实|要不|我|那|但|但是|不过|可是){0,2})?还是(?:去|吃|喝|逛|看|找|走|坐|来|选|回|想|安静|清静|清净|热闹)/;
 const CONTRAST_PIVOT_RE=/^(?:但|但是|不过|可是|其实|反而|倒想|现在想|现在去|今天改|今天还是)/;
 const ADDITIVE_RE=/^(?:再|然后|接着|顺便|顺路|之后|并且|而且|还想|也想|同时|另外|再加|加上)/;
 const PLACE_RE=/苏州博物馆|苏博|观前街|平江路|拙政园|金鸡湖|山塘街|乐桥|东方之门|网师园|狮子林/g;
 const sParts=sClockSafe.replace(relaxSpendRe,'，').replace(relaxBusyRe,'，').replace(relaxRestRe,'，').replace(relaxStairsRe,'，').replace(RAIN_SHIELD_RE,'，').replace(OUTDOOR_BAN_RE,'，')
  .replace(/(?:把|将)([^，、。！；？,;!?]{1,12}?)(?=换成|改成|换为|改为)/g,'不去$1，')
  .replace(/(^|[，、。！；？,;!?])((?:(?:先|本来|原本|原|想|打算|准备)?(?:去|喝|吃|逛|来|买|找)?(?:[一两二三]?[杯块份碗个家])?)?(?:咖啡馆?|拿铁|美式|冷萃|手冲|澳白|甜点|甜品|蛋糕|糕团|青团|奶茶|糖水|糖粥|小吃|美食|面馆?|餐厅|烤鸭|公园|园林|河边|水边|沿河|热闹|清静|安静|散步|茶馆?))(?=换成|改成|换为|改为)/g,'$1不去$2，')
  .replace(/(?:不去了|不要了|不吃了|不喝了|不逛了|别去了|喝不下了?|吃不下了?|算了|罢了)(?=换成|改成|换为|改为|改去|换去|还是|不如|倒不如|干脆)/g,'$&，')
  .replace(/不想去/g,'不想')
  .replace(/(不想|不必|不要|别|不用|不再)再去/g,'$1去')
  .replace(/([^不没别])(再(?:去|吃|喝|逛|看|找|来|走|坐|尝|买)|然后(?:去|吃|喝|逛|看|找|来|走|坐|尝|买)?|接着(?:去|吃|喝|逛|看|找|来|走|坐|尝|买)?|顺便|顺路)/g,'$1，$2')
  .replace(/([^，、。！；？,;!?不别要])(改为|改成|换为|换成|改去|改到|改吃|改喝|改逛|改看|改找|改走|改坐|改来|改选|改回|换去|换到|换吃|换喝|换逛|换看|换找|换走|换坐|换来|换选|换回|倒不如|不如|干脆(?:去|吃|喝|逛|看|找|走|坐|来|选|回))/g,'$1，$2')
  .replace(/([^，、。！；？,;!?不别要])(还是(?:去|吃|喝|逛|看|找|走|坐|来|选|回|想|安静|清静|清净|热闹))/g,'$1，$2')
  .replace(/([^不没别太原来本刚才先初始是只就光但还也我又正很真特挺更最倒反总老在现今，、。！；？,;!?])想(?=吃|喝|去|找|坐|逛|看|走|来|尝)/g,'$1，想');
 const rawClauses=sParts.split(/[，、。！；？,;!?]|(?=不想(?!去?了(?:$|[，、。！；？,;!?]))|不太想|不再(?:去|喝|吃|逛|买|来|要|看|坐)|不太(?:热闹|吵|闹|挤|拥挤|人多)|不(?:热闹|挤|拥挤)|不打算|不准备|别(?:去(?!了(?:$|[，、。！；？,;!?]))|走|爬|吃|喝|逛|进|买|花|消|推|给|太|凑|选|安排|看|坐|来|要|到|绕|多|回|返)|不要(?!了(?:$|[，、。！；？,;!?]))|改去|不吃(?!了(?:$|[，、。！；？,;!?]))|不喝(?!了(?:$|[，、。！；？,;!?]))|也别|不去(?!了(?:$|[，、。！；？,;!?]))|不逛(?!了(?:$|[，、。！；？,;!?]))|不进|不消费|不买|不凑|但想|只想|再去|然后去|不花|改成|换成|绕开|不用|不喜欢|避免|避开|躲开|拒绝|无消费|除了)/).filter(Boolean);
 const entries=rawClauses.map(part=>{
  const isRetract=RETRACT_RE.test(part);
  const isNeg=!isRetract&&NEG_RE.test(part);
  const isTentative=TENTATIVE_RE.test(part);
  const isExplicitPivot=!isNeg&&!isRetract&&EXPLICIT_PIVOT_RE.test(part);
  const isStillPivot=!isNeg&&!isRetract&&!isExplicitPivot&&STILL_PIVOT_RE.test(part);
  const isContrastPivot=!isNeg&&!isRetract&&!isExplicitPivot&&!isStillPivot&&CONTRAST_PIVOT_RE.test(part);
  const isAdditive=!isNeg&&!isRetract&&!isExplicitPivot&&!isStillPivot&&ADDITIVE_RE.test(part);
  const foundStops=[];
  const clean=part.replace(PLACE_RE,name=>{foundStops.push(name==='苏博'?'苏州博物馆':name);return ''});
  const tags=isRetract?[]:classify(clean);
  return {part,clean,isRetract,isNeg,isTentative,isExplicitPivot,isStillPivot,isContrastPivot,isAdditive,foundStops,tags,revoked:false};
 });
 const hasTarget=e=>e.tags.length>0||e.foundStops.length>0;
 const isVenueOrStop=e=>e.foundStops.length>0||e.tags.some(t=>VENUE_TAGS.has(t));
 for(let i=0;i<entries.length;i++){
  const cur=entries[i];
  const prevTentative=[];
  for(let j=0;j<i;j++){
   const prev=entries[j];
   if(!prev.revoked&&prev.isTentative&&hasTarget(prev))prevTentative.push(j);
  }
  if(cur.isRetract){
   if(prevTentative.length){
    for(const j of prevTentative)entries[j].revoked=true;
   }else{
    for(let j=i-1;j>=0;j--){
     const prev=entries[j];
     if(prev.revoked||prev.isRetract)break;
     if(prev.isNeg)continue;
     if(hasTarget(prev)){prev.revoked=true;break;}
    }
   }
   continue;
  }
  if(cur.isNeg)continue;
  if(cur.isExplicitPivot){
   if(prevTentative.length){
    for(const j of prevTentative)entries[j].revoked=true;
   }
   const curVenue=isVenueOrStop(cur);
   const curMood=cur.tags.some(t=>t==='quiet'||t==='busy');
   for(let j=i-1;j>=0;j--){
    const prev=entries[j];
    if(prev.revoked||prev.isRetract||prev.isNeg)break;
    if(!hasTarget(prev))continue;
    const prevVenue=isVenueOrStop(prev);
    const prevMoodOnly=!prevVenue&&prev.tags.every(t=>t==='quiet'||t==='busy'||t==='walk'||t==='views');
    if(curVenue){
     if(prevVenue||prev.isTentative){prev.revoked=true;continue;}
     if(prevMoodOnly&&!curMood)continue;
     prev.revoked=true;
    }else if(curMood){
     if(prev.isTentative||prev.tags.some(t=>t==='quiet'||t==='busy')||prevVenue)prev.revoked=true;
    }
   }
  }else if(cur.isStillPivot){
   if(prevTentative.length){
    for(const j of prevTentative)entries[j].revoked=true;
   }
   const curVenue=isVenueOrStop(cur);
   for(let j=i-1;j>=0;j--){
    const prev=entries[j];
    if(prev.revoked||prev.isRetract||prev.isNeg)break;
    if(!hasTarget(prev))continue;
    if(prev.isTentative){prev.revoked=true;continue;}
    if(curVenue&&isVenueOrStop(prev)){prev.revoked=true;continue;}
    if((cur.tags.includes('quiet')&&prev.tags.includes('busy'))||(cur.tags.includes('busy')&&prev.tags.includes('quiet'))){prev.revoked=true;continue;}
   }
  }else if(cur.isContrastPivot||(!cur.isAdditive&&hasTarget(cur))){
   if(prevTentative.length){
    for(const j of prevTentative)entries[j].revoked=true;
   }
  }
 }
 const revokedTags=new Set();
 const activeParts=[];
 for(const e of entries){
  if(e.isRetract)continue;
  if(e.revoked){
   if(!e.isNeg){
    for(const c of e.tags)revokedTags.add(c);
   }
   continue;
  }
  if(e.isNeg){
   for(const c of e.tags)avoid.add(c);
   continue;
  }
  activeParts.push(e.part);
  for(const name of e.foundStops)if(!stops.includes(name))stops.push(name);
  for(const c of e.tags)want.add(c);
 }
 for(const c of revokedTags){
  if(!want.has(c))avoid.add(c);
 }
 if(rainCue&&!relax.has('rest')&&!avoid.has('rest'))want.add('rest');
 if(relax.has('spend')&&lastRelaxSpend>lastSpend)avoid.delete('spend');
 if(avoid.has('quiet'))relax.add('busy');
 const sReturn=sClockSafe.replace(/刚从.{1,10}(?:回来|出来)/g,'');
 const noReturnRe=/(?:(?:别|不想|不用|不必|不要|不打算|不需要|不准备|不会|先不|暂不|暂时不)(?:再|马上|先)?|不)(?:回来|回到|回去|返回|回家|回起点|回原点|回原地|回出发[点地]|回这[里儿]|返程|往返|来回|闭环|环线)|不走(?:闭环|环线)|单程|只去不回/g;
 const roundTripRe=/回来|回去|回到|回家|返程|返回|来回|往返|回这里|回这儿|回起点|回原点|回原地|回出发[点地]|闭环|环线|(?:走|绕|兜|转|逛)一圈/g;
 let lastNoRet=-1,lastRet=-1;
 for(const m of sReturn.matchAll(noReturnRe))lastNoRet=m.index;
 const maskedNoRet=sReturn.replace(noReturnRe,m=>'□'.repeat(m.length));
 for(const m of maskedNoRet.matchAll(roundTripRe))lastRet=m.index;
 const noReturn=lastNoRet>=0&&lastNoRet>lastRet;
 const roundTrip=lastRet>=0&&lastRet>lastNoRet;
 const returnLater=/(?:最后|之后|走完|逛完|吃完|玩完|然后|再|分钟后|小时后)(?:就|我们|一起|直接|原路|马上){0,3}(?:回|返)/.test(sReturn);
 const backNow=roundTrip&&!returnLater&&!stops.length&&/原路返回|立刻回|直接回|马上回|现在(?:就|想|先|要|想要)?回|累了.{0,4}回|走不动.{0,4}回|只想回|不逛了|提前回|先回去|先回起点|先回出发点|回家吧/.test(sReturn);
 if(avoid.has('busy')&&!relax.has('busy'))want.add('quiet');
 for(const item of avoid)want.delete(item);
 if(backNow)want.clear();
 const noSlow=/(?:不用|别|不要|不想)慢|快点走|走快点?|加快|赶时间/.test(sClockSafe);
 const slow=!noSlow&&/慢|悠闲|不赶|不着急/.test(sClockSafe);
 const out={minutes,roundTrip,noReturn,backNow,stops,want:[...want],avoid:[...avoid],relax:[...relax],slow,noSlow,noShop,activeText:activeParts.join('，'),revoked:[...revokedTags]};
 if(timeIssue)out.timeIssue=timeIssue;
 if(rainCue)out.rainCue=true;
 if(unverified.length)out.unverified=unverified;
 return out;
}
root.WalkIntent={parse,toSuzhouClock,extractClockBudget};if(typeof module==='object')module.exports=root.WalkIntent
})(globalThis);
