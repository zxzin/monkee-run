(function(g){
'use strict';
// Only customize a map built by the official JS API. The embedded service remains independent.
const settings=document.querySelector('meta[name="amap-browser"]');
let library,active,loadingLeg=null;
// Keep the choice within this visit. Each fresh launch starts on AMap's standard 2D map.
const primary=settings?.dataset.style||'normal';
let style=primary;
const nextStyle=()=>style==='dark'?primary:'dark';
const styleAction=()=>!active?.change?'':style!=='dark'?'切换到夜间地图':primary==='normal'?'切换到标准地图':'切回默认地图';
function loadAPI(){
 if(g.AMap?.Map)return Promise.resolve(g.AMap);
 if(library)return library;
 library=new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  const timeout=setTimeout(fail,8500);
  function fail(){clearTimeout(timeout);tag.remove();library=null;reject(Error('map unavailable'))}
  g._AMapSecurityConfig={serviceHost:location.origin+'/_AMapService'};
  g.monkeeMapLoaded=()=>{clearTimeout(timeout);resolve(g.AMap)};
  tag.referrerPolicy='strict-origin-when-cross-origin';
  tag.src='https://webapi.amap.com/maps?v=2.0&key='+encodeURIComponent(settings.content)+'&plugin=AMap.Walking&callback=monkeeMapLoaded';
  tag.onerror=fail;document.head.append(tag);
 });
 return library;
}
// Drive the avatar by arc length along the selected walking route, never between POIs.
function along(line){
 const sums=[0];
 for(let i=1;i<line.length;i++){
  const x=(line[i][0]-line[i-1][0])*94900,y=(line[i][1]-line[i-1][1])*111000;
  sums.push(sums.at(-1)+Math.hypot(x,y));
 }
 if(!(sums.at(-1)>0))throw Error('empty route');
 const at=pct=>{
  if(pct>=1)return line.at(-1);
  const d=Math.max(0,pct)*sums.at(-1);
  let low=0,high=sums.length-1;
  while(high-low>1){const m=(high+low)>>1;if(sums[m]<=d)low=m;else high=m}
  const t=(d-sums[low])/(sums[high]-sums[low]);
  return line[low].map((q,i)=>q+(line[high][i]-q)*t);
 };
 at.sums=sums;
 return at;
}
async function walk(sdk,leg,signal){
 if(!sdk.Walking&&sdk.plugin)await new Promise(ok=>sdk.plugin('AMap.Walking',ok));
 if(signal.aborted)throw Error('cancelled');
 return new Promise((ok,fail)=>{
  let planner;try{planner=new sdk.Walking({})}catch{fail(Error('sdk setup'));return}
  signal.addEventListener('abort',()=>{planner.clear?.();fail(Error('cancelled'))},{once:true});
  planner.search(leg.from.point,leg.to.point,(status,result)=>{
   if(signal.aborted)return;
   try{
    const plan=result?.routes?.[0];
    if(status!=='complete'||!plan?.steps?.length)throw Error('no route');
    const line=plan.steps.flatMap(step=>step.path.map(q=>[q.getLng(),q.getLat()]));
    if(line.some(p=>!p.every(Number.isFinite))||![plan.distance,plan.time].every(n=>Number.isFinite(+n)&&n>0))throw Error('invalid route');
    ok({line,meters:Math.round(plan.distance),seconds:Math.ceil(plan.time)});
   }catch{fail(Error(status==='complete'?'walking result':'walking unavailable'))}
  });
 });
}
function open(el,leg,embed,{resolve,past,hat,onWalking}){
 const c=new AbortController();
 delete el.dataset.fault;
 let map,body,closed=false,timer,owned,buddy;
 loadingLeg=leg;
 const destroy=()=>{
  if(closed)return;
  closed=true;c.abort();clearTimeout(timer);buddy?.stop();
  if(loadingLeg===leg)loadingLeg=null;
  if(active===owned)active=null;
  map?.destroy();body?.remove();el.closest('main')?.classList.remove('onmap');
 };
 function fallback(error){
   if(closed)return;
   const codes=['no route','invalid route','walking unavailable','map unavailable','empty route','init','walking result','sdk setup','fitting'];
   el.dataset.fault=codes.includes(error?.message)?error.message:error?.name==='TypeError'?'type':'timeout';
   destroy();embed()
 }
 timer=setTimeout(fallback,11800);
 loadAPI().then(async sdk=>{
  if(closed)return;
  const route=leg.line?leg:await (settings.dataset.walking==='sdk'?walk(sdk,leg,c.signal):resolve(c.signal));
  if(closed||!el.isConnected)return;
  const line=route.line,position=along(line);
  body=document.createElement('div');body.className='map-canvas';el.append(body);
  map=new sdk.Map(body,{viewMode:'2D',mapStyle:'amap://styles/'+style,zoom:16,center:line[0],resizeEnable:true,rotateEnable:false,pitchEnable:false});
  // Keep every walking turn supplied by AMap. A single cased polyline prevents stacked, muddy edges.
  function addLine(path,previous=false){
   const shape=new sdk.Polyline({path,zIndex:previous?30:41,strokeColor:previous?'#59da93':Flight.ink.blue,
    strokeWeight:previous?3:Flight.ink.width,strokeOpacity:previous?.80:1,isOutline:true,
    outlineColor:'#ffffff',borderWeight:1.5,lineJoin:'round',lineCap:'round',showDir:false});
   map.add(shape);return shape;
  }
  for(const prev of past)if(prev.line?.length>1)addLine(prev.line,true);
  const live=addLine(line);
  function pin(point,cls,level,anchor='center'){
   const content=document.createElement('div');content.className='city-pin '+cls;
   const mark=new sdk.Marker({position:point,content,anchor,zIndex:level,bubble:true,clickable:false});
   map.add(mark);return [mark,content];
  }
  pin(line[0],'origin',70);pin(line.at(-1),'secret',71);
  const mark=pin(line[0],'pal-pin',90,'bottom-center');
  buddy=Flight.actor(mark[1],hat);
  function run(){
   const side=Math.min(88,Math.floor(el.clientWidth*.24));
   map.setFitView([live],true,[Math.min(114,el.clientHeight*.37),side,63,side],18);
   buddy.run(p=>{
    if(closed)return 0;
    const point=position(p);
    mark[0].setPosition(point);
    const behind=position(p-.011),ahead=position(p+.011);
    const dx=(ahead[0]-behind[0])*.854,dy=ahead[1]-behind[1];
    return dx/(Math.hypot(dx,dy)||1);
   });
  }
  map.on('complete',()=>{
   if(closed||owned)return;
   try{
   clearTimeout(timer);
   if(loadingLeg===leg)loadingLeg=null;
   el.querySelector('.unfold')?.remove();
   el.closest('main').classList.add('onmap');
   el.closest('main').querySelector('.map-kind').textContent=leg.from.name+' 出发';
   onWalking(route);
   const change=typeof map.setMapStyle==='function'?()=>{
    const next=nextStyle();
    map.setMapStyle('amap://styles/'+next);
    style=next;
   }:null;
   active=owned={run,wear:buddy.wear,change};run();
   }catch{fallback(Error('fitting'))}
  });
 }).catch(fallback);
 return destroy;
}
g.MonkeeMaps={styleAction,toggleStyle:()=>active?.change?.(),enabled:leg=>!!(settings?.content&&leg.to.point),loading:leg=>!!leg&&loadingLeg===leg,open,replay:()=>active?.run(),wear:id=>active?.wear(id),along};
})(window);
