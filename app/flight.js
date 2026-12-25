(function(g){
'use strict';
// Choreography for the curated Suzhou story only. It is never a route or an estimate.
// Each stop joins the same continuous sequence of street corners as its neighbours.
const corners=[
 ['bridge',120.62720,31.32235],['museum',120.62792,31.32259],
 ['',120.62874,31.32276],['north',120.62927,31.32292],
 ['',120.62931,31.32243],['library',120.62956,31.32181],
 ['lion',120.62980,31.32085],['coffee',120.62996,31.3204],
 ['',120.63013,31.31976],['west',120.63041,31.31855],
 ['',120.63162,31.31881],['food',120.63280,31.31904],
 ['boat',120.63258,31.31867],['',120.63271,31.31784],
 ['tea',120.63311,31.31664],['',120.63324,31.31578],
 ['sugar',120.63354,31.31513],['alley',120.63269,31.31497]
];
function storyboard(from,to){
 if(!from.district||!to.district)return null;
 const index=id=>corners.findIndex(([key])=>key===id);
 const branch=p=>['gate','ice'].includes(p.id);
 const a=index(branch(from)?'north':from.id),b=index(branch(to)?'north':to.id);
 if(a<0||b<0)return null;
 const via=corners.slice(Math.min(a,b),Math.max(a,b)+1).map(x=>x.slice(1));
 if(a>b)via.reverse();
 if(branch(from)&&branch(to))return [from.point,to.point];
 if(branch(from))via.unshift(from.point,[120.63023,31.32316]);
 if(branch(to))via.push([120.63023,31.32316],to.point);
 return via;
}
const rad=Math.PI/180;
function view(line,w,h){
 const lng=line.map(p=>p[0]),lat=line.map(p=>p[1]);
 const x=(Math.min(...lng)+Math.max(...lng))/2,y=(Math.min(...lat)+Math.max(...lat))/2;
 const scale=Math.cos(y*rad),dx=Math.max(...lng)-Math.min(...lng),dy=(Math.max(...lat)-Math.min(...lat))/scale;
 const fit=Math.min(Math.max(80,w-162)/(dx||.00001),Math.max(34,h-199)/(dy||.00001));
 const z=Math.max(11,Math.min(18,Math.floor(Math.log2(fit*360/256))));
 const k=256*2**z/360,cy=y+Math.min(24,h*.05)*scale/k;
 const url=new URL('https://www.amap.com/ssr/embed/view');
 url.search=new URLSearchParams({lng:x.toFixed(7),lat:cy.toFixed(7),zoom:z,platform:'pc',src:'monkee.run'});
 return {url:url.href,points:line.map(([u,v])=>[w/2+(u-x)*k,h/2+(cy-v)*k/scale])};
}
const ink=Object.freeze({blue:'#137bfa',width:5});
const atlas=g.IslandFrames,image=new Image();
image.src=atlas.src;
function actor(container,hat){
 container.innerHTML='<span class="paw-shadow"></span><div class="stride"><canvas role="img" aria-label="Monkee"></canvas><span class="outfit"></span></div>';
 const rig=container.querySelector('.stride'),canvas=rig.querySelector('canvas'),outfit=rig.querySelector('.outfit');
 const {W,H,columns,tracks,poses}=atlas;
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');
 let frame,timer,face=1,showing=-1,worn='',idx=tracks.idle[0];
 function paint(i){
  idx=i;
  if(!image.naturalWidth)return;
  const id=i+(worn?poses.length:0);
  if(showing===id)return;
  showing=id;
  ctx.clearRect(0,0,W,H);
  ctx.drawImage(image,id%columns*W,Math.floor(id/columns)*H,W,H,0,0,W,H);
  const [x,y,angle]=poses[i];
  outfit.style.left=(x/W*100)+'%';
  outfit.style.top=(y/H*100)+'%';
  outfit.style.transform='translate(-50%,-81%) rotate('+angle+'rad)';
  container.style.setProperty('--land',Math.max(.53,Math.min(1,(y-68)/52)).toFixed(2));
 }
 function ready(){paint(idx)}
 function wear(id){
  worn=id&&id!=='none'&&Object.hasOwn(MonkeeRun.HAT_META,id)?id:'';
  outfit.innerHTML=worn?`<svg viewBox="0 -6 100 63" aria-hidden="true">${MonkeeRun.renderHatInnerSVG(worn)}</svg>`:'';
  paint(idx);
 }
 wear(hat);
 function stop(){
  cancelAnimationFrame(frame);clearTimeout(timer);image.removeEventListener('load',ready);
 }
 function relax(n){
  if(!container.isConnected)return;
  const [first,count]=tracks.idle;
  paint(first+n%count);
  if(!Stage.reduced())timer=setTimeout(()=>relax(n+1),96);
 }
 function wait(){
  stop();
  if(!image.naturalWidth)image.addEventListener('load',ready,{once:true});
  relax(0);
 }
 function run(place,time=3900){
  stop();
  if(!image.naturalWidth)image.addEventListener('load',ready,{once:true});
  const reduced=Stage.reduced(),start=performance.now()+145;
  let turn=0;
  container.classList.remove('settled');
  const [run0,beats]=tracks.run,[land]=tracks.land,[win]=tracks.win,[idle]=tracks.idle;
  function draw(now){
   if(!container.isConnected)return;
   const elapsed=now-start;
   const pct=reduced?1:Math.min(1,Math.max(0,elapsed/time));
   const p=pct-Math.sin(pct*2*Math.PI)*.52/(2*Math.PI);
   const direction=place(p);
   if(direction*face<-.36){
    // Ignore tiny reversals on adjacent points, turn on sustained changes in heading.
    if(!turn)turn=now;
    if(elapsed<=0||now-turn>=82){face=-face;turn=0}
   }else turn=0;
   rig.style.transform=face<0?'scaleX(-1)':'';
   if(reduced){container.classList.add('settled');paint(idle);return}
   if(elapsed<0)paint(idle);
   else if(pct<1)paint(run0+Math.floor(elapsed/565*beats)%beats);
   else{
    const after=elapsed-time;
    if(after<162)paint(land+Math.floor(after/27));
    else if(after<642)paint(win+Math.floor((after-162)/48));
    else{container.classList.add('settled');relax(0);return}
   }
   frame=requestAnimationFrame(draw);
  }
  draw(performance.now());
 }
 return {run,stop,wear,wait};
}
function validRealLine(leg){
 if(!leg||leg.allowance||!(leg.meters>0)||!Array.isArray(leg.line)||leg.line.length<3)return null;
 const pts=leg.line;
 for(let i=0;i<pts.length;i++){
  const p=pts[i];
  if(!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||!Number.isFinite(p[1]))return null;
  if(p[0]<120.29||p[0]>120.99||p[1]<31.03||p[1]>31.58)return null;
 }
 let span=0;
 for(let i=1;i<pts.length;i++)span+=Math.hypot((pts[i][0]-pts[i-1][0])*94900,(pts[i][1]-pts[i-1][1])*111000);
 return span>5?pts:null;
}
function preview(el,frame,leg,hat,opts={}){
 const isReal=Array.isArray(opts?.realLine)&&opts.realLine.length>=3;
 const line=isReal?opts.realLine:storyboard(leg.from,leg.to);
 const readyLabel=opts?.readyLabel||'跑动示意';
 let pal,timer,delay,lastURL,dead=false;
 const dock=el.closest('main'),label=dock.querySelector('.map-kind'),replay=dock.querySelector('.replay');
 const retry=document.createElement('button');
 retry.type='button';retry.dataset.act='reloadMap';retry.className='retry-preview';retry.textContent='重试';retry.hidden=true;
 replay.before(retry);
 const layer=document.createElement('div');layer.className='story-path';
 const guide=document.createElement('div');
 guide.className='city-pin pal-pin';
 const buddy=actor(guide,hat);
 frame.inert=true;frame.title=isReal?'高德地图 · 路线预览':'高德地图 · 苏州街区视野';
 function layout(){
  if(dead||!el.isConnected)return;
  const w=el.clientWidth,h=el.clientHeight;
  if(!w||!h)return;
  const {url,points}=view(line,w,h);
  const [x,y]=points[0],[u,v]=points.at(-1);
  // Keep original walking turn corners for real AMap polylines; round joins only on illustrated storyboards.
  let d='M'+points[0].join(' ');
  if(isReal){
   for(let i=1;i<points.length;i++)d+=' L'+points[i].join(' ');
  }else{
   for(let i=1;i<points.length-1;i++){
    const [a,b]=points[i];
    const toward=([x,y])=>{
     const t=Math.min(.38,5/(Math.hypot(x-a,y-b)||1));
     return (a+(x-a)*t)+' '+(b+(y-b)*t);
    };
    d+=' L'+toward(points[i-1])+' Q'+a+' '+b+' '+toward(points[i+1]);
   }
   d+=' L'+u+' '+v;
  }
  layer.innerHTML=`<svg width="100%" height="100%" aria-hidden="true">
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="${d}" stroke="white" stroke-width="${ink.width+3}"/>
  <path class="ink" d="${d}" stroke="${ink.blue}" stroke-width="${ink.width}"/>
  </g></svg>
  <span class="city-pin origin" style="left:${x}px;top:${y}px"></span>
  <span class="city-pin secret" style="left:${u}px;top:${v}px"></span>`;
  layer.append(guide);
  const route=layer.querySelector('.ink'),len=route.getTotalLength();
  function place(p){
   const q=route.getPointAtLength(len*p);
   const ahead=route.getPointAtLength(len*p+4);
   guide.style.transform=`translate3d(${q.x}px,${q.y}px,0) translate(-50%,-100%)`;
   return (ahead.x-q.x)/4;
  }
  place(0);
  pal=()=>{clearTimeout(timer);buddy.run(place,Math.min(5100,2650+len*4.3))};
  if(lastURL===url){if(!layer.hidden)pal();return}
  lastURL=url;
  buddy.stop();clearTimeout(timer);
  layer.hidden=true;replay.hidden=true;retry.hidden=true;
  label.textContent='载入地图中';
  clearTimeout(delay);
  delay=setTimeout(()=>{
   if(dead||!layer.hidden||!frame.isConnected)return;
   label.textContent='地图加载较慢';retry.hidden=false;
  },6000);
  frame.onload=()=>{
   if(dead||!frame.isConnected||lastURL!==url)return;
   clearTimeout(delay);retry.hidden=true;replay.hidden=false;label.textContent=readyLabel;
   layer.hidden=false;timer=setTimeout(pal,Stage.reduced()?0:620);
  };
  frame.src=url;
 }
 el.replaceChildren(frame,layer);
 const observer=new ResizeObserver(layout);observer.observe(el);
 return {run:()=>{if(!layer.hidden)pal?.()},wear:buddy.wear,dispose:()=>{dead=true;clearTimeout(delay);retry.remove();frame.onload=null;observer.disconnect();clearTimeout(timer);buddy.stop()}};
}
g.Flight={ink,actor,storyboard,validRealLine,view,preview};
})(globalThis);
