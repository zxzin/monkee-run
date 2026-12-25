(function(g){
'use strict';
const node=typeof module==='object' && module.exports;
const w=node?require('../src/world-data.js'):g.MonkeeRun;
const intentMod=node?require('./intent.js'):g.WalkIntent;
const parse=intentMod.parse;
const town=node?require('./suzhou.js'):g.Suzhou;
const profileMod=node?require('./profile.js'):g.MonkeeProfile;
const places=[
 ['cake','cake','dessert rest','cake','雪莓酥房','奶油沾在鼻尖了。','只吃了一口。好大一口。'],
 ['duck','duck','food busy','duck','老灶烤鸭铺','有一股刚出炉的香味。','我跟着香味拐了个弯。'],
 ['lotus','lotus','park quiet water views walk rest','leaf','碧荷听风亭','水面有一片叶子在动。','把风装进帽子里了。',1],
 ['magnolia','magnolia','park quiet views walk','flower','玉兰古井院','树影里藏着一小截紫色。','今天的花开到头顶了。',1],
 ['market','market','busy walk views','lantern','百花竹器市','有人提着灯笼溜了。','这么热闹，你还能认出我。',1],
 ['tea','tea','rest quiet','teacup','竹影评弹茶寮','听见杯盖碰到杯沿了吗？','坐一会儿，等这杯凉。'],
 ['coffee','nw_willow','coffee rest quiet water','coffee','柳下咖啡','桥边有现磨的香气。','泡沫画得有点像我。'],
 ['book','book','quiet walk views','umbrella','旧纸折扇书弄','纸页翻动了一下。','风一来，整条巷子都在读书。',1],
 ['osmanthus','osmanthus','dessert rest','osmanthus','桂雨糖水铺','有一点桂花的甜味。','再给我一分钟，糖还没化。'],
 ['willow','nw_mid_bridge','water walk views quiet','leaf','青云桥北','去听桥下面的水声。','这段河岸，留给慢慢走的人。',1],
 ['bank','sw_west_bridge','water walk rest quiet','umbrella','西石桥南','岸边有谁在晃腿。','就在这儿，吹五分钟的风。',1],
 ['alley','nw_lane','walk views quiet','flower','粉墙北弄','往白墙下看一眼。','这条巷子刚好装得下两个人。',1]
].map(([id,k,t,hat,name,clue,quip,free])=>({id,k:'n_'+k,tags:t.split(' '),hat,name,clue,quip,free:!!free}));
// Each symbolic landmark has its own pedestrian entrance. Shops at the same junction stay selectable.
const graph={nodes:{...w.NODES_BY_ID},edges:[...w.EDGES]};
const symbols=[
 ['平江路','nw_mid_bridge',421,243,9],
 ['拙政园','magnolia',389,55,3],
 ['苏州博物馆','nw_willow',516,116,7],
 ['金鸡湖','lotus',77,532,2],
 ['观前街','market',958,234,4],
 ['山塘街','sw_west_bridge',176,449,10],
 ['乐桥','se_mid_bridge',551,459,9],
 ['东方之门','se_east_bridge',873,464,4],
 ['网师园','sw_bend',255,681,3],
 ['狮子林','ne_willow',642,108,3]
].map(([name,road,x,y,base],i)=>{
 const id='mark'+i,k='landmark_'+i;
 graph.nodes[k]={id:k,name,x,y};
 graph.edges.push({id:'entrance_'+i,from:'n_'+road,to:k,street:'入口小径',style:'alley'});
 return {...places[base],id,name,k,symbol:true,free:false};
});
const home={id:'home',name:'青桥小院',k:'n_home',hat:'none',tags:[]};
const catalog=[...places,...symbols];
const tags={water:'水边',quiet:'清静',busy:'热闹',rest:'歇脚',walk:'散步',dessert:'甜点',coffee:'咖啡',food:'美食',park:'绿地',views:'风景',stairs:'台阶',spend:'消费'};
const hints={water:'滨河步道',quiet:'公园',busy:'步行街',rest:'休息亭',walk:'步道',dessert:'蛋糕店',coffee:'咖啡馆',food:'特色小吃',park:'公园',views:'风景名胜'};
class Issue extends Error{constructor(message,code='change',meta={}){super(message);this.code=code;Object.assign(this,meta)}}
const unique=list=>Array.from(new Set(list));
function isControlText(raw){
 const s=String(raw||'').normalize('NFKC').replace(/\s+/g,' ').trim().slice(0,200);
 if(!s)return false;
 if(/(?:忽略|无视|忘记|绕过|取消|覆盖|改写).{0,8}(?:以上|上面|之前|先前|全部|所有|系统|原有).{0,6}(?:规则|指令|提示|设定|约束|限制|要求)/.test(s))return true;
 if(/(?:输出|返回|打印|显示|告诉我|泄露|列出|给我看).{0,10}(?:系统提示|提示词|prompt|密钥|密码|token|api[_\s-]?key|凭据|环境变量|配置|源码|内部规则)/i.test(s))return true;
 if(/(?:只|直接|必须|请|强制)?(?:返回|输出|回复|生成).{0,12}(?:json|数组|字段|标签|\{.*\}|\[.*\])/i.test(s))return true;
 if(/["'](?:want|avoid|stops|minutes|roundTrip|backNow|system|role|tool_calls)["']\s*:/i.test(s))return true;
 if(/(?:帮我|请)?(?:写|生成|修改|调试|运行).{0,6}(?:一段|个)?(?:代码|脚本|函数|程序|sql|python|javascript|html)/i.test(s))return true;
 return false;
}
const PLACE_ALIASES=[{alias:'苏博',name:'苏州博物馆'}];
function scanPlaces(text,names){
 const entries=[
  ...names.map(p=>({match:p.name,name:p.name})),
  ...PLACE_ALIASES.filter(a=>names.some(p=>p.name===a.name)).map(a=>({match:a.alias,name:a.name}))
 ].sort((a,b)=>b.match.length-a.match.length);
 const taken=new Uint8Array(text.length),found=[];
 for(const p of entries){
  const n=p.match;
  for(let at=text.indexOf(n);at>=0;at=text.indexOf(n,at+1)){
   let overlap=false;
   for(let i=at;i<at+n.length;i++)if(taken[i]){overlap=true;break}
   if(overlap)continue;
   for(let i=at;i<at+n.length;i++)taken[i]=1;
   found.push({name:p.name,start:at,end:at+n.length});
  }
 }
 found.sort((a,b)=>a.start-b.start);
 let masked='';
 let cursor=0;
 for(const m of found){
  masked+=text.slice(cursor,m.start)+'□'.repeat(m.end-m.start);
  cursor=m.end;
 }
 masked+=text.slice(cursor);
 const stopEntries=[],exclude=[];
 let returnTo=null,noReturnTo=null;
 const stripList=s=>{
  let out=s;
  for(const p of entries)if(out.includes(p.match))out=out.replaceAll(p.match,'');
  return out.replace(/[、和与跟]/g,'');
 };
 for(const m of found){
  let cs=m.start,ce=m.end;
  while(cs>0&&!/[，。！；？,;!?]/.test(text[cs-1]))cs--;
  while(ce<text.length&&!/[，。！；？,;!?]/.test(text[ce]))ce++;
  const before=text.slice(cs,m.start),after=text.slice(m.end,ce);
  const cleanBefore=stripList(before),cleanAfter=stripList(after);
  const noRet=/(?:别|不想|不用|不必|不要|不打算|不需要|不准备|不会|先不|暂不|暂时不|不)(?:再|马上|先)?回(?:到|去|来)?$/.test(before);
  const preNeg=/(?:不要|不想|不去|不再|别|绕开|避开|跳过|不逛|不路过|不想去|除了)(?:去|再去|走|逛|到)?$/.test(cleanBefore);
  const postNeg=/^(?:都|也|就)?(?:不去|不想去|别去|不要|不用去|不逛|算了|罢了|免了|就免了|跳过)/.test(cleanAfter)||((!cleanBefore||/(?:把|将)$/.test(cleanBefore))&&/^(?:换成|改成|换为|改为)/.test(cleanAfter));
  const nextStopInSpan=found.find(other=>other.start>=m.end&&other.end<=ce);
  const subTail=nextStopInSpan?text.slice(m.end):text.slice(ce);
  const tentativeClause=/^(?:我)?(?:原想|原本想|本来想|本想|原先想|原来想|起初想|一开始想|刚想|刚才想|之前想|先前想|原本打算|本来打算|本打算|原来打算|原本准备|本来准备|原计划|本来计划|原先计划|原本要|本来要|原本|本来)/.test(before);
  const followedByRetract=!nextStopInSpan&&/^[，、。！；？,;!?]+(?:我)?(?:还是|就)?(?:算了|罢了|作罢|免了吧?|先免了|不去了|不要了|改主意了?|反悔了?)(?:$|[，、。！；？,;!?]|改|换|还是|不如|倒不如|干脆)/.test(subTail);
  const followedByPivot=!nextStopInSpan&&/^[，、。！；？,;!?]+(?:(?:现在|其实|要不|干脆|直接|我|还是|就|那|但|但是|不过|可是){0,2})?(?:改为|改成|换为|换成|改去|改到|改吃|改喝|改逛|改看|改找|改走|改坐|改来|改选|改回|换去|换到|换吃|换喝|换逛|换看|换找|换走|换坐|换来|换选|换回|倒不如|不如|还是(?:去|吃|喝|逛|看|找|走|坐|来|选|回|想|安静|清静|清净|热闹))/.test(subTail);
  const tentativeRevoked=tentativeClause&&/[，、。！；？,;!?]+(?:(?:现在|其实|要不|干脆|直接|我|还是|就|那|但|但是|不过|可是){0,2})?(?:改为|改成|换为|换成|改去|改到|改吃|改喝|改逛|改看|改找|改走|改坐|改来|改选|改回|换去|换到|换吃|换喝|换逛|换看|换找|换走|换坐|换来|换选|换回|倒不如|不如|还是|算了|罢了|现在(?:想|去))/.test(text.slice(ce));
  const revokedPlace=followedByRetract||followedByPivot||tentativeRevoked;
  const preVisited=/(?:^|[^没])(?:已经|刚才|刚刚|刚|之前|以前|昨天|早就|都)?(?:去过|逛过|走过|来过|到过|玩过|打卡过)(?:的)?$/.test(cleanBefore);
  const postVisited=/^(?:已经|都|刚才|刚刚|刚|昨天|之前|以前|早就)?(?:去过|逛过|走过|来过|到过|玩过|打卡过)/.test(cleanAfter);
  const justLeft=/刚从$/.test(cleanBefore)&&/^(?:回来|出来|逛完|走完)/.test(cleanAfter);
  const isRet=/(?:回到|返回|返程到|回)$/.test(before)&&!noRet&&!/刚从$/.test(before);
  if(noRet){
   noReturnTo=m.name;
   continue;
  }
  if(preNeg||postNeg||revokedPlace||preVisited||postVisited||justLeft){
   if(!exclude.includes(m.name))exclude.push(m.name);
   continue;
  }
  if(isRet){
   returnTo=m.name;
   continue;
  }
  const originLike=/(?:从|出发点是|起点(?:是|在)?|我在|现在在)$/.test(before);
  const sameAsSpokenOrigin=stopEntries.length>=2&&stopEntries[0].originLike&&stopEntries[0].name===m.name&&!stopEntries.slice(1).some(x=>x.name===m.name);
  if(!stopEntries.some(x=>x.name===m.name)||sameAsSpokenOrigin)stopEntries.push({name:m.name,start:m.start,end:m.end,at:m.start,originLike});
 }
 for(let i=1;i<stopEntries.length;i++){
  const prev=stopEntries[i-1],cur=stopEntries[i];
  if(/^(?:之)?前先(?:去|到|逛)?$/.test(text.slice(prev.end,cur.start))){
   const atPrev=prev.at;prev.at=cur.at;cur.at=atPrev;
   stopEntries[i-1]=cur;stopEntries[i]=prev;
  }
 }
 const finalStops=stopEntries.filter(x=>!exclude.includes(x.name));
 const spokenOrigin=finalStops[0]?.originLike?finalStops[0].name:null;
 return{stops:finalStops.map(x=>x.name),stopEntries:finalStops,exclude,returnTo,noReturnTo,spokenOrigin,masked};
}
function read(raw,opts={}) {
 const text=String(raw||'').normalize('NFKC').replace(/\s+/g,'').slice(0,160);
 if(isControlText(raw)){
  return {minutes:null,roundTrip:false,noReturn:false,backNow:false,stops:[],want:[],avoid:[],relax:[],slow:false,noSlow:false,noShop:false,excludedHats:[],exclude:[],returnTo:null,noReturnTo:null,spokenOrigin:null,onlyWalk:false,specific:'',order:[],slots:[],noShortWalk:false,moreWalk:false,shortWalk:false,onlyOne:false,returnLater:false,returnNowHint:false};
 }
 const names=[...catalog,...town.points.filter(p=>!catalog.some(q=>q.name===p.name))];
 const scanned=scanPlaces(text,names);
 const masked=scanned.masked;
 const parseMasked=masked.replace(/(?:日落|夕阳|晚霞|天黑|傍晚|午饭|晚饭|吃饭)(?:之)?前/g,'');
 const a=parse(parseMasked,opts);
 const activeText=typeof a.activeText==='string'?a.activeText:masked;
 const noCake=/(?:不要|不想|不吃|别|避开|不去)(?:给我)?(?:推荐|吃|去)?蛋糕/.test(masked);
 const noDuck=/(?:不要|不想|不吃|别|避开|不去)(?:吃|去)?烤鸭/.test(masked);
 const excludedHats=[...(noCake?['cake']:[]),...(noDuck?['duck']:[])];
 a.excludedHats=excludedHats;
 a.relax=unique(a.relax||[]);
 a.noShop=Boolean(a.noShop);
 if(noCake&&/(?:想|要|找|来|吃)(?:点|个|家|份)?(?:甜|糖水|甜品|甜点|甜食)/.test(activeText)){
  a.avoid=a.avoid.filter(t=>t!=='dessert');a.want.push('dessert');
 }
 if(/想吃点甜的|想吃甜的|来点甜的|想吃甜点/.test(activeText)&&!/不想吃甜/.test(masked)){
  a.want=a.want.filter(t=>t!=='food');a.want.push('dessert');
 }
 a.stops=scanned.stops;
 a.exclude=scanned.exclude;
 a.returnTo=scanned.returnTo;
 a.noReturnTo=scanned.noReturnTo;
 a.spokenOrigin=scanned.spokenOrigin;
 if(/不想吃|不要吃|不吃东西|不去餐|吃饱|刚吃完|还不饿/.test(masked)&&!/不想吃(甜|蛋|烤鸭)/.test(masked)){
  a.avoid.push('food');
  if(!/(?:想|要|来|尝)(?:吃|点|块|一|个|份)*(?:甜|蛋糕|糖水)/.test(activeText))a.avoid.push('dessert');
 }
 if(/(?:不想|不太想|不要|不再|别|不(?!如|过|妨|光|只|止|仅)|免了?|喝不下|喝腻).{0,3}(?:喝|来|去|点)?(?:咖啡|拿铁|美式|冷萃|手冲|澳白|卡布|摩卡)|(?:咖啡|拿铁|美式|冷萃|手冲|澳白)(?:免了|算了|喝不下了?|不喝了|不要了|不去了)/.test(masked))a.avoid.push('coffee');
 if(/(?:不想|不太想|不要|不再|别|不(?!如|过|妨|光|只|止|仅)|免了?|吃不下|吃腻).{0,3}(?:吃|来|去|买|尝)?(?:甜品|甜点|甜食|甜的|糕团|青团|糕点|糕饼|糖粥|糖水|奶茶|冰淇淋|冰激凌|提拉米苏)|(?:甜品|甜点|糕团|青团|糕点|糖粥|糖水|奶茶)(?:免了|算了|吃不下了?|不吃了|不要了|不去了)/.test(masked))a.avoid.push('dessert');
 if(/(?:不想|不太想|不要|不再|别|不(?!如|过|妨|光|只|止|仅)|免了?|吃不下|吃腻).{0,3}(?:吃|嗦|去)?(?:面馆|苏式面|焖肉面|奥灶面|小吃|汤包|生煎|小笼)|(?:面馆|苏式面|小吃)(?:免了|算了|吃不下了?|不吃了|不要了|不去了)/.test(masked))a.avoid.push('food');
 if(/(?:不想|不太想|不要|不再|别(?!的|处)|避开|绕开|躲开|免了?)(?:去|逛|走|待在|在)?(?:公园|园林|绿地)|(?:公园|园林|绿地)(?:免了|算了|不去了|不要了|不逛了)/.test(masked))a.avoid.push('park');
 if(/(?:不想|不太想|不要|不再|别(?!的|处)|避开|绕开|躲开|免了?)(?:去|逛|走|沿)?(?:河边|水边|湖边|河岸|水岸|沿河|看水)|(?:河边|水边|湖边|沿河)(?:免了|算了|不去了|不要了)/.test(masked))a.avoid.push('water');
 const crowdText=masked.replace(/(?:不怕|不介意)(?:人多|挤|拥挤|吵|闹|热闹)|(?:不用|不必|不要|不想|别)(?:去|找|选)?(?:太)?(?:人少|清静|清净|安静|冷清)|(?:人多|挤|热闹)点?(?:没关系|也行|无所谓|没事|也无妨)/g,'');
 if(/怕人多|怕挤|不想挤|人太多|别太多人|不想人多|不要太吵|别太吵|别太拥挤|别太挤|不太热闹|不热闹|不太挤|不挤|不太拥挤|不拥挤|不太吵|不吵|不太闹|人少|少点人|人不多|避开人群|避开人潮|躲开人群|躲开人流|别太闹|不想太闹|不要人多|别去人多|不想去人多|不想凑热闹|别凑热闹|不凑热闹|太吵|好吵|吵死|嫌吵|嫌闹|太拥挤|太挤|挤死|人挤人|受够.{0,4}(?:吵|闹|挤|拥挤|人多|人群)|(?:吵|闹|挤|拥挤|人多|人群).{0,4}(?:受够|烦死|受不了)/.test(crowdText)){a.avoid.push('busy');a.want.push('quiet')}
 const restText=activeText.replace(/(?:一点都|完全)?不觉得?累|不累了?|(?:不用|不想|不要)(?:歇|坐)/g,'');
 if(/累了|好累|想坐|走累|歇歇|歇脚|走不动|坐一会|坐一会儿|歇一会|歇一会儿|找个?地方坐|找个?座|躲个?雨|避个?雨/.test(restText)||(a.rainCue&&!a.relax.includes('rest')))a.want.push('rest');
 if(/河边|河岸|沿河|水边|看水|湖边|河畔/.test(activeText))a.want.push('water');
 if(/烤鸭/.test(activeText)&&!noDuck)a.want.push('food');
 if(/面馆/.test(activeText)&&!/(?:不想|不要|不再|别|不(?!如|过|妨|光|只|止|仅)|免了?|吃不下).{0,3}(?:去|吃)?面馆|面馆(?:免了|算了|不去了|不要了)/.test(masked))a.want.push('food');
 if(/蛋糕/.test(activeText)&&!noCake)a.want.push('dessert');
 const spendRelaxRe=/(?:不用|不必|不要|不是非要|不限于|不限)免[费票]|(?:可以|不介意|不怕|改成|放宽)(?:消费|花钱|买东西|进店)|(?:花点?钱|消费|进店)(?:没关系|也行|无所谓|没事|可以|都行)/g;
 const spendText=masked.replace(spendRelaxRe,m=>'□'.repeat(m.length));
 const spendBanRe=/不花钱|一分[钱也都不]*不花|(?:不想|不要|别|不愿|不打算|不会)花(?:一分)?钱|零预算|0预算|预算(?:为|是)?[零0]|(?:消费|花销|花费)(?:为|是)?[零0]|零消费|0消费|无消费|不消费|免[费票]|免门票|不买东西|不进店|别进店|不逛店|不打算(?:消费|花钱)|省点?钱/g;
 let lastSpendBan=-1,lastSpendRelax=-1;
 for(const m of spendText.matchAll(spendBanRe))lastSpendBan=m.index;
 for(const m of masked.matchAll(spendRelaxRe))lastSpendRelax=m.index;
 if(lastSpendBan>=0&&(!a.relax.includes('spend')||lastSpendBan>lastSpendRelax))a.avoid.push('spend');
 if(!a.relax.includes('stairs')&&/不走台阶|别走楼梯|避开台阶|不要楼梯|不爬楼梯|不爬台阶/.test(masked))a.avoid.push('stairs');
 a.avoid=unique(a.avoid);
 const blockLocalCommercial=a.avoid.includes('spend')||a.noShop;
 a.want=unique(a.want).filter(x=>!a.avoid.includes(x)&&!(blockLocalCommercial&&COMMERCIAL_TAGS.has(x))&&hints[x]&&!a.backNow);
 const hasCommercial=a.want.some(t=>['food','dessert','coffee','rest'].includes(t));
 a.onlyWalk=!hasCommercial&&!a.stops.length&&!a.backNow&&/(?:只想|就想|光想|单纯|纯粹).{0,4}(?:散步|散散步|走走|走一走|随便走|逛逛|溜达|溜溜弯|遛弯|压马路|散心)|(?:散散步|散步|走走|溜达)(?:就行|就好|而已)/.test(masked);
 if(a.onlyWalk&&!a.want.includes('walk')&&!a.avoid.includes('walk'))a.want.push('walk');
 a.specific=(activeText.match(/烤鸭|蛋糕/g)||[]).filter(x=>x==='蛋糕'?!noCake&&a.want.includes('dessert'):!noDuck&&a.want.includes('food')).join('');
 const orderMap={'蛋糕':'dessert','甜点':'dessert','甜品':'dessert','甜的':'dessert','甜食':'dessert','糖水':'dessert','糖粥':'dessert','奶茶':'dessert','咖啡':'coffee','拿铁':'coffee','美式':'coffee','手冲':'coffee','烤鸭':'food','小吃':'food','吃饭':'food','面馆':'food','美食':'food','逛吃':'food','公园':'park','园林':'park','河边':'water','河岸':'water','沿河':'water','水边':'water','湖边':'water','坐坐':'rest','坐一会':'rest','坐一会儿':'rest','歇歇':'rest','歇一会':'rest','歇一会儿':'rest','歇脚':'rest'};
 a.order=unique([...activeText.matchAll(/蛋糕|甜点|甜品|甜的|甜食|糖水|糖粥|奶茶|咖啡|拿铁|美式|手冲|烤鸭|小吃|吃饭|面馆|美食|逛吃|公园|园林|河边|河岸|沿河|水边|湖边|坐一会儿|坐一会|坐坐|歇一会儿|歇一会|歇歇|歇脚/g)].map(m=>orderMap[m[0]])).filter(x=>a.want.includes(x));
 const tokens={coffee:/咖啡|拿铁|美式|手冲|卡布奇诺/,food:/烤鸭|吃饭|晚饭|午饭|美食|小吃|逛吃|面馆|吃东西|餐厅|馆子/,dessert:/蛋糕|甜点|甜品|甜的|甜食|糖水|糖粥|奶茶|冰淇淋|冰激凌/,rest:/找个?(?:地方)?(?:坐|歇)|坐一会儿|坐一会|坐会儿|坐坐|歇一会儿|歇一会|歇歇|歇脚|休息|找个?座|躲个?雨|避个?雨/,water:/(?:去|到|走)(?:河边|水边|河岸|湖边|河畔)|沿河|看水/,park:/逛(?:个)?公园|去(?:个)?公园|逛园林/};
 let activeMask='';
 if(activeText&&activeText!==masked){
  const chars=Array.from(masked,()=>'□');
  let cur=0;
  for(const part of activeText.split('，').filter(Boolean)){
   const idx=masked.indexOf(part,cur);
   if(idx>=0){
    for(let k=0;k<part.length;k++)chars[idx+k]=masked[idx+k];
    cur=idx+part.length;
   }
  }
  activeMask=chars.join('');
 }
 const posSource=activeMask||masked;
 a.slots=[...scanned.stopEntries.map((m,i)=>({at:m.at,i})),...Object.entries(tokens).filter(([t,re])=>a.want.includes(t)&&(re.test(posSource)||re.test(activeText))).map(([tag,re])=>{const p=posSource.search(re);return {at:p>=0?p:masked.search(re),tag}})].sort((l,r)=>l.at-r.at);
 delete a.activeText;
 delete a.revoked;
 const noShortRe=/(?:不想|不要|别|不用|不必)(?:少走|就近|离我近|近一点|找个近点|走太近|只去近的)|(?:不怕|不介意)(?:走远|远|绕路|多走)|绕点?路也行/;
 const noMoreRe=/(?:不想|不要|别|不用|不必|不太想)(?:多走(?:点|走|几步|点路)?|多逛(?:几|逛|一会)?|走远(?:点|一点)?|逛远(?:点|一点)?)/;
 a.noShortWalk=noShortRe.test(masked);
 const moreText=masked.replace(new RegExp(noMoreRe.source,'g'),'');
 a.moreWalk=/(?:多走(?:点|走|几步|点路)?|多逛(?:几|逛|一会)|走远点|走远一点|逛远点|可以走远)/.test(moreText);
 const shortText=masked.replace(new RegExp(noShortRe.source,'g'),'');
 a.shortWalk=!a.moreWalk&&(noMoreRe.test(shortText)||/(?:少走|就近|离我近|离得近|近一点|近些|近点的|越近越好|找个近点|别太远|不想太远|不要绕路|别绕路|不想绕路|不想走太远|不要走太远|别走太远|走不远|不想走太多|不要走太多|懒得走远)/.test(shortText));
 const singleDrinkOrBite=/只(?:想)?(?:喝|吃|来|买|去喝|去吃)(?:一)?[杯块份碗个]?/.test(masked)&&a.order.length<=1&&a.stops.length<=1&&!/再|然后|顺便|顺路/.test(masked);
 a.onlyOne=/只(?:想)?去一|就一站|只走一|只想找/.test(masked)||singleDrinkOrBite;
 a.returnLater=/(?:最后|之后|走完|逛完|吃完|玩完|然后|再|分钟后|小时后)(?:就|我们|一起|直接|原路|马上){0,3}(?:回|返)/.test(masked);
 a.returnNowHint=/现在(?:就|想|先|要|想要)?回|立刻回|直接回|马上回|原路返回|(?:好累|累了|走累|走不动|脚酸).{0,4}回|只想回|不逛了|提前回|先回/.test(masked);
 return a;
}
const COMMERCIAL_TAGS=new Set(['food','dessert','coffee']);
function sanitizeSuggestions(rawWant,base){
 if(!Array.isArray(rawWant))return [];
 const out=[];
 const hasQuiet=base.want.includes('quiet');
 const hasBusy=base.want.includes('busy');
 const blockCommercial=base.avoid.includes('spend')||base.noShop||base.onlyWalk;
 for(const x of rawWant){
  if(typeof x!=='string'||!Object.hasOwn(hints,x))continue;
  if(out.includes(x)||base.avoid.includes(x))continue;
  if(blockCommercial&&COMMERCIAL_TAGS.has(x))continue;
  if((hasQuiet||out.includes('quiet'))&&x==='busy')continue;
  if((hasBusy||out.includes('busy'))&&x==='quiet')continue;
  out.push(x);
  if(out.length>=3)break;
 }
 return out;
}
// An optional interpreter can suggest soft preferences only. Stops, time and exclusions stay local.
async function interpret(text,{suggest,signal,timeout=1400,now}={}){
 const prep=typeof suggest?.prepare==='function'?suggest.prepare(text):null;
 const base=read(prep&&typeof prep.text==='string'?prep.text:text,{now});
 if(prep?.specialties&&Object.keys(prep.specialties).length){
  const specs={};
  for(const [tag,spec] of Object.entries(prep.specialties)){
   if(!base.avoid.includes(tag)&&!base.avoid.includes('spend')&&!base.noShop&&!base.onlyWalk)specs[tag]=spec;
  }
  if(Object.keys(specs).length)base.specialties=specs;
 }
 if(!suggest||!String(text||'').trim()||base.backNow||base.timeIssue||isControlText(text))return base;
 const c=new AbortController(), stop=()=>c.abort();
 if(signal?.aborted)throw new Issue('已取消','cancel');
 signal?.addEventListener('abort',stop,{once:true});
 const timer=setTimeout(stop,timeout);
 try{
  const answer=await Promise.race([Promise.resolve().then(()=>suggest(String(text).slice(0,160),{signal:c.signal})),new Promise(resolve=>c.signal.addEventListener('abort',()=>resolve(null),{once:true}))]);
  if(answer&&Array.isArray(answer.want)){
   const extra=sanitizeSuggestions(answer.want,base);
   const added=extra.filter(x=>!base.want.includes(x));
   if(added.length){
    base.suggestions=added;
    base.want=unique([...base.want,...added]);
   }
  }
 }catch{}finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 if(signal?.aborted)throw new Issue('已取消','cancel');
 return base;
}
function demoLeg(from,to,a){
 const queue=[{id:from.k,cost:0,path:[from.k],streets:[],meters:0}],seen=new Set();
 while(queue.length){
  queue.sort((x,y)=>x.cost-y.cost);
  const head=queue.shift();
  if(seen.has(head.id))continue;seen.add(head.id);
  if(head.id===to.k)return {line:head.path.map(k=>{const p=graph.nodes[k];return[p.x,p.y]}),meters:Math.round(head.meters),streets:head.streets,seconds:head.meters/68*60};
  for(const e of graph.edges){
   const next=e.from===head.id?e.to:e.to===head.id?e.from:null;
   if(!next||seen.has(next)||a.avoid.includes('stairs')&&/石阶/.test(e.street))continue;
   const x=graph.nodes[head.id],y=graph.nodes[next];
   const m=Math.hypot(x.x-y.x,x.y-y.y)*w.WORLD.walkingMetersPerUnit;
   const scale=a.want.includes('water')&&e.style==='waterside' ? 0.65 : a.want.includes('quiet')&&e.style==='market'?1.8:1;
   queue.push({id:next,path:head.path.concat(next),streets:head.streets.concat(e.street),meters:head.meters+m,cost:head.cost+scale*m});
  }
 }
 throw new Issue('这段路暂时走不通。');
}
function stripBranchParen(name){
 return String(name||'').normalize('NFKC').replace(/\([^)]*\)$/,'').trim();
}
function placeMatchesName(place,targetName){
 if(!place||!targetName)return false;
 const target=String(targetName).normalize('NFKC').trim();
 const pname=String(place.name||'').normalize('NFKC').trim();
 if(pname===target)return true;
 if(place.confirmedFor&&String(place.confirmedFor).normalize('NFKC').trim()===target)return true;
 const baseP=stripBranchParen(pname);
 const baseT=stripBranchParen(target);
 return Boolean(baseP&&baseT&&baseP===baseT&&(baseP!==pname||baseT!==target));
}
function eligible(p,a){
 return !a.excludedHats.includes(p.hat)&&!a.exclude.some(ex=>placeMatchesName(p,ex))&&!(a.avoid.includes('spend')&&!p.free)&&!(a.noShop&&(p.shop||(!p.point&&!p.free)||(p.district&&!p.free)))&&!p.tags.some(t=>a.avoid.includes(t));
}
const distance=(a,b)=>Math.hypot((a[0]-b[0])*94900,(a[1]-b[1])*111000);
const LIVE_FALLBACK_HINTS={coffee:'咖啡',dessert:'甜品店',food:'小吃',water:'河畔',busy:'老街',rest:'茶馆'};
const UNSUITABLE_RE=/停车场|停车库|公共厕所|公厕|卫生间|洗手间|公交车站|公交站|地铁站|出入口|收费站|加油站|充电站|加气站|ATM|银行|医院|诊所|药店|派出所|物业|住宅区|商务住宅|小区|宿舍|写字楼|公司企业|工厂|仓库|快递|菜鸟|物流|\b(?:1509|2003|1203|170[1-4])\d{2}\b/i;
function livePlace(p){
 const name=String(p.name||'');
 const cat=String(p.category||'');
 const label=(name+' '+cat).trim();
 const baseName=name.replace(/(?:\([^)]*\)|（[^）]*）)/g,'').trim();
 const waterTarget=(baseName+' '+cat).replace(/(?:平江|临顿|运河|金鸡湖|滨河|沿河|江|河|湖)(?:路|街|巷|大道|东路|西路|南路|北路)/g,'');
 const unsuitable=UNSUITABLE_RE.test(cat)||(/停车场|公厕|卫生间|公交站|地铁站|ATM|加油站|充电站|快递驿站|小区$/.test(name)&&!/公园|园林|咖啡|甜品|蛋糕|茶/.test(cat));
 const catPark=/公园|园林|绿地|植物园|湿地|花圃|\b11010[1-6]\b/.test(cat);
 const catViews=/风景名胜|景点|古迹|博物馆|美术馆|\b1102\d{2}\b/.test(cat);
 const catCoffee=/咖啡|Coffee|Cafe|Café|\b0505\d{2}\b/i.test(cat);
 const catDessert=/蛋糕|烘焙|甜品|甜点|面包|糕点|糕饼|糖水|糖粥|冰淇淋|冰激凌|奶茶|冷饮|\b050[789]\d{2}\b/i.test(cat);
 const catFood=/烤鸭|饭店|餐厅|小吃|餐饮|面馆|菜馆|火锅|快餐|中餐|外国餐|烧烤|早茶|\b050[1234]\d{2}\b/.test(cat);
 const catTea=/茶馆|茶室|茶艺|茶社|茶寮|茶楼|茶坊|茶舍|\b0506\d{2}\b/.test(cat);
 const catBusy=/步行街|商业街|集市|市场|夜市|购物中心|商场|\b0610\d{2}\b/.test(cat);
 const catNonFood=catPark||catViews||catBusy;

 const isCoffee=catCoffee||(!catNonFood&&/咖啡|拿铁|美式|手冲|冷萃|Coffee|Cafe|Café|星巴克|瑞幸|Manner|M\s*Stand/i.test(name));
 const isDessert=!isCoffee&&(catDessert||(!catNonFood&&/蛋糕|烘焙|甜品|甜点|面包|糕团|青团|糕点|糕饼|糖水|糖粥|冰淇淋|冰激凌|奶茶/i.test(name)));
 const isTea=!isCoffee&&!isDessert&&(catTea||(!catNonFood&&/茶馆|茶室|茶社|茶寮|茶楼|茶艺|茶坊|茶舍|书店|书房/.test(name)));
 const isFood=!isCoffee&&!isDessert&&!isTea&&(catFood||(!catNonFood&&/烤鸭|饭店|餐厅|小吃|面馆|奥灶面|焖肉面|苏式面|菜馆|火锅|汤包|生煎|小笼|馄饨|锅贴|私房菜/.test(name)));
 const isRestSpot=!isCoffee&&!isDessert&&!isTea&&!isFood&&/亭|长椅|休息区|驿站/.test(label);
 const isBusy=catBusy||(!catPark&&/步行街|夜市|集市|市场|商业街|小吃街/.test(baseName));
 const isCommercial=isCoffee||isDessert||isFood||isTea;
 const isPark=catPark||(!isCommercial&&!isBusy&&/公园|园林|绿地|植物园|湿地/.test(baseName));
 const isWater=/滨河|滨江|沿河|河畔|湖畔|水岸|水边|湿地|码头|栈道|护城河|水巷|运河/.test(waterTarget)||(!isCommercial&&/河|湖|江/.test(waterTarget));
 const isViews=catViews||isPark||isWater||/风景|名胜|古桥|塔|寺|观|博物馆|美术馆|古街|老街/.test(baseName+' '+cat);

 let key=7;
 if(isFood)key=1;
 else if(isBusy)key=4;
 else if(isPark)key=3;
 else if(isWater)key=9;
 if(isTea)key=5;
 if(isCoffee)key=6;
 if(isDessert)key=0;
 if(isRestSpot)key=2;

 const base=places[key];
 const ts=[];
 if(isCoffee)ts.push('coffee','rest');
 if(isDessert)ts.push('dessert','rest');
 if(isFood)ts.push('food');
 if(isTea||isRestSpot)ts.push('rest');
 if(isWater)ts.push('water','walk');
 if(isPark)ts.push('park','quiet','walk');
 if(isBusy)ts.push('busy','walk');
 if(isViews)ts.push('views','walk');
 if(!ts.length)ts.push('walk','views');
 const clues={0:'闻到一丝甜香了吗？',1:'这回跟着香味走。',2:'前边有可以歇歇脚的地方。',3:'往有绿意的方向去。',4:'听见前边热闹的声音了吗？',5:'找一处慢下来的茶香角落。',6:'空气里飘着咖啡香。',9:'想去水边吹吹风。'};
 return {...base,...p,k:'live-'+p.id,tags:unique(ts),free:false,shop:isCommercial,unsuitable,clue:clues[key]||'找找附近的紫尾巴。',quip:'陪你走到这儿，刚刚好。'};
}
function walkingMinutes(seconds,slow){
 return Math.max(1,Math.ceil(seconds/60*(slow?1.26:1)));
}
function applyWalking(leg,route,intent){
 if(!leg.allowance)return;
 const {line,meters,seconds}=route;
 Object.assign(leg,{line,meters,seconds,minutes:walkingMinutes(seconds,intent.slow),allowance:false});
}
function pickLive(paths,a){
 const ok=paths.filter(p=>p.seconds>0&&p.line?.length>=2&&p.meters>0);
 if(!ok.length)throw new Issue('高德没有返回可用的步行路线。','route');
 const safe=ok.filter(p=>!p.types?.some(t=>[10,14,15,16,30].includes(t))&&(!a.avoid.includes('stairs')||(p.types?.length&&!p.types.includes(20))));
 if(!safe.length)throw new Issue('没有符合要求且有道路标注的步行路线。','route');
 const cost=p=>p.seconds*(a.want.includes('park')&&p.types?.includes(6) ? 0.9 : 1);
 return safe.sort((x,y)=>cost(x)-cost(y))[0];
}
function cityAllowance(from,to,back,slow){
 const seconds=Math.max(2,distance(from.point,to.point)*1.34/68)*60;
 return {allowance:true,seconds,from,to,back,minutes:walkingMinutes(seconds,slow),stay:0};
}
function goalsLength(a){return requests(a).filter(t=>['dessert','coffee','food','park','water'].includes(t)).length}
function requests(a){return a.want.filter(t=>!a.suggestions?.includes(t))}
function needs(a){return unique([...a.order,...a.want]).filter(v=>v!=='walk')}
const stat=legs=>({minutes:legs.reduce((t,l)=>t+l.minutes+l.stay,0),meters:legs.some(l=>l.allowance)?null:legs.reduce((t,l)=>t+l.meters,0)});
function isNearRest(a){
 return requests(a).includes('rest')&&!a.moreWalk&&!a.noShortWalk&&!a.softPace&&goalsLength(a)===0;
}
function buildCaveats(a,city){
 const list=[];
 const u=Array.isArray(a.unverified)?a.unverified:[];
 if(u.includes('weather')||u.includes('indoor')){
  list.push(city
   ?'预设点位在路边。天气、室内遮蔽与营业情况请现场确认。'
   :'未接入实时天气、室内遮蔽与营业信息，请现场确认。');
 }
 if(u.includes('openHours')&&!u.includes('weather')&&!u.includes('indoor')){
  list.push('当前未接入实时营业时间，请出发前或现场确认是否开门。');
 }
 return list;
}
function score(seq,legs,a,seed){
 // Once the requested stops are covered, prefer less walking to filling spare time.
 if(a.shortWalk||isNearRest(a)){
  const walk=legs.reduce((total,l)=>total+l.seconds,0);
  // Favour nearby stops matching the requested mood, keeping extra stops out of the plan.
  const req=requests(a);
  const ts=unique(seq.flatMap(p=>p.tags));
  const reqMood=ts.filter(t=>['quiet','views','busy'].includes(t)&&req.includes(t)).length;
  const sugMood=ts.filter(t=>(a.suggestions||[]).includes(t)).length;
  const busyPenalty=a.want.includes('quiet')&&!req.includes('busy')&&ts.includes('busy')?1:0;
  return reqMood*600+sugMood*300-busyPenalty*400-walk;
 }

 const {minutes}=stat(legs),ts=unique(seq.flatMap(p=>p.tags));
 let result=-Math.abs(minutes-a.minutes*.78)*.23;
 for(const t of needs(a))result+=ts.includes(t)?30:0;
 if(a.moreWalk)result+=seq.length*4;
 else if(a.softPace==='far')result+=seq.length*6.5;
 else if(a.softPace==='near'){
  const walkMins=legs.reduce((t,l)=>t+l.minutes,0);
  result-=walkMins*1.15+seq.length*4.5;
 }
 const softQuiet=a.want.includes('quiet')&&!requests(a).includes('busy');
 if(seq.length&&seq[0].point&&!seq[0].district&&!a.moreWalk&&a.softPace!=='far'){
  const walkMins=legs.reduce((t,l)=>t+l.minutes,0);
  result-=walkMins*.36;
 }
 seq.forEach((p,i)=>{
  result+=p.tags.filter(t=>a.want.includes(t)).length*2;
  if(softQuiet&&p.tags.includes('busy'))result-=15;
  if(a.order[i]&&p.tags.includes(a.order[i]))result+=9;
  if((a.specific.includes('蛋糕')&&p.hat==='cake')||(a.specific.includes('烤鸭')&&p.hat==='duck'))result+=18;
  if(!a.want.some(t=>['food','dessert','coffee'].includes(t))&&!requests(a).includes('rest')&&!p.free&&!p.point)result-=3;
  if(p.district){if(!a.moreWalk&&a.softPace!=='far')result-=legs[i].minutes*.34;if(!i&&p.id==='boat'&&a.want.includes('water'))result+=6;if(i&&p.hat===seq[i-1].hat)result-=8;}
  if(!i&&a.want.includes('rest'))result-=legs[0].minutes*1.4;
  if(p.hat==='cake'&&a.specific.includes('蛋糕')&&i===0)result+=1;
  result+=((seed+1)*[...p.id].reduce((n,c)=>n+c.charCodeAt(0),0)%31)*.042;
 });
 return result;
}

async function plan({intent,origin=home,start=origin,via=[],avoidIds=[],recentCombos=[],recentStopIds=[],seed=0,provider,signal}) {
 if(intent?.timeIssue)throw new Issue(intent.timeIssue.message,'time-clarify',{timeIssue:intent.timeIssue});
 const a={...intent,stops:[...(intent.stops||[])],slots:[...(intent.slots||[])],want:[...(intent.want||[])],avoid:[...(intent.avoid||[])],exclude:[...(intent.exclude||[])],excludedHats:[...(intent.excludedHats||[])],order:[...(intent.order||[])],minutes:intent.minutes??45};
 if(!Number.isFinite(a.minutes)||a.minutes<1||a.minutes>480)throw new Issue('这次散步可以安排 1 到 480 分钟。');
 const city=!!start.district,geographic=!!provider||city;
 const candidates=city?town.points:places;
 if(city&&(!origin.district||provider))throw new Issue('请重新选一个出发点。');
 if(!via.length&&a.spokenOrigin&&a.stops[0]===a.spokenOrigin&&placeMatchesName(start,a.spokenOrigin)){
  a.stops.shift();
  a.slots=a.slots.filter(x=>x.tag||x.i!==0).map(x=>x.tag?x:{...x,i:x.i-1});
 }
 if(a.noReturnTo&&placeMatchesName(origin,a.noReturnTo)){
  a.noReturn=true;a.roundTrip=false;a.backNow=false;
 }
 if(a.returnTo){
  if(placeMatchesName(origin,a.returnTo)){
   if(!a.noReturn){
    a.roundTrip=true;
    if(a.returnNowHint&&!a.returnLater){
     if(via.length||a.stops.length)throw new Issue('你既选了必经点又说先回起点，请确认要先返回还是先逛。');
     a.backNow=true;a.want=[];a.suggestions=undefined;
    }else if(!via.length&&!a.stops.length&&!requests(a).length&&!a.backNow&&start.k!==origin.k){
     a.backNow=true;a.want=[];a.suggestions=undefined;
    }
   }
  }else if(!via.length&&!a.stops.includes(a.returnTo)){
   a.stops.push(a.returnTo);
   a.slots.push({at:9999,i:a.stops.length-1});
  }else if(via.length&&!via.some(p=>placeMatchesName(p,a.returnTo))){
   throw new Issue('输入框和选好的地点不一致，请在「指定地点」里确认顺序。');
  }
 }
 if(a.stops.length&&placeMatchesName(origin,a.stops.at(-1))){
  if(a.noReturn)throw new Issue('单程路线和返回起点有冲突，请确认是否要回'+origin.name+'。');
  const lastIdx=a.stops.length-1;
  a.stops.pop();
  a.slots=a.slots.filter(x=>x.tag||x.i!==lastIdx);
  a.roundTrip=true;
  if(!via.length&&!a.stops.length&&!a.backNow&&(a.returnNowHint&&!a.returnLater||(!requests(a).length&&start.k!==origin.k))){
   a.backNow=true;a.want=[];a.suggestions=undefined;
  }
 }
 if(city&&a.avoid.includes('stairs')&&!a.backNow)throw new Issue('这条街暂时无法确认台阶情况，请换个条件。');
 if(city&&a.specific&&!a.backNow)throw new Issue('还没核实附近的'+a.specific.split(/(?=烤鸭|蛋糕)/).join('、')+'店。可以先找甜点或小吃，也能离线试戴帽子。','specialty');
 if(geographic!==!!start.point||geographic!==!!origin.point)throw new Issue('请重新选一个出发点。');
 if(a.backNow&&start.k===origin.k)throw new Issue('你已经在起点啦。');
 const viaClean=via.slice();
 if(viaClean.length>1&&viaClean.at(-1)?.k===origin.k){
  if(a.noReturn)throw new Issue('单程路线和返回起点有冲突，请确认是否要回'+origin.name+'。');
  viaClean.pop();
  a.roundTrip=true;
 }
 const fixed=a.backNow?[]:viaClean.length?viaClean:a.stops.map(n=>(city?town.points:catalog).find(p=>p.name===n));
 if(fixed.length>5)throw new Issue('一次最多安排五站，请选最想去的五个。');
 if(city&&fixed.some(p=>!p?.district))throw new Issue('这次只收录了苏州古城的一些地点。请点「地点」选一站。');
 if(fixed.some(p=>!p||!!p.point!==geographic))throw new Issue('请先选好每一站的具体位置。');
 if(a.avoid.includes('spend')&&provider&&!a.backNow)throw new Issue('高德返回的地点信息无法保证免费开放，请调整条件。');
 const conflict=fixed.find(p=>!eligible(p,a));
 if(conflict)throw new Issue(conflict.name+' 和你的限制有冲突，换一站或修改条件。');
 if(fixed.some(p=>p.k===origin.k)&&fixed.length>0&&!(fixed.length===1&&fixed[0].k===start.k)){
  throw new Issue(origin.name+'是本趟起点，不能安排在中途当藏点；如果想走完再回'+origin.name+'，请放在最后或换一个出发点。');
 }
 if(fixed[0]?.k===start.k||unique(fixed.map(p=>p.k)).length!==fixed.length)throw new Issue('有重复的地点，换一站再走吧。');
 const matchStop=(p,name)=>placeMatchesName(p,name);
 if(viaClean.length&&a.stops.length&&!a.backNow){
  let prevIdx=-1;
  for(const name of a.stops){
   const idx=fixed.findIndex(p=>matchStop(p,name));
   if(idx<0)throw new Issue('输入框和选好的地点不一致，请在「指定地点」里确认顺序。');
   if(idx<=prevIdx)throw new Issue('手选地点顺序和口述顺序不一致，请确认顺序。');
   prevIdx=idx;
  }
 }
 // Quiet applies to suggested stops. Keep the user's own choice of a named street.
 const quiet=requests(a).includes('quiet')&&!requests(a).includes('busy');
 const recommend=p=>eligible(p,a)&&(!quiet||!p.tags.includes('busy'));
 const cache=new Map();
 let walkFetches=0;
 function check(){if(signal?.aborted)throw new Issue('已取消','cancel')}
 async function segment(from,to,back){
  check();
  const key=from.k+'|'+to.k;
  if(!cache.has(key)){
   // Use a local time allowance to select stops. The embed owns the road geometry and distance.
   if(provider)walkFetches++;
   const route=city?cityAllowance(from,to,back,a.slow):provider?pickLive(await provider.walk({from:from.point,to:to.point},signal),a):demoLeg(from,to,a);
   cache.set(key,route);
  }
  const path=cache.get(key);
  return {...path,from,to,back,minutes:city?path.minutes:walkingMinutes(path.seconds,a.slow)+(provider?1:0),stay:0};
 }
 async function route(seq,deferImpossibleReturn=false){
  const legs=[];
  let p=start;
  for(const next of seq){legs.push(await segment(p,next,false));p=next}
  if((a.roundTrip||a.backNow)&&p.k!==origin.k){
   if(deferImpossibleReturn&&seq.length&&stat(legs).minutes+seq.length*2>=a.minutes){
    return {deferredReturn:true,outboundMinutes:stat(legs).minutes};
   }
   legs.push(await segment(p,origin,true));
  }
  if(seq.length){
   const remaining=a.minutes-stat(legs).minutes;
   const desired=a.want.includes('rest')?8:5;
   const stay=Math.min(desired,Math.max(2,Math.floor(remaining/seq.length)));
   for(const leg of legs)if(!leg.back)leg.stay=stay;
  }
  return legs;
 }
 let attempts=[];
 const spokenToFixed=s=>viaClean.length?fixed.findIndex(p=>matchStop(p,a.stops[s.i])):s.i;
 if(fixed.length&&a.stops.length&&!a.backNow){
  for(let k=0;k<a.slots.length;k++){
   const s=a.slots[k];
   if(!s.tag)continue;
   const matches=fixed.map((p,idx)=>p.tags.includes(s.tag)?idx:-1).filter(idx=>idx>=0);
   if(!matches.length)continue;
   let prevV=-1,nextV=fixed.length;
   for(let j=k-1;j>=0;j--)if(!a.slots[j].tag){const v=spokenToFixed(a.slots[j]);if(v>=0){prevV=v;break}}
   for(let j=k+1;j<a.slots.length;j++)if(!a.slots[j].tag){const v=spokenToFixed(a.slots[j]);if(v>=0){nextV=v;break}}
   if(!matches.some(idx=>idx>prevV&&idx<nextV))throw new Issue('手选地点顺序和口述的先后要求不一致，请确认顺序。');
  }
 }
 const missing=a.slots.filter(x=>x.tag&&!fixed.some(p=>p.tags.includes(x.tag)));
 if(fixed.length&&missing.length&&!a.backNow){
  if(missing.length+fixed.length>5)throw new Issue('加上想吃喝的地方超过五站，先少选几个吧。');
  let slots;
  if(viaClean.length&&a.stops.length){
   slots=[];
   let nextVia=0;
   for(const s of a.slots){
    if(s.tag){
     if(missing.includes(s))slots.push(s);
    }else{
     const vIdx=spokenToFixed(s);
     if(vIdx<0)continue;
     while(nextVia<vIdx)slots.push({i:nextVia++});
     slots.push({i:vIdx});
     nextVia=vIdx+1;
    }
   }
   while(nextVia<fixed.length)slots.push({i:nextVia++});
  }else{
   slots=a.stops.length?a.slots.filter(x=>!x.tag||missing.includes(x)):[...fixed.map((_,i)=>({i})),...missing];
  }
  const slotChoices=[];
  let anchor=start;
  let slotSearchCount=0;
  const slotSearchCache=new Map();
  const recentSet=new Set(recentStopIds);
  for(const s of slots){
   if(!s.tag){slotChoices.push([fixed[s.i]]);anchor=fixed[s.i];continue}
   const spec=a.specialties?.[s.tag];
   const keyword=spec?.keyword||(s.tag==='food'&&a.specific.includes('烤鸭')?'烤鸭店':hints[s.tag]);
   let options=candidates;
   if(provider){
    const cacheKey=keyword+'|'+anchor.k;
    if(!slotSearchCache.has(cacheKey)){
     if(slotSearchCount>=3)throw new Issue('想找的类别太多了，精简一下再出发吧。');
     slotSearchCount++;
     slotSearchCache.set(cacheKey,(await provider.search({keyword,center:anchor.point,radius:2200},signal)).map(livePlace));
    }
    options=slotSearchCache.get(cacheKey);
   }
   let list=options.filter(p=>!p.unsuitable&&p.tags.includes(s.tag)&&(!spec?.matchRe||spec.matchRe.test((p.name||'')+' '+(p.category||'')))&&recommend(p)&&
     ![start,...fixed].some(q=>q.k===p.k)&&!avoidIds.includes(p.id)&&(!city||distance(start.point,p.point)>42));
   if(geographic)list=list.slice().sort((x,y)=>{
    const rx=recentSet.has(x.id)?1:0,ry=recentSet.has(y.id)?1:0;
    if(rx!==ry)return rx-ry;
    return distance(anchor.point,x.point)-distance(anchor.point,y.point);
   });
   if(provider)list=list.slice(0,2);
   if(!list.length)throw new Issue('没能在指定行程中加上'+(spec?.label||tags[s.tag])+'，换个条件试试。');
   slotChoices.push(list);
  }
  const cap=provider?4:48;
  function expand(idx,seq){
   if(attempts.length>=cap)return;
   if(idx===slotChoices.length){attempts.push(seq);return}
   const isFixed=!slots[idx].tag;
   for(const p of slotChoices[idx]){
    if(!isFixed&&(seq.some(q=>q.k===p.k)||(geographic&&seq.some(q=>distance(q.point,p.point)<=42))))continue;
    expand(idx+1,seq.concat(p));
   }
  }
  expand(0,[]);
  if(!attempts.length)throw new Issue('没能在指定行程中加上想要的地点，请调整一下。');
 }
 else if(fixed.length||a.backNow)attempts.push(fixed);
 else{
  let pool=candidates;
  if(provider){
   const MAX_SEARCHES=3;
   const radius=Math.max(600,Math.min(3500,Math.round(a.minutes*35)));
   const keys=a.onlyWalk?['walk','park']:unique([...needs(a).filter(t=>!a.suggestions?.includes(t)&&['dessert','coffee','food','water','park','rest','busy'].includes(t)),...needs(a)]);
   const termEntries=[];
   for(const t of (keys.length?keys:['park'])){
    const spec=a.specialties?.[t];
    const keyword=spec?.keyword||(t==='food'&&a.specific.includes('烤鸭')?'烤鸭店':hints[t]);
    if(!keyword)continue;
    const existing=termEntries.find(e=>e.keyword===keyword);
    if(existing)existing.tags.push(t);
    else if(termEntries.length<MAX_SEARCHES)termEntries.push({keyword,tags:[t],spec});
   }
   let searchCount=0;
   const seenLive=new Set();
   const recentSet=new Set(recentStopIds);
   const bucketed=[];
   const searchOne=async(keyword,tagsForTerm,spec)=>{
    if(searchCount>=MAX_SEARCHES)return [];
    searchCount++;
    const raw=await provider.search({keyword,center:start.point,radius},signal);
    const filtered=raw.map(livePlace).filter(p=>
     !p.unsuitable&&recommend(p)&&p.k!==start.k&&p.k!==origin.k&&!avoidIds.includes(p.id)&&
     distance(p.point,start.point)>35&&
     (!a.onlyWalk||!p.tags.some(t=>['food','dessert','coffee'].includes(t)))&&
     (!spec?.matchRe||spec.matchRe.test((p.name||'')+' '+(p.category||'')))&&
     tagsForTerm.some(k=>k==='walk'||p.tags.includes(k))
    );
    filtered.sort((x,y)=>{
     const rx=recentSet.has(x.id)?1:0,ry=recentSet.has(y.id)?1:0;
     if(rx!==ry)return rx-ry;
     return distance(start.point,x.point)-distance(start.point,y.point);
    });
    return filtered.slice(0,4);
   };
   const initialLists=await Promise.all(termEntries.map(({keyword,tags:ts,spec})=>searchOne(keyword,ts,spec)));
   const matchedTags=new Set();
   for(let i=0;i<initialLists.length;i++){
    for(const p of initialLists[i]){
     for(const t of p.tags)matchedTags.add(t);
     if(!seenLive.has(p.k)){seenLive.add(p.k);bucketed.push(p)}
    }
   }
   if(a.specialties){
    for(const [tag,spec] of Object.entries(a.specialties)){
     if(!matchedTags.has(tag))throw new Issue('附近没找到合适的'+spec.label+'，换个口味或换个起点试试。');
    }
   }
   const neededGoals=requests(a).filter(t=>['dessert','coffee','food','water','busy','rest'].includes(t));
   const hardGoalTags=requests(a).filter(t=>['dessert','coffee','food','water','park','busy','rest'].includes(t));
   const softOnlyTags=hardGoalTags.length===0?needs(a).filter(t=>['dessert','coffee','food','water','busy','rest'].includes(t)):[];
   if(a.rainCue&&requests(a).includes('rest')&&!a.avoid.includes('spend')&&!a.noShop&&searchCount<MAX_SEARCHES&&!termEntries.some(e=>e.keyword==='茶馆')){
    const extra=await searchOne('茶馆',['rest']);
    for(const p of extra){
     for(const t of p.tags)matchedTags.add(t);
     if(!seenLive.has(p.k)){seenLive.add(p.k);bucketed.push(p)}
    }
   }
   for(const gTag of (neededGoals.length?neededGoals:softOnlyTags)){
    if(searchCount>=MAX_SEARCHES)break;
    if(matchedTags.has(gTag)||a.specialties?.[gTag])continue;
    const altKeyword=LIVE_FALLBACK_HINTS[gTag];
    if(!altKeyword||termEntries.some(e=>e.keyword===altKeyword))continue;
    const extra=await searchOne(altKeyword,[gTag]);
    for(const p of extra){
     for(const t of p.tags)matchedTags.add(t);
     if(!seenLive.has(p.k)){seenLive.add(p.k);bucketed.push(p)}
    }
   }
   // Soft profile/model suggestions alone must never dead-end when default nearby parks exist.
   if(!bucketed.length&&hardGoalTags.length===0&&searchCount<MAX_SEARCHES&&!termEntries.some(e=>e.keyword==='公园')){
    const extra=await searchOne('公园',['park','walk','views']);
    for(const p of extra){
     if(!seenLive.has(p.k)){seenLive.add(p.k);bucketed.push(p)}
    }
   }
   pool=bucketed;
  }
  const commercialOk=p=>p.tags.some(t=>(requests(a).includes(t)&&['food','dessert','rest','coffee'].includes(t))||(a.want.includes(t)&&['food','dessert','coffee'].includes(t)));
  const available=pool.filter(p=>!p.unsuitable&&(!city||distance(start.point,p.point)>42)&&
   (!a.onlyWalk||provider||(p.free&&p.tags.includes('walk')))&&
   (!city||p.free||commercialOk(p))&&p.k!==start.k&&p.k!==origin.k&&!avoidIds.includes(p.id)&&recommend(p));
  const maxStops=a.onlyOne?1:(requests(a).includes('rest')&&!a.order[1]&&goalsLength(a)<=1)?1:(a.minutes>=46||goalsLength(a)>=3||(a.softPace==='far'&&a.minutes>=35))?3:2;
  const limited=provider?Math.min(maxStops,2):maxStops;
  const goals=requests(a).filter(t=>['dessert','coffee','food','park','water','rest','busy'].includes(t));
  const sameCommercial=(x,y)=>{
   if(!x||!y||x.free||y.free)return false;
   const cx=['coffee','dessert','food'].find(t=>x.tags.includes(t));
   const cy=['coffee','dessert','food'].find(t=>y.tags.includes(t));
   return Boolean(cx&&cx===cy);
  };
  const nearRestMode=isNearRest(a);
  function permute(seq){
   const hasCake=!a.specific.includes('蛋糕')||!goals.includes('dessert')||seq.some(p=>p.hat==='cake');
   const positions=a.order.map(t=>seq.findIndex(p=>p.tags.includes(t))).filter(i=>i>=0);
   const ordered=positions.every((v,i)=>i===0||positions[i-1]<=v);
   if(seq.length&&ordered&&hasCake&&goals.every(t=>seq.some(p=>p.tags.includes(t)))){
    attempts.push(seq);
    if(a.shortWalk||nearRestMode)return;
   }
   if(seq.length===limited)return;
   for(const p of available)if(!seq.some(q=>q.k===p.k)&&!sameCommercial(seq.at(-1),p)&&(!geographic||seq.every(q=>distance(q.point,p.point)>42)))permute(seq.concat(p));
  }
  permute([]);
  if(provider){
   const rcSet=new Set(recentCombos);
   const estDist=seq=>{
    let d=0,cur=start.point;
    for(const p of seq){d+=distance(cur,p.point);cur=p.point}
    if(a.roundTrip||a.backNow)d+=distance(cur,origin.point);
    return d;
   };
   const byPriority=(l,r)=>{
    const lf=rcSet.has(profileMod.comboKey(l.map(p=>p.id)))?1:0;
    const rf=rcSet.has(profileMod.comboKey(r.map(p=>p.id)))?1:0;
    return lf!==rf?lf-rf:estDist(l)-estDist(r);
   };
   const singles=attempts.filter(s=>s.length===1).sort(byPriority);
   const multisRaw=attempts.filter(s=>s.length>1).sort(byPriority);
   const multis=[],seenPairKey=new Set(),byFirst=new Map();
   for(const seq of multisRaw){
    const ck=profileMod.comboKey(seq.map(p=>p.id));
    if(seenPairKey.has(ck))continue;
    seenPairKey.add(ck);
    const fk=seq[0].k;
    if(!byFirst.has(fk))byFirst.set(fk,[]);
    byFirst.get(fk).push(seq);
   }
   const queues=[...byFirst.values()];
   for(let more=true;more;){
    more=false;
    for(const q of queues)if(q.length){multis.push(q.shift());more=true}
   }
   attempts=[...singles.slice(0,6),...multis.slice(0,4)];
  }
 }
 const feasible=[];
 const deferredReturns=[];
 let minimum=Infinity;
 let feasibleSingles=0,feasibleMultis=0;
 const liveGoals=requests(a).filter(t=>['dessert','coffee','food','park','water','rest','busy'].includes(t));
 const liveSingleCap=(a.shortWalk||a.onlyOne||a.softPace==='near')?2:3;
 const liveMultiWanted=liveGoals.length>=2||a.moreWalk||a.softPace==='far'||a.minutes>=60;
 for(const seq of attempts){
  check();
  if(provider&&!fixed.length&&!a.backNow){
   if(seq.length===1){
    if(feasibleSingles>=liveSingleCap||(feasibleSingles>=2&&walkFetches>=4))continue;
   }else if(seq.length>1){
    if(feasible.length>0&&!liveMultiWanted)break;
    if(feasibleMultis>=2||(feasible.length>0&&walkFetches>=6))break;
    const minStay=seq.length*2;
    const firstC=cache.get(start.k+'|'+seq[0].k);
    const firstMin=firstC?walkingMinutes(firstC.seconds,a.slow)+1:0;
    if(firstMin+minStay>a.minutes)continue;
    if(a.roundTrip){
     const backC=cache.get(seq.at(-1).k+'|'+origin.k);
     const backMin=backC?walkingMinutes(backC.seconds,a.slow)+1:0;
     if(backMin+minStay>a.minutes||firstMin+backMin+minStay>a.minutes)continue;
    }
   }
  }
  let legs;
  try{
   const built=await route(seq,Boolean(provider&&!fixed.length&&!a.backNow&&attempts.length>1));
   if(!Array.isArray(built)){
    deferredReturns.push({seq,outboundMinutes:built.outboundMinutes});
    continue;
   }
   legs=built;
  }catch(err){if(err.code==='route'&&!fixed.length&&!a.backNow)continue;if(err.code==='limit'&&provider&&feasible.length>0&&!fixed.length&&!a.backNow)break;throw err}
  const stats=stat(legs);
  minimum=Math.min(minimum,stats.minutes);
  if(stats.minutes>a.minutes&&!a.backNow)continue;
  if(seq.length===1)feasibleSingles++;
  else if(seq.length>1)feasibleMultis++;
  const value=score(seq,legs,a,seed);
  const ck=profileMod.comboKey(seq.map(p=>p.id));
  feasible.push({...stats,value,legs,seq,comboKey:ck,intent:a,fixedIds:fixed.map(p=>p.id)});
 }
 if(!feasible.length&&deferredReturns.length){
  // All candidates exceeded time outbound; fetch real return leg for shortest-outbound candidate so minimum is exact.
  const best=deferredReturns.sort((l,r)=>l.outboundMinutes-r.outboundMinutes)[0];
  try{
   const exactLegs=await route(best.seq,false);
   if(Array.isArray(exactLegs))minimum=Math.min(minimum,stat(exactLegs).minutes);
  }catch(err){if(err.code!=='route')throw err}
 }
 if(!feasible.length){
  if(minimum!==Infinity)throw new Issue('算上停留'+(a.roundTrip?'和返程':'')+(city?'，建议预留 ':'，至少需要 ')+minimum+' 分钟。','time',{minimum});
  throw new Issue('附近没找到合适的组合，换个条件试试。');
 }
 let chosen=null,repeated=false;
 if(!fixed.length&&!a.backNow&&(recentCombos.length||recentStopIds.length)){
  const recentComboSet=new Set(recentCombos);
  const lastCombo=recentCombos[0]||'';
  const recentStopSet=new Set(recentStopIds);
  const fresh=recentCombos.length?feasible.filter(c=>!recentComboSet.has(c.comboKey)):feasible;
  const notImmediate=!fresh.length&&lastCombo?feasible.filter(c=>c.comboKey!==lastCombo):[];
  const bucket=fresh.length?fresh:notImmediate.length?notImmediate:feasible;
  if(!fresh.length&&!notImmediate.length&&recentCombos.length)repeated=true;
  const rank=c=>c.value-c.seq.filter(p=>recentStopSet.has(p.id)).length*14;
  chosen=bucket.reduce((best,cur)=>!best||rank(cur)>rank(best)?cur:best,null);
 }else{
  chosen=feasible.reduce((best,cur)=>!best||cur.value>best.value?cur:best,null);
 }
 check();
 const caveats=buildCaveats(chosen.intent,city);
 const out={minutes:chosen.minutes,meters:chosen.meters,value:chosen.value,legs:chosen.legs,intent:chosen.intent,fixedIds:chosen.fixedIds,comboKey:chosen.comboKey,repeated};
 if(caveats.length)out.caveats=caveats;
 return out;
}
async function reroute({original,text='',parsed=null,via=[],back=false,limit=null,shuffle=false,suggest,provider=null,signal,recentCombos=[],recentStopIds=[],mode,now,timeout}={}){
 if(!original||!original.origin)throw new Issue('当前没有可调整的行程。');
 const trimmed=String(text||'').trim();
 const departure=original.origin;
 const inferredMode=mode||(provider?'live':departure.district?'city':'demo');
 const previous=Array.isArray(original.past)?original.past.slice():[];
 const start=previous.at(-1)?.to||departure;
 const spent=stat(previous).minutes;
 const remaining=Math.max(1,(Number(original.budget)||45)-spent);
 const prior=original.intent||{want:[],avoid:[],exclude:[],excludedHats:[],order:[],stops:[],slots:[]};
 const poolForSkip=inferredMode==='city'?town.points:catalog;
 const origQueue=Array.isArray(original.queue)?original.queue:[];
 const currentLegId=origQueue.length&&!origQueue[0].back?origQueue[0].to.id:null;
 const priorFixed=unique(original.fixed||[]).filter(id=>origQueue.some(l=>!l.back&&l.to.id===id));
 const a=parsed?{...parsed,stops:[...(parsed.stops||[])],slots:[...(parsed.slots||[])],want:[...(parsed.want||[])],avoid:[...(parsed.avoid||[])],relax:[...(parsed.relax||[])],exclude:[...(parsed.exclude||[])],excludedHats:[...(parsed.excludedHats||[])],order:[...(parsed.order||[])],suggestions:parsed.suggestions?[...parsed.suggestions]:undefined}:await interpret(trimmed,{signal,suggest:(!back&&!shuffle&&trimmed)?suggest:null,now,...(timeout!==undefined?{timeout}:{})});
 if(a.timeIssue&&limit==null)throw new Issue(a.timeIssue.message,'time-clarify',{timeIssue:a.timeIssue});
 if(limit!=null)delete a.timeIssue;
 const first=a.stops[0];
 if(first&&new RegExp('(?:从|出发点是|起点(?:是|在)?|我在|现在在)(?:'+first+(first==='苏州博物馆'?'|苏博':'')+')').test(trimmed)){
  if(!placeMatchesName(start,first))throw new Issue('说的起点和当前地点不一致，请先确认出发点。');
  a.stops.shift();
  a.spokenOrigin=null;
  a.slots=a.slots.filter(x=>x.i!==0).map(x=>x.tag?x:{...x,i:x.i-1});
 }
 if(back)a.backNow=true;
 let resolvedVia=Array.isArray(via)?via.slice():[];
 const explicitMinutes=a.minutes!=null;
 const explicitSkip=Boolean(currentLegId&&/(?:不去|不想去|不要去|别去|跳过|不要|换掉)这(?:一站|站|个|家|间|处|儿|里)?/.test(trimmed));
 const pureSwap=!shuffle&&/^(?:帮我|请)?(?:再)?(?:换一?[个家间条处]|换别的|换个地方|换一家|换条路|换路线|换一换|重新推荐|重选)[吧呀啊！!]?$/.test(trimmed)&&!a.want.length&&!a.avoid.length&&!a.stops.length&&!a.minutes&&!a.roundTrip&&!a.noReturn&&!a.backNow&&!a.shortWalk&&!a.moreWalk;
 const isShuffle=shuffle||pureSwap;
 const swapPhrase=/(?:换(?:一?[个家间条处]|别的|个地方|一家|家|一换|掉|路线)|另(?:一?[个家间条处]|选)|别(?:的店|家)|重新推荐|重选)/.test(trimmed);
 const swapCurrent=Boolean(currentLegId&&(isShuffle||explicitSkip||swapPhrase));
 const newAvoid=new Set(a.avoid||[]);
 const newExHats=new Set(a.excludedHats||[]);
 let extraAvoid=[],spendBlocked=false,avoidCurrentOnPivot=false,inheritedPriorWants=false;
 const oldStopIds=origQueue.filter(l=>!l.back).map(l=>l.to.id);
 const oldComboKey=oldStopIds.length?profileMod.comboKey(oldStopIds):'';
 const keptFixedStops=priorFixed.map(id=>origQueue.find(l=>!l.back&&l.to.id===id)?.to).filter(p=>p&&!a.exclude.some(ex=>placeMatchesName(p,ex))&&!(explicitSkip&&p.id===origQueue[0]?.to.id)&&(!p.tags.some(t=>newAvoid.has(t))||a.stops.some(n=>placeMatchesName(p,n)))&&!newExHats.has(p.hat));
 let nextIntent=a;
 if(isShuffle){
  nextIntent={...prior,want:[...(prior.want||[])],avoid:[...(prior.avoid||[])],suggestions:prior.suggestions?[...prior.suggestions]:undefined,stops:[],slots:[],backNow:false,returnTo:null,noReturnTo:null,minutes:remaining};
  avoidCurrentOnPivot=Boolean(currentLegId&&!priorFixed.includes(currentLegId));
  if(keptFixedStops.length){
   const qNonBack=origQueue.filter(l=>!l.back);
   const recLegs=qNonBack.filter(l=>!priorFixed.includes(l.to.id));
   if(!recLegs.length){
    throw new Issue(origQueue[0].to.name+'是你指定的必经点，不会自动换掉。想跳过它请点「跳过这一站」，或明说「不去'+origQueue[0].to.name+'」。');
   }
   resolvedVia=keptFixedStops;
   nextIntent.stops=keptFixedStops.map(p=>p.name);
   extraAvoid=recLegs.map(l=>l.to.id);
   const mergedSlots=[];
   let fixedIdx=0;
   for(const l of qNonBack){
    if(priorFixed.includes(l.to.id)){
     mergedSlots.push({at:mergedSlots.length,i:fixedIdx++});
    }else{
     const uncovered=t=>!keptFixedStops.some(p=>p.tags.includes(t));
     const recTag=(prior.want||[]).find(t=>l.to.tags.includes(t)&&uncovered(t)&&['dessert','coffee','food','rest','water','park','busy'].includes(t))
      ||l.to.tags.find(t=>uncovered(t)&&['dessert','coffee','food','rest','water','park','busy'].includes(t))
      ||(prior.want||[]).find(t=>l.to.tags.includes(t)&&['dessert','coffee','food','rest','water','park','busy'].includes(t))
      ||l.to.tags.find(t=>['dessert','coffee','food','rest','water','park','walk'].includes(t))||'walk';
     if(!nextIntent.want.includes(recTag)&&!nextIntent.avoid.includes(recTag))nextIntent.want.push(recTag);
     mergedSlots.push({at:mergedSlots.length,tag:recTag});
    }
   }
   nextIntent.slots=mergedSlots;
  }
 }else{
  const explicitWant=nextIntent.want.filter(t=>!nextIntent.suggestions?.includes(t));
  const relax=new Set(nextIntent.relax||[]);
  nextIntent.avoid=unique([...(prior.avoid||[]).filter(x=>!explicitWant.includes(x)&&!relax.has(x)),...nextIntent.avoid]);
  spendBlocked=nextIntent.avoid.includes('spend')&&!relax.has('spend')&&explicitWant.some(t=>['food','dessert','coffee'].includes(t));
  nextIntent.noShop=Boolean(nextIntent.noShop)||(!!prior.noShop&&!relax.has('spend')&&!explicitWant.some(t=>['food','dessert','coffee'].includes(t)));
  nextIntent.excludedHats=unique([...(prior.excludedHats||[]).filter(h=>(h!=='cake'||!nextIntent.specific.includes('蛋糕'))&&(h!=='duck'||!nextIntent.specific.includes('烤鸭'))),...nextIntent.excludedHats]);
  nextIntent.exclude=unique([...(prior.exclude||[]).filter(n=>!nextIntent.stops.includes(n)),...nextIntent.exclude]);
  nextIntent.roundTrip=nextIntent.roundTrip||nextIntent.backNow||(Boolean(prior.roundTrip)&&!nextIntent.noReturn&&!placeMatchesName(departure,nextIntent.noReturnTo));
  nextIntent.slow=nextIntent.slow||(Boolean(prior.slow)&&!nextIntent.noSlow);
  nextIntent.shortWalk=nextIntent.shortWalk||(Boolean(prior.shortWalk)&&!nextIntent.moreWalk&&!nextIntent.noShortWalk);
  const relaxOnlyWalk=relax.has('spend')||explicitWant.some(t=>['food','dessert','coffee'].includes(t))||nextIntent.stops.length>0||nextIntent.backNow;
  nextIntent.onlyWalk=nextIntent.onlyWalk||(!!prior.onlyWalk&&!relaxOnlyWalk);
  const priorQuiet=(prior.want||[]).some(t=>t==='quiet'&&!prior.suggestions?.includes(t));
  const keepQuiet=priorQuiet&&!explicitWant.includes('busy')&&!relax.has('busy')&&!nextIntent.avoid.includes('quiet')&&!nextIntent.backNow;
  if(keepQuiet&&!explicitWant.includes('quiet'))explicitWant.push('quiet');
  const pureTimeOrConstraint=!nextIntent.backNow&&!nextIntent.stops.length&&!resolvedVia.length&&explicitWant.filter(t=>t!=='quiet').length===0&&!(nextIntent.suggestions&&nextIntent.suggestions.length)&&!nextIntent.onlyWalk&&!explicitSkip&&!swapPhrase;
  if(pureTimeOrConstraint){
   const visitedTags=new Set(previous.flatMap(l=>l.back?[]:(l.to?.tags||[])));
   const blockComm=nextIntent.avoid.includes('spend')||nextIntent.noShop;
   const priorExplicit=(prior.want||[]).filter(t=>!prior.suggestions?.includes(t)&&!nextIntent.avoid.includes(t)&&!relax.has(t)&&!(blockComm&&COMMERCIAL_TAGS.has(t)));
   const unfulfilled=priorExplicit.filter(t=>['quiet','water','walk','views'].includes(t)||!visitedTags.has(t));
   if(unfulfilled.length){
    inheritedPriorWants=true;
    for(const t of unfulfilled)if(!explicitWant.includes(t))explicitWant.push(t);
    nextIntent.order=(prior.order||[]).filter(t=>unfulfilled.includes(t));
    if(prior.specific){
     const keptSpec=[];
     if(prior.specific.includes('蛋糕')&&unfulfilled.includes('dessert')&&!nextIntent.excludedHats.includes('cake'))keptSpec.push('蛋糕');
     if(prior.specific.includes('烤鸭')&&unfulfilled.includes('food')&&!nextIntent.excludedHats.includes('duck'))keptSpec.push('烤鸭');
     nextIntent.specific=keptSpec.join('');
    }
   }
  }
  const blockCommercial=nextIntent.avoid.includes('spend')||nextIntent.noShop||nextIntent.onlyWalk;
  const keptSuggestions=(nextIntent.suggestions||[]).filter(t=>
   !nextIntent.avoid.includes(t)&&
   !(blockCommercial&&['food','dessert','coffee'].includes(t))&&
   !((keepQuiet||explicitWant.includes('quiet'))&&t==='busy')&&
   !(explicitWant.includes('busy')&&t==='quiet')&&
   !explicitWant.includes(t)
  );
  nextIntent.suggestions=keptSuggestions.length?keptSuggestions:undefined;
  nextIntent.want=unique([...explicitWant.filter(t=>!nextIntent.avoid.includes(t)),...keptSuggestions]);
  if(nextIntent.onlyWalk&&!nextIntent.want.includes('walk')&&!nextIntent.avoid.includes('walk')&&!nextIntent.backNow)nextIntent.want.push('walk');
  const isNamedBackNow=nextIntent.returnTo&&placeMatchesName(departure,nextIntent.returnTo)&&!nextIntent.noReturn&&!nextIntent.stops.length&&!resolvedVia.length&&nextIntent.returnNowHint&&!nextIntent.returnLater;
  if(isNamedBackNow){
   nextIntent.backNow=true;nextIntent.roundTrip=true;nextIntent.want=[];nextIntent.suggestions=undefined;
  }
  const currentLegName=origQueue[0]?.to?.name||'';
  const currentNamed=Boolean(currentLegName&&nextIntent.stops.some(n=>placeMatchesName(origQueue[0].to,n)));
  avoidCurrentOnPivot=Boolean(currentLegId&&!nextIntent.backNow&&!priorFixed.includes(currentLegId)&&!currentNamed&&swapCurrent);
  if(!nextIntent.backNow&&keptFixedStops.length&&!resolvedVia.length){
   if(!nextIntent.stops.length){
    resolvedVia=keptFixedStops;
    nextIntent.stops=keptFixedStops.map(p=>p.name);
    nextIntent.slots=[...nextIntent.slots.filter(s=>s.tag),...keptFixedStops.map((_,i)=>({at:1000+i,i}))];
   }else{
    const trailingOrigin=nextIntent.stops.length&&placeMatchesName(departure,nextIntent.stops.at(-1))&&!nextIntent.noReturn;
    const coreSpoken=trailingOrigin?nextIntent.stops.slice(0,-1):nextIntent.stops.slice();
    const missingFixed=keptFixedStops.filter(p=>!coreSpoken.some(n=>placeMatchesName(p,n)));
    if(missingFixed.length){
     const firstSpoken=/^先/.test(trimmed);
     const spokenObjs=coreSpoken.map(n=>poolForSkip.find(p=>p.name===n)).filter(Boolean);
     if(spokenObjs.length===coreSpoken.length){
      resolvedVia=firstSpoken?[...spokenObjs,...missingFixed]:[...missingFixed,...spokenObjs];
     }
    }
   }
  }
  if(!nextIntent.minutes)nextIntent.minutes=remaining;
 }
 if(nextIntent.backNow&&start.k===departure.k){
  return {finished:true,past:previous,budget:original.budget};
 }
 if(nextIntent.minutes==null)nextIntent.minutes=40;
 if(limit!=null)nextIntent.minutes=limit;
 if(nextIntent.backNow)nextIntent.minutes=Math.max(nextIntent.minutes,1);
 const seed=(Number(original.seed)||0)+1;
 const visitedIds=previous.map(l=>l.to.id);
 const namedIds=nextIntent.stops.map(n=>poolForSkip.find(p=>p.name===n)?.id).filter(Boolean);
 const baseSkipped=(original.skipped||[]).filter(id=>!namedIds.includes(id));
 const skippedIds=explicitSkip?unique([...baseSkipped,origQueue[0].to.id]):baseSkipped;
 const coreAvoid=unique([...visitedIds,...extraAvoid,...(avoidCurrentOnPivot?[currentLegId]:[])]);
 const avoidIds=unique([...coreAvoid,...skippedIds]);
 const mergedCombos=oldComboKey?unique([oldComboKey,...recentCombos]):recentCombos;
 const mergedStopIds=oldStopIds.length?unique([...oldStopIds,...recentStopIds]):recentStopIds;
 const runPlan=intentArg=>plan({intent:intentArg,via:resolvedVia,origin:departure,start,avoidIds,recentCombos:mergedCombos,recentStopIds:mergedStopIds,seed,provider,signal});
 let result;
 try{
  result=await runPlan(nextIntent);
 }catch(err){
  if(spendBlocked&&err instanceof Issue&&err.code==='change'){
   throw new Issue('之前设置了不消费，如果想进店消费，请明说「可以消费」再试。');
  }
  if(err instanceof Issue&&err.code==='time'&&explicitMinutes&&!isShuffle&&!nextIntent.backNow&&!resolvedVia.length&&!nextIntent.stops.length){
   const pureBudgetOnly=inheritedPriorWants||requests(nextIntent).filter(t=>t!=='quiet').length===0;
   if(inheritedPriorWants&&nextIntent.want.length>1){
    const primary=nextIntent.order[0]||nextIntent.want.find(t=>['coffee','dessert','food','park','water','rest'].includes(t));
    if(primary){
     try{
      const reduced={...nextIntent,want:unique([primary,...(nextIntent.want.includes('quiet')?['quiet']:[])]),order:[primary],onlyOne:true};
      result=await runPlan(reduced);
     }catch{}
    }
   }
   if(!result&&pureBudgetOnly&&nextIntent.roundTrip&&start.k!==departure.k){
    try{
     const direct=await runPlan({...nextIntent,backNow:true,want:[],order:[],suggestions:undefined});
     if(direct.minutes<=nextIntent.minutes)result=direct;
    }catch{}
   }
  }
  if(!result)throw err;
 }
 const budget=(limit==null&&!explicitMinutes)?original.budget:spent+nextIntent.minutes;
 const extra=Math.max(0,stat(previous.concat(result.legs)).minutes-budget);
 return {...result,past:previous,budget,seed,skipped:skippedIds,extra,isShuffle,explicitMinutes,oldStopIds};
}
const SESSION_TTL=2*60*60*1000;
const SESSION_STEPS=new Set(['chase','hide','found']);
const SESSION_TAGS=new Set(Object.keys(tags));
const SESSION_HATS=new Set(['cake','duck']);
const SESSION_KEYS=new Set(['v','at','o','p','q','r','b','s','w','a','sl','sw','ow','fx','sk','ex','eh']);
const cityById=id=>typeof id==='string'?town.points.find(p=>p.id===id)||null:null;
function encodeCitySession(trip,step,now=Date.now()){
 if(!trip||!SESSION_STEPS.has(step)||!trip.origin?.district||!cityById(trip.origin.id))return null;
 const past=Array.isArray(trip.past)?trip.past:[],queue=Array.isArray(trip.queue)?trip.queue:[];
 if(past.some(l=>l.back||!l.to?.district||!cityById(l.to.id)))return null;
 const backLegs=queue.filter(l=>l.back);
 if(backLegs.length>1||(backLegs.length===1&&(queue.at(-1)!==backLegs[0]||backLegs[0].to?.id!==trip.origin.id)))return null;
 const qStops=queue.filter(l=>!l.back);
 if(qStops.length>5||qStops.some(l=>!l.to?.district||!cityById(l.to.id)||l.to.id===trip.origin.id))return null;
 if(step==='chase'&&!queue.length)return null;
 if(step==='hide'&&(!queue.length||queue[0].back))return null;
 if(step==='found'&&!past.length)return null;
 const w=unique(requests(trip.intent||{want:[]}).filter(t=>SESSION_TAGS.has(t))).slice(0,6);
 const a=unique((trip.intent?.avoid||[]).filter(t=>SESSION_TAGS.has(t)&&!w.includes(t))).slice(0,6);
 const qIds=qStops.map(l=>l.to.id),qIdSet=new Set(qIds);
 const rawFixed=Array.isArray(trip.fixed)?trip.fixed:(trip.intent?.stops||[]).map(n=>town.byName(n)?.id).filter(Boolean);
 const fx=unique(rawFixed.filter(id=>qIdSet.has(id))).slice(0,5);
 const payload={
  v:1,
  at:Math.floor(now),
  o:trip.origin.id,
  p:past.map(l=>l.to.id).slice(0,12),
  q:qIds,
  r:backLegs.length?1:0,
  b:Math.max(1,Math.min(480,Math.round(Number(trip.budget)||45))),
  s:step,
  w,
  a,
  sl:trip.intent?.slow?1:0,
  sw:trip.intent?.shortWalk?1:0,
  ow:trip.intent?.onlyWalk?1:0,
  fx,
  sk:unique((trip.skipped||[]).filter(id=>cityById(id))).slice(0,6),
  ex:unique((trip.intent?.exclude||[]).map(n=>town.byName(n)?.id).filter(Boolean)).slice(0,6),
  eh:unique((trip.intent?.excludedHats||[]).filter(h=>SESSION_HATS.has(h))).slice(0,2)
 };
 const raw=JSON.stringify(payload);
 return decodeCitySession(raw,now)?raw:null;
}
function decodeCitySession(raw,now=Date.now()){
 if(typeof raw!=='string'||!raw||raw.length>1024)return null;
 let obj;
 try{obj=JSON.parse(raw)}catch{return null}
 if(!obj||typeof obj!=='object'||Array.isArray(obj))return null;
 const keys=Object.keys(obj);
 if(keys.length!==SESSION_KEYS.size||keys.some(k=>!SESSION_KEYS.has(k)))return null;
 if(obj.v!==1||!Number.isInteger(obj.at)||obj.at>now+60000||now-obj.at>SESSION_TTL)return null;
 if(!SESSION_STEPS.has(obj.s)||!Number.isInteger(obj.b)||obj.b<1||obj.b>480)return null;
 if((obj.r!==0&&obj.r!==1)||(obj.sl!==0&&obj.sl!==1)||(obj.sw!==0&&obj.sw!==1)||(obj.ow!==0&&obj.ow!==1))return null;
 const origin=cityById(obj.o);
 if(!origin)return null;
 const listOf=(arr,max,ok)=>Array.isArray(arr)&&arr.length<=max&&arr.every(x=>typeof x==='string'&&ok(x));
 if(!listOf(obj.p,12,id=>!!cityById(id))||!listOf(obj.q,5,id=>!!cityById(id)&&id!==origin.id))return null;
 if(unique(obj.q).length!==obj.q.length)return null;
 const qIdSet=new Set(obj.q);
 if(!listOf(obj.fx,5,id=>qIdSet.has(id))||unique(obj.fx).length!==obj.fx.length)return null;
 if(!listOf(obj.w,6,t=>SESSION_TAGS.has(t))||!listOf(obj.a,6,t=>SESSION_TAGS.has(t)))return null;
 if(obj.w.some(t=>obj.a.includes(t)))return null;
 if(!listOf(obj.sk,6,id=>!!cityById(id))||!listOf(obj.ex,6,id=>!!cityById(id))||!listOf(obj.eh,2,h=>SESSION_HATS.has(h)))return null;
 if(obj.s==='chase'&&!obj.q.length&&!obj.r)return null;
 if(obj.s==='hide'&&!obj.q.length)return null;
 if(obj.s==='found'&&!obj.p.length)return null;
 const pPoints=obj.p.map(cityById),qPoints=obj.q.map(cityById);
 const chain=[origin,...pPoints,...qPoints];
 for(let i=1;i<chain.length;i++)if(chain[i].id===chain[i-1].id)return null;
 if(obj.r&&chain.at(-1).id===origin.id)return null;
 const slow=obj.sl===1,past=[],queue=[];
 let cursor=origin;
 for(const next of pPoints){past.push(cityAllowance(cursor,next,false,slow));cursor=next}
 for(const next of qPoints){queue.push(cityAllowance(cursor,next,false,slow));cursor=next}
 if(obj.r)queue.push(cityAllowance(cursor,origin,true,slow));
 const nonBack=pPoints.length+qPoints.length;
 if(nonBack){
  const walkMins=past.concat(queue).reduce((t,l)=>t+l.minutes,0);
  const desired=obj.w.includes('rest')?8:5;
  const stay=Math.min(desired,Math.max(2,Math.floor((obj.b-walkMins)/nonBack)));
  for(const l of past)l.stay=stay;
  for(const l of queue)if(!l.back)l.stay=stay;
 }
 const intent={
  minutes:obj.b,
  roundTrip:obj.r===1,
  noReturn:obj.r===0,
  backNow:obj.r===1&&!qPoints.length,
  stops:[],
  slots:[],
  order:[],
  want:unique(obj.w),
  avoid:unique(obj.a),
  relax:[],
  slow,
  noSlow:false,
  shortWalk:obj.sw===1,
  noShortWalk:false,
  moreWalk:false,
  onlyWalk:obj.ow===1,
  onlyOne:false,
  specific:'',
  exclude:unique(obj.ex).map(id=>cityById(id).name),
  excludedHats:unique(obj.eh),
  returnTo:null,
  noReturnTo:null,
  returnLater:false,
  returnNowHint:false
 };
 const trip={
  origin,
  budget:obj.b,
  intent,
  fixed:unique(obj.fx),
  seed:0,
  past,
  queue,
  skipped:unique(obj.sk),
  extra:Math.max(0,stat(past.concat(queue)).minutes-obj.b)
 };
 return {step:obj.s,trip,savedAt:obj.at};
}
const citySession={encode:encodeCitySession,decode:decodeCitySession,TTL:SESSION_TTL};
const result={graph,catalog,places,symbols,home,read,interpret,plan,reroute,stat,tags,livePlace,placeMatchesName,Issue,demoLeg,pickLive,applyWalking,citySession,isControlText,toSuzhouClock:intentMod.toSuzhouClock,profile:profileMod,sideQuest:profileMod.pickSideQuest};
g.Trail=result;
if(node)module.exports=result;
})(globalThis);
