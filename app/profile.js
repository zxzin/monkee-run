(function(g){
'use strict';
const node=typeof module==='object'&&module.exports;
const town=node?require('./suzhou.js'):g.Suzhou;

const PROFILE_KEY='monkee.profile.v1';
const VIBES=Object.freeze(['any','quiet','water','busy','dessert']);
const PACES=Object.freeze(['any','near','far']);
const PROFILE_KEYS=new Set(['v','vibe','pace','recent']);
const MAX_RECENT_PROFILE=6;
const MAX_MEMORY_ROUTES=8;
const MAX_MEMORY_STOPS=8;

const DEMO_STOP_IDS=['cake','duck','lotus','magnolia','market','tea','coffee','book','osmanthus','willow','bank','alley'];
const CURATED_STOP_KEYS=new Set([
 ...town.points.map(p=>'sz:'+p.id),
 ...DEMO_STOP_IDS.map(id=>'dm:'+id)
]);

const unique=list=>Array.from(new Set(list));

function curatedStopKey(place,mode){
 if(!place||typeof place.id!=='string')return null;
 if(mode==='city'&&place.district){
  const key='sz:'+place.id;
  return CURATED_STOP_KEYS.has(key)?key:null;
 }
 if(mode==='demo'&&!place.point&&!place.symbol&&place.id!=='home'){
  const key='dm:'+place.id;
  return CURATED_STOP_KEYS.has(key)?key:null;
 }
 return null;
}

function normalizeProfile(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const keys=Object.keys(raw);
 if(keys.length!==PROFILE_KEYS.size||keys.some(k=>!PROFILE_KEYS.has(k)))return null;
 if(raw.v!==1)return null;
 if(typeof raw.vibe!=='string'||!VIBES.includes(raw.vibe))return null;
 if(typeof raw.pace!=='string'||!PACES.includes(raw.pace))return null;
 if(!Array.isArray(raw.recent)||raw.recent.length>MAX_RECENT_PROFILE)return null;
 const recent=[];
 for(const item of raw.recent){
  if(typeof item!=='string'||!CURATED_STOP_KEYS.has(item))return null;
  if(!recent.includes(item))recent.push(item);
 }
 return {v:1,vibe:raw.vibe,pace:raw.pace,recent};
}

function encodeProfile(profile){
 const clean=normalizeProfile(profile);
 if(!clean)return null;
 const raw=JSON.stringify(clean);
 return decodeProfile(raw)?raw:null;
}

function decodeProfile(raw){
 if(typeof raw!=='string'||!raw||raw.length>512)return null;
 let parsed;
 try{parsed=JSON.parse(raw)}catch{return null}
 return normalizeProfile(parsed);
}

function recordProfileRecent(profile,place,mode){
 const clean=normalizeProfile(profile);
 if(!clean)return null;
 const key=curatedStopKey(place,mode);
 if(!key)return clean;
 const next=[key,...clean.recent.filter(k=>k!==key)].slice(0,MAX_RECENT_PROFILE);
 return {v:1,vibe:clean.vibe,pace:clean.pace,recent:next};
}

function profileRecentIds(profile,mode){
 const clean=normalizeProfile(profile);
 if(!clean)return [];
 const prefix=mode==='city'?'sz:':mode==='demo'?'dm:':null;
 if(!prefix)return [];
 return clean.recent.filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length));
}

function comboKey(ids){
 return Array.isArray(ids)?unique(ids.filter(Boolean)).sort().join('|'):'';
}

function createMemoryHistory(){
 let routes=[];
 let stops=[];
 return {
  rememberRoute({mode,originKey,stopIds}){
   const cleanStops=unique((stopIds||[]).filter(id=>typeof id==='string'&&id));
   if(!cleanStops.length)return;
   const key=comboKey(cleanStops);
   routes=[{mode,originKey,key,stops:cleanStops},...routes.filter(r=>!(r.mode===mode&&r.originKey===originKey&&r.key===key))].slice(0,MAX_MEMORY_ROUTES);
   stops=unique([...cleanStops,...stops]).slice(0,MAX_MEMORY_STOPS);
  },
  rememberStop(id){
   if(typeof id!=='string'||!id)return;
   stops=[id,...stops.filter(x=>x!==id)].slice(0,MAX_MEMORY_STOPS);
  },
  recentFor({mode,originKey,profile=null}){
   const matching=routes.filter(r=>r.mode===mode&&r.originKey===originKey);
   const combos=matching.map(r=>r.key);
   const fromRoutes=matching.flatMap(r=>r.stops);
   const fromProfile=profileRecentIds(profile,mode);
   const stopIds=unique([...fromRoutes,...stops,...fromProfile]).slice(0,MAX_MEMORY_STOPS+MAX_RECENT_PROFILE);
   return {combos,stopIds};
  },
  clear(){
   routes=[];
   stops=[];
  }
 };
}

