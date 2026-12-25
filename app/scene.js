(function(g){
'use strict';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const w=g.MonkeeRun;
const A=g.Atlas;
let mapDispose=()=>{},story;
function unmount(){mapDispose();mapDispose=()=>{};story?.dispose();story=null}
function pauseMap(el,hat,message,action){
 story?.dispose();
 const main=el.closest('main');
 main.querySelector('.swap-map').hidden=true;
 main.querySelector('.replay').hidden=true;
 el.innerHTML=`<div class="offline">
  <div class="wait-spot" aria-hidden="true">
   <svg viewBox="0 0 254 112" fill="none">
    <path d="M8 79C23 60 44 76 40 87C34 99 23 76 54 80S87 110 139 95S207 73 214 44" stroke="#68a6ff" stroke-width="2.7" stroke-linecap="round" stroke-dasharray="3 7"/>
    <circle cx="8" cy="79" r="5" fill="#68a6ff"/>
    <path d="M211 28l-2-12m11 15 10-10m-7 18 12 2" stroke="#ffdf40" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M68 13Q68 24 79 25Q68 26 68 37Q67 26 56 25Q67 24 68 13" fill="#63e6a0"/>
   </svg>
   <div class="pal-pin"></div>
  </div>
  <p role="status">${message}</p>
  <button data-act="reloadMap" type="button" class="textline">${action}</button>
 </div>`;
 const buddy=Flight.actor(el.querySelector('.pal-pin'),hat);
 story={run:buddy.wait,wear:buddy.wear,dispose:buddy.stop};
 buddy.wait();
}
function mount(el,leg,options){
 unmount();
 const root=el.closest('main'),toggle=root.querySelector('.swap-map'),label=root.querySelector('.map-kind'),again=root.querySelector('.replay');
 toggle.hidden=true;again.hidden=false;
 function embed(){
  if(!el.isConnected)return;
  if(!navigator.onLine){
   label.textContent=leg.from.name+' 出发';
   pauseMap(el,options.hat,'地图暂时离线','重新载入');
   return;
  }
  const frame=document.createElement('iframe');
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allowFullscreen=true;
  frame.addEventListener('error',()=>{
   if(!frame.isConnected)return;
   label.textContent=leg.from.name+' 出发';
   pauseMap(el,options.hat,'未能打开高德地图','重新载入');
  },{once:true});
  const storyLine=Flight.storyboard(leg.from,leg.to);
  const realLine=!storyLine&&options.judge?Flight.validRealLine(leg):null;
  const available=Boolean(storyLine||realLine);
  const play=available&&!options.directions;
  toggle.hidden=!available;
  toggle.querySelector('span').textContent=play?'步行路线':'看它跑';
  again.hidden=!play;
  label.textContent=play?(realLine?'路线预览':'跑动示意'):'高德步行路线';
  if(play){story=Flight.preview(el,frame,leg,options.hat,realLine?{realLine,readyLabel:'路线预览'}:undefined);return}
  frame.title='高德地图 · 本段步行路线';
  frame.src=Suzhou.compose(leg);
  el.replaceChildren(frame);
 }
 if(!options.directions&&g.MonkeeMaps?.enabled(leg))mapDispose=g.MonkeeMaps.open(el,leg,embed,options);
 else embed();
}
function practice(){
 return `<div class="practice-art"><div class="paper-game">${A.mapHero()}<div class="city-pin pal-pin"></div></div><span>离线试走 · 虚构街区</span></div>`;
}
function rehearse(root,hat){
 const guide=root.querySelector('.pal-pin');
 const buddy=Flight.actor(guide,hat);
 const line=[[19,84],[30,77],[40,73],[48,66],[55,67],[52,74],[64,78],[73,71]];
 const run=()=>buddy.run(p=>{
  const f=p*(line.length-1),i=Math.min(line.length-2,Math.floor(f));
  const [x,y]=line[i],[u,v]=line[i+1];
  guide.style.left=x+(u-x)*(f-i)+'%';guide.style.top=y+(v-y)*(f-i)+'%';
  return Math.sign(u-x);
 });
 story={run,dispose:buddy.stop,wear:buddy.wear};run();
}
function replay(){if(story)story.run();else g.MonkeeMaps?.replay()}
function wear(hat){if(story)story.wear(hat);else g.MonkeeMaps?.wear(hat)}
const flash=(x,y,s)=>A.at(x,y,s,A.flash);
function streetScene(place,spot){
 const shop=place.hat==='coffee'||(['cake','teacup','duck','osmanthus','lantern'].includes(place.hat)&&!place.tags.includes('water'));
 const berry=place.hat==='cake',dark=place.hat==='duck'||place.hat==='lantern',brew=place.hat==='coffee';
 const accent=dark?'#ea5539':berry?'#fe7591':brew?'#c97b42':'#25b780',shade=dark?'#942b2c':berry?'#b73c66':brew?'#6e3b1f':'#176550';
 const star=`${flash(36,77,.56)}${flash(309,48,.4)}${flash(260,27,.28)}`;
 const talisman={cake:'莓   果',teacup:'茶   事',coffee:'咖   啡',duck:'老   灶',osmanthus:'桂   香',lantern:'面   记'}[place.hat];
 const arc=`<defs>
 <radialGradient id="nightmarket" cx="48%" cy="56%" r="55%"><stop stop-color="${accent}" stop-opacity=".72"/><stop offset="1" stop-color="${shade}" stop-opacity="0"/></radialGradient>
 <linearGradient id="warm" x2="0%" y2="100%"><stop stop-color="#2b1d32"/><stop offset=".54" stop-color="#56333b"/><stop offset="1" stop-color="#df9363"/></linearGradient>
 <radialGradient id="bulb"><stop stop-color="#fff9bf"/><stop offset="1" stop-color="#ffb132" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="180" cy="179" rx="178" ry="161" fill="url(#nightmarket)"/>
 ${A.repeat(36,i=>`<circle cx="${(i*91)%327+16}" cy="${(i*37)%156+11}" r="${.5+(i%3)*.39}" fill="#ffda91" opacity="${.25+i%3*.23}"/>`)}
 <ellipse cx="179" cy="298" rx="157" ry="12" fill="#ff8a52" opacity=".18"/>
 <path d="M38 113L55 82L127 77H247L303 88L326 130Z" fill="${shade}"/>
 <g><rect x="50"  y="95" width="260" height="201" rx="9" fill="#b48978"/><path d="M51 97H305V289H51Z" fill="#ffedc9"/>
 <rect x="67" y="133" width="222" height="144" rx="2" fill="#513c47"/>
 <path fill="url(#warm)" d="M75 160h89v104H75zM172 160h109v104H172z"/>
 <path d="M73 175H283M102 166V263M253 166V261" stroke="#725764" stroke-width="4"/>
 <path d="M77 223l31-40h11l-42 55m190-59-51 66h20l38-52" fill="#efe0e1" opacity=".12"/>
 <rect x="127" y="41" width="106" height="62" rx="27" fill="#593f46"/>
 <rect x="127" y="37" width="106" height="62" rx="27" fill="#fff4d9" stroke="#422c3a" stroke-width="3"/>
 ${A.at(141,47,.78,w.renderHatInnerSVG(place.hat,'sign'))}
 <path d="M50 102H307L330 153H27Z" fill="#773f3a"/>
 ${A.repeat(9,i=>`<path d="M${55+i*27.78} 96L${27+i*34} 142v6q17 26 34 0v-6L${55+(i+1)*27.78} 96Z" fill="${i%2?'#cda680':shade}"/><path d="M${55+i*27.78} 96L${27+i*34} 141q17 27 34 0L${55+(i+1)*27.78} 96Z" fill="${i%2?'#fff6d9':accent}"/>`)}
 <rect x="55" y="91" width="250" height="7" rx="3.5" fill="${shade}"/>
 ${A.repeat(16,i=>`<circle cx="${53+i*17}" cy="148" r="1.7" fill="#fff8c7"/>`)}
 <path d="M73 204H281" stroke="#efb572" stroke-width="4"/>
 ${[113,138,207,234].map((x,i)=>A.at(x,199,.72,`<rect x="-7" y="-${i%2?16:22}" width="15" height="${i%2?22:28}" rx="3" fill="${i%2?'#edcc9c':'#bf6370'}"/><path d="M-7 0h15M-6 -7H7" stroke="#fff0ba" stroke-width="3"/>`)).join('')}
 ${[91,268].map(x=>A.at(x,158,1,'<circle cy="26" r="36" fill="url(#bulb)" opacity=".7"/><path d="M0 0V24" stroke="#edb560" stroke-width="2"/><circle cy="25" r="9" fill="#ffbf26"/><ellipse rx="6" ry="4" cy="28" fill="#fff1a3"/>')).join('')}
 ${[0,1,2].map(i=>A.at(91+i*55,208,.65,w.renderHatInnerSVG(place.hat,'display'+i))).join('')}
 <rect x="72" y="248" width="219" height="45" rx="2" fill="${shade}"/>
 <rect x="63" y="240" width="235" height="11" rx="4" fill="#ffe5ae"/>
 ${A.repeat(13,i=>`<path d="M${78+i*16} 254v35" stroke="${accent}" stroke-width="13"/>`)}
 </g>`;
 const water=`<defs><linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#247cad"/><stop offset="1" stop-color="#112a54"/></linearGradient></defs>
 <circle cx="196" cy="120" r="91" fill="#ffdf4c"/>
 <path d="M78 152Q123 51 194 130Q259 86 309 165V218H51Z" fill="#2ca681"/>
 <path d="M26 185Q65 119 125 152T240 151Q289 143 335 185L332 211H25Z" fill="#15674d"/>
 <path d="M16 176H343L355 238L315 276H50L4 216Z" fill="url(#lake)"/>
 ${A.tree(65,182,.86,1)}${A.tree(93,170,.61,0)}${A.house(136,169,.55)}${A.tower(232,172,.72)}
 ${A.house(282,171,.52)}${A.tree(323,180,.77,0)}${A.tree(297,176,.57,1)}
 <path d="M30 181H329M18 188H142M263 214H340M155 227H203M86 209H109M80 232H132M250 193H293M61 220H70M207 200H217" stroke="#88dcff" stroke-width="3" stroke-linecap="round"/>
 <g class="skiff">${A.boat(130,211,.67,0)}</g>
 ${A.bridge(177,263,1.07)}
 ${A.tree(37,269,1.32,1)}${A.tree(326,267,1.13,0)}
 <path d="M61 280Q70 263 98 280L144 292H50ZM211 290L282 271 308 288Z" fill="#154632"/>
 ${A.at(182,287,.58,'<path d="M-79 -2h44m25 -13h23m21 24h35" stroke="#397cc1" stroke-width="4" stroke-linecap="round"/>')}
 `;
 const bush=(x,flip)=>`<g transform="translate(${x} 253) scale(${flip} 1)">
 <path d="M-22 48L-29 4H30L20 48Z" fill="#c05542"/><path d="M-22 48L-29 4H6L11 48Z" fill="#f47746"/>
 <rect x="-32" y="3" width="64" height="12" rx="3" fill="#ffad65"/>
 <path d="M-21 3Q-61 -31-30 -30Q-11 -27 -10 -11Q-20 -53 1 -57Q16 -59 6 -14Q37 -49 35 -22L21 3" fill="#12845c"/>
 <path d="M-27 3Q-50 -30-27 -22Q-16 -19 -8 -2Q-25 -44-2 -35Q11 -31 6 0Q31 -35 25 -7L19 3" fill="#80cb42"/>
 <path d="M-22 -9l6 9m13-22 3 19" stroke="#d8f877" stroke-width="3" stroke-linecap="round"/></g>`;
 const tail=`<g transform="translate(${[74,178,286][spot]} ${shop?259:255}) scale(${spot===2?-1:1} 1)"><g class="curl"><path id="purple-tail" d="M0 4C-36 -20 6 -68 22 -40S-1 -12 3 -29" fill="none" stroke="#231c39" stroke-width="14" stroke-linecap="round"/><path d="M0 4C-36 -20 6 -68 22 -40S-1 -12 3 -29" stroke="#ba9aff" stroke-width="9" fill="none" stroke-linecap="round"/></g></g>`;
 const shelf=shop?`${bush(53,1)}${bush(306,-1)}<rect x="133" y="244" width="94" height="53" rx="5" fill="#fff3d5" stroke="#613933" stroke-width="3"/><rect x="138" y="249" width="84" height="43" rx="3" fill="none" stroke="${shade}"/>
 <text x="180" y="277" fill="${shade}" text-anchor="middle" font-size="19" font-weight="750" font-family="Songti SC,serif" letter-spacing="1">${talisman}</text>
 <circle cx="147" cy="271" r="2" fill="${accent}"/><circle cx="213" cy="271" r="2" fill="${accent}"/>`:
 `${A.tree(55,284,.72)}${A.tree(309,292,.81,1)}${A.tree(89,294,.45,1)}${A.tree(279,286,.53,0)}${A.boat(186,263,.59,5)}`;
 return `<svg class="street" viewBox="0 0 360 345" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${star}
 <ellipse cx="179" cy="294" rx="162" ry="15" fill="#171625"/>
 ${shop?arc:water}${tail}${shelf}<path d="M46 314H122M256 316H304M182 310h15" stroke="#4c4a61" stroke-width="3" stroke-linecap="round"/></svg>`;
}
g.Stage={pauseMap,practice,rehearse,mount,unmount,wear,replay,streetScene,reduced};
})(globalThis);