// Merge saved device profile strictly as soft suggestions:
// explicit spoken > manual stops / hard limits > current round wishes > long-term profile.
function applyProfile(baseIntent,profile,{via=[],redo=false}={}){
 const out={
  ...baseIntent,
  want:[...(baseIntent.want||[])],
  avoid:[...(baseIntent.avoid||[])],
  relax:[...(baseIntent.relax||[])],
  stops:[...(baseIntent.stops||[])],
  slots:[...(baseIntent.slots||[])],
  order:[...(baseIntent.order||[])],
  exclude:[...(baseIntent.exclude||[])],
  excludedHats:[...(baseIntent.excludedHats||[])],
  suggestions:Array.isArray(baseIntent.suggestions)?[...baseIntent.suggestions]:undefined
 };
 const clean=normalizeProfile(profile);
 if(!clean||redo||out.backNow||via.length>0||out.stops.length>0)return out;

 const modelSugs=Array.isArray(out.suggestions)?out.suggestions:[];
 const specificModelSugs=modelSugs.filter(t=>t!=='walk');
 const explicitWant=out.want.filter(t=>!modelSugs.includes(t));
 const explicitNonWalk=explicitWant.filter(t=>t!=='walk');
 const avoid=out.avoid;
 const relax=out.relax;
 const blockCommercial=avoid.includes('spend')||Boolean(out.onlyWalk);

 const vibe=clean.vibe;
 if(vibe&&vibe!=='any'&&!avoid.includes(vibe)){
  let allowVibe=false;
  if(vibe==='dessert'){
   allowVibe=!blockCommercial&&!avoid.includes('food')&&!out.excludedHats.includes('cake')&&explicitNonWalk.length===0&&specificModelSugs.length===0;
  }else if(vibe==='busy'){
   allowVibe=!explicitWant.includes('quiet')&&!specificModelSugs.includes('quiet')&&explicitNonWalk.length===0&&specificModelSugs.length===0;
  }else if(vibe==='water'){
   allowVibe=specificModelSugs.length===0&&(explicitNonWalk.length===0||explicitNonWalk.every(t=>t==='quiet'||t==='views'));
  }else if(vibe==='quiet'){
   allowVibe=!explicitWant.includes('busy')&&!relax.includes('busy')&&!specificModelSugs.includes('busy')&&(explicitNonWalk.length===0||explicitNonWalk.every(t=>t==='water'||t==='park'||t==='views'||t==='rest'));
  }
  if(allowVibe&&!out.want.includes(vibe)){
   out.want.push(vibe);
   out.suggestions=unique([...(out.suggestions||[]),vibe]);
   out.profileVibe=vibe;
  }
 }

 const pace=clean.pace;
 if(pace==='near'&&!out.shortWalk&&!out.moreWalk&&!out.noShortWalk){
  out.softPace='near';
 }else if(pace==='far'&&!out.shortWalk&&!out.moreWalk&&!out.onlyOne&&!explicitWant.includes('rest')&&!avoid.includes('walk')){
  out.softPace='far';
 }

 return out;
}

const QUEST_POOLS={
 back:[
  {text:'回头看看走过的屋檐',reply:'来时的路，换个方向看也很好看。'},
  {text:'找一处回程才看见的小景',reply:'还好回头看了一眼，没白走。'},
  {text:'记下回程路上最顺眼的转角',reply:'收进今天的散步地图里了。'}
 ],
 water:[
  {text:'哪条船拖着我的倒影？',reply:'找到了！水面一晃，它也在晃尾巴。'},
  {text:'停下听听桥下的水声',reply:'哗啦一下，刚才的烦心事漂走了。'},
  {text:'看看水里有没有晃动的叶影',reply:'风一吹，水面像在帮我们打节拍。'}
 ],
 cake:[
  {text:'帮我挑颗草莓做帽尖',reply:'就这颗最红的，顶在帽尖正好！'},
  {text:'找一朵像奶油卷的云',reply:'软绵绵的，像刚挤好的奶油。'},
  {text:'闻闻路边飘过的甜味',reply:'借风闻一口，不用进店也很甜。'}
 ],
 dessert:[
  {text:'闻闻街角飘来的甜香',reply:'风把甜味借了我一口。'},
  {text:'帮我选个今天最甜的颜色',reply:'好眼光，帽子都跟着亮了一点。'},
  {text:'找一块像糖霜的白墙角',reply:'这抹白，看着就心情变甜。'}
 ],
 coffee:[
  {text:'找一杯像我尾巴的拉花',reply:'卷卷的奶泡，跟我尾巴一模一样！'},
  {text:'闻闻风里有没有烘焙香',reply:'醒神了，尾巴也精神起来了。'},
  {text:'帮我挑个最顺眼的杯子色',reply:'记下了，下次戴帽子按这配色来。'}
 ],
 food:[
  {text:'猜猜风里飘来的是哪道香',reply:'光是闻着，我就想再多逛半圈。'},
  {text:'帮我挑个最神气的招牌字',reply:'笔锋真好看，记进今天的路单。'},
  {text:'看看巷口升起的热气团',reply:'烟火气这么足，难怪这么热闹。'}
 ],
 park:[
  {text:'选片叶子给我当伞',reply:'这片够大，顶在头上刚好挡点光。'},
  {text:'找一扇漏出绿意的花窗',reply:'透过窗看过去，像裱好的画。'},
  {text:'找一束穿过树缝的亮光',reply:'接住这点阳光，继续往前跑！'}
 ],
 busy:[
  {text:'挑一盏最好看的红灯笼',reply:'暖烘烘的，挂在头顶像小太阳。'},
  {text:'在热闹里找个最悠闲的角落',reply:'嘿，还是你会找地方。'},
  {text:'数三件路边最鲜亮的颜色',reply:'收进眼睛里了，今天真热闹。'}
 ],
 alley:[
  {text:'帮我找一扇圆圆的窗',reply:'圆滚滚的，跟我的卷尾巴真配。'},
  {text:'看一眼白墙上晃动的树影',reply:'影子一摆一摆的，在跟我招手。'},
  {text:'找一块长着青苔的石砖',reply:'老街的小秘密，被我们发现了。'}
 ],
 rest:[
  {text:'帮我找个能歇脚的角落',reply:'在这儿喘口气，吹吹风真舒服。'},
  {text:'挑一处能看见天空的墙角',reply:'抬头看一眼，步子都轻了。'},
  {text:'数数屋檐边飘过的两片云',reply:'歇够了，随时可以再出发。'}
 ],
 views:[
  {text:'抬头看看屋檐翘起的角',reply:'弯弯的弧度，像在笑。'},
  {text:'找一处光影切过墙角的线',reply:'这一帧光影，替今天存下来了。'},
  {text:'记下这一段最顺眼的颜色',reply:'好，今晚就把这个颜色画进日记。'}
 ]
};

function hashText(s){
 let h=0;
 for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
 return h;
}

function pickFromPool(pool,seed,used){
 if(!pool.length)return null;
 const start=seed%pool.length;
 for(let step=0;step<pool.length;step++){
  const cand=pool[(start+step)%pool.length];
  if(!used.includes(cand.text))return cand;
 }
 return null;
}

function pickSideQuest(leg,{index=0,remaining=0,used=[]}={}){
 if(!leg||!leg.to)return null;
 const p=leg.to,tags=Array.isArray(p.tags)?p.tags:[],name=String(p.name||'');
 let kind='views';
 if(leg.back)kind='back';
 else if(p.hat==='cake')kind='cake';
 else if(tags.includes('dessert'))kind='dessert';
 else if(tags.includes('coffee'))kind='coffee';
 else if(tags.includes('water'))kind='water';
 else if(tags.includes('food'))kind='food';
 else if(tags.includes('park'))kind='park';
 else if(tags.includes('busy'))kind='busy';
 else if(tags.includes('quiet'))kind='alley';
 else if(tags.includes('rest'))kind='rest';
 else if(/河|桥|湖|水|船/.test(name))kind='water';
 else if(/园|林|亭/.test(name))kind='park';
 else if(/巷|弄|墙/.test(name))kind='alley';

 const primary=QUEST_POOLS[kind]||QUEST_POOLS.views;
 const fallback=kind==='views'?QUEST_POOLS.alley:QUEST_POOLS.views;
 const seed=hashText(String(p.id||name))+index+(remaining===0?1:0);
 const chosen=pickFromPool(primary,seed,used)||pickFromPool(fallback,seed,used)||primary[seed%primary.length];
 return {id:kind+'-'+(p.id||index),kind,text:chosen.text,reply:chosen.reply,final:remaining===0&&!leg.back};
}

const api={
 PROFILE_KEY,
 VIBES,
 PACES,
 CURATED_STOP_KEYS,
 curatedStopKey,
 normalizeProfile,
 encodeProfile,
 decodeProfile,
 recordProfileRecent,
 profileRecentIds,
 comboKey,
 createMemoryHistory,
 applyProfile,
 pickSideQuest
};
g.MonkeeProfile=api;
if(node)module.exports=api;
})(globalThis);
