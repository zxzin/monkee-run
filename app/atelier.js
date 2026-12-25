/* Monkee Run, an interactive pop-up atlas */
(function(g) {
'use strict';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const at=(x,y,s,content,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${content}</g>`;
const ink='#181421',banana='#ffdf40',cream='#fff5d9';
const wordmark=`<svg role="img" aria-label="Monkee Run" class="signature" viewBox="0 0 245 60">
<g fill="#f8f7f2" transform="translate(1 7)">
<path d="M1 36V10h9v3c3-4 10-6 14 0 6-7 19-5 19 5v18H33V21c0-5-6-5-6 0v15h-10V21c0-5-6-5-6 0v15Z"/>
<path fill-rule="evenodd" d="M58 9a14 14 0 1 1-.01 0ZM58 18a4.1 5.1 0 1 0 .01 0Z"/>
<path d="M73 36V10h9v3c5-7 17-5 17 5v18H89V22c0-6-6-6-6 0v14ZM101 36V0h10v18l6-8h12l-10 12 10 14h-12l-6-10v10Z"/>
${[126,153].map(x=>`<path transform="translate(${x} 0)" fill-rule="evenodd" d="M10 25c.3 5 6.7 6.5 9.5 2.3l8.2 3.4C22 41 0 39 0 23 0 4 29 4 28 25ZM10 20h8.5c-.7-5-7.4-5-8.5 0Z"/>`).join('')}
</g>
<g fill="none" stroke="#ffdf40" stroke-linecap="round" stroke-linejoin="round" transform="translate(185 24) rotate(-12)">
<path stroke-width="6.4" d="M3 4L-2 22Q6 -1 16 3 M21 5C11 25 19 28 32 5Q21 31 37 19L43 6L37 23C44 8 61 -6 53 13Q46 29 61 16"/>
<path stroke-width="3" d="M1 30Q20 25 48 28"/>
</g></svg>`;
function speckle(id){
 return `<filter id="${id}-ink" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
 <feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" stitchTiles="stitch"/>
 <feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".34"/></feComponentTransfer></filter>`;
}
const tree=(x,y,r,type=0)=>{
 const [light,shade,bud]=[['#a4d640','#268654','#ecfd7d'],['#33bf86','#136c59','#9ee77c'],['#fcd551','#ee8032','#fff1ad'],['#ff9587','#e75358','#ffd4a3']][type];
 return at(x,y,r,`<ellipse cx="4" cy="-1" rx="25" ry="7" fill="#161135" opacity=".27"/>
 <path fill="#312135" d="M-4 0l1-53h6l1 53z"/><path fill="${shade}" d="M0 -17c-15 3-28-6-26-19 0-6 1-11 6-15-1-19 10-29 20-29 13 0 21 11 21 29 14 18 4 35-21 34"/>
 <path fill="${light}" d="M-23 -26c-5-3-5-18 3-25-1-19 10-29 20-29 9 0 12 7 12 16s-3 24-12 31q-10 9-23 7"/>
 <path d="M-1 -14v-40m0 17 10-10M0-29l-12-11" fill="none" stroke="#202733" stroke-width="3" stroke-linecap="round"/>
 <path d="M-12-51q-4-4 0-8m4-4 4-6" fill="none" stroke-width="3" stroke-linecap="round" stroke="${bud}"/>`)
};
function tower(x,y,r=1){
 return at(x,y,r,`<path d="M-54 -2L-10 -12 98 3 24 20Z" fill="#22204c" opacity=".26"/>
 <path d="M0-226V-159" stroke="#665473" stroke-width="5" stroke-linecap="round"/><circle cy="-214" r="6" fill="${banana}"/><circle cy="-201" r="7" fill="#ba6926"/>
 ${repeat(4,i=>at(0,-i*43,[1.07,.96,.87,.74][i],`<path fill="#db5b39" d="M-43-59L49-63 46-6 12 4-43-6Z"/>
  <path fill="#fbdbc0" d="M-40-44L13-39V-9L-40-18"/><path fill="#9b3d35" d="M10-39L45-48V-13L10-3Z"/>
  <path d="M-30-43v27m16-25v27M4-41v30m19-34v26m13-31v26" stroke="${ink}" stroke-width="6"/>
  <path fill="#5e5a73" d="M-79-70Q-37-54 1-95Q30-65 78-76Q69-48 10-31Q-49-36-79-70Z"/>
  <path d="M1-95Q19-62 67-69Q48-45 11-38" fill="#343048"/>
  <path d="M-78-70Q-50-51 12-43Q62-57 78-76Q70-48 10-30Q-54-35-78-70Z" fill="#18162b"/>
  <path d="M-71-67Q-47-54 11-44Q52-53 72-72" fill="none" stroke="#a599ae" stroke-width="3"/>
  <path d="M-53-46v12m109-19v14" stroke="${banana}" stroke-width="5" stroke-linecap="round"/>`))}`);
}
const house=(x,y,r)=>at(x,y,r,`<path d="M-62 3L15 18L92-5L29-22Z" fill="#312747" opacity=".35"/>
 <path fill="#fff5e0" d="M-55-6V-53l88 10v56Z"/><path fill="#bfb2c7" d="M32 13V-44L51-77 76-45V0Z"/>
 <path d="M-56-34L32-18M-57-7L32 10 76-3" stroke="#332d3f" stroke-width="6" fill="none"/>
 <path d="M-61-57L-31-85 55-78 29-42Z" fill="#585573"/>
 <path d="M-39-77L40-71M-45-70L31-62M-51-63L24-53" stroke="#73708b" stroke-width="2.5"/>
 <path d="M-67-60L27-47 51-74 80-50M-38-87L55-79" stroke="#272238" stroke-width="8" fill="none"/>
 <path d="M-41-25V-5m16-18v19m18-14v16M13-16V6M53-42v22" stroke="#443143" stroke-width="10"/>
 <path d="M-39-28L-5-23" stroke="#fcbd4d" stroke-width="4"/>
 <path d="M-60-51V-26m85-17v23" stroke="#311d34" stroke-width="2"/><g fill="#f65740"><ellipse cx="-60" cy="-34" rx="8" ry="11"/><ellipse cx="25" cy="-25" rx="8" ry="11"/></g>`);
const boat=(x,y,r,angle=0)=>at(x,y,r,`<path fill="none" stroke="#e7fcff" stroke-linecap="round" stroke-width="2.5" d="M-64 -2l17 4m-5 6 24 1m39 4 32-6"/>
 <path fill="${ink}" d="M-46 -8C-32 11 33 13 48-8Q2-4-46-8"/>
 <path d="M-37 -6Q2-1 38-6" stroke="#faab42" stroke-width="5"/>
 <path d="M-19-6q3-13 12-14h22q-8 4-8 15M7-5q3-17 11-15l7 14" fill="#ffedbc"/>
 <path d="M8-5q4-16 10-13l7 12" fill="#342937"/>
 <path d="M-39-23L-29 3" stroke="#291f2b" stroke-width="3"/>`,angle);
const bridge=(x,y,r,angle=0)=>at(x,y,r,`<path d="M-75 0L-82-4C-49-46 30-55 72-12L82-6V14L55 20C27-21-20-13-39 23L-77 10Z" fill="#847896"/>
 <path d="M-79 2Q-6-66 80-6V15L56 19Q1-36-39 22L-76 11Z" fill="#fff0c7"/>
 <path d="M-84 5Q-6-63 85-3M-77-6Q0-68 75-14" fill="none" stroke="#473449" stroke-width="3"/>
 ${repeat(9,i=>`<path d="M${-76+i*19} ${Math.round(-38+24*((i-4)/4)**2)-i*.45}v15" stroke="#42344d" stroke-width="4" stroke-linecap="round"/>`)}`,angle);
const flag=(x,y,r)=>at(x,y,r,`<ellipse rx="38" ry="10" fill="#0b0923" opacity=".19"/>
 <path d="M0-115a47 47 0 0 0-48 47Q-46-44-3 1Q1 6 6 0C27-23 50-47 50-71C50-98 28-118 0-115" fill="#0d3aa8"/>
 <path fill="#236bff" d="M-5-120C-35-120-54-97-54-71Q-54-43-5 0Q44-44 44-71C44-97 23-120-5-120Z"/>
 <circle cx="-5" cy="-72" r="21" fill="#fff"/>
 <path d="M-37-93Q-29-105-17-107" stroke="#a9dbff" stroke-width="6" fill="none" stroke-linecap="round"/>`,11);
function mapPrint(){
 let state=193;
 const rand=()=>((state=(state*48271)%2147483647)/2147483647);
 let blocks='';
 for(let j=-3;j<11;j++){
  for(let i=-1;i<16;i++){
   const x=i*51+(j%2)*13,y=j*35;
   const u=Math.floor(19+rand()*26),v=Math.floor(15+rand()*16);
   blocks+=`<path d="M${x} ${y}h${u}v${v}h-${Math.floor(u*.55)}v-6H${x}Z" fill="${rand()>.45?'#ded2ba':'#e9dfcd'}"/>`;
  }
 }
 const river='M-26 111C38 154 89 72 150 85S250 164 306 126S335 56 400 70S459 157 530 151S638 95 705 117';
 const branch='M135 80Q190 40 181 -25M368 66L373 -30M597 132Q583 213 553 300';
 const town=`<rect width="672" height="280" fill="#fff5dd"/>
 <g transform="rotate(-8 336 140)">${blocks}</g>
 <g fill="#a2da87"><path d="M-4 5L32-6L121 21 80 89 5 91ZM13 186L52 181 81 267H7ZM171 281L209 230 294 256 380 222 481 295ZM471 0L489 59 619 80 622-3ZM569 229L612 196 677 223V280H552Z"/>
 <path d="M313 124L354 91L397 108L381 161L344 176Z"/></g>
 <path fill="#6cc295" d="M27 40L41 12 81 27 75 50ZM367 282L404 242 436 274ZM641 223L675 249V280H605Z"/>
 <path d="M-21 205L139 125 229 49 295 31 389 126 605 97 697 149M24-9L199 302M614 -33L565 142L469 290M-10 22L103 57L197 19L272 117L302 258M31 240L241 152L300 207L505 117L670 71M212 274L196 143L246-48" fill="none" stroke="#fff8e9" stroke-width="10"/>
 <path d="M-6 23L103 57L197 19L272 117L303 276M-16 204L139 125 229 49 295 31 389 126 605 97 697 149M614 -33L565 142L469 290" fill="none" stroke="#efc071" stroke-width="3.8"/>
 <path d="${river}${branch}" fill="none" stroke="#fff8e8" stroke-width="45"/>
 <path d="${river}" fill="none" stroke="#509df9" stroke-width="34"/>
 <path d="${branch}" fill="none" stroke="#509df9" stroke-width="22"/>
 <path d="${river}" transform="translate(0 -6)" fill="none" stroke="#9bd8ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="8 14 23 49"/>
 <path d="M46 199L107 156 153 177 219 157 311 199 420 177 520 215 625 182 694 202" stroke="#fff5eb" stroke-width="12" fill="none"/>
 <path d="M56 224C126 198 181 255 239 202S277 122 329 152S318 243 288 214S351 140 412 182S470 218 511 178" stroke="#175be9" fill="none" stroke-width="8" stroke-dasharray="11 16" stroke-linecap="round"/>
 <circle cx="56" cy="224" r="16" fill="#fff"/><circle cx="56" cy="224" r="11" fill="#2367ff"/>
 <path d="M551 215l48 6M148 120l-16-74" stroke="#685c76" stroke-width="10"/>
 <path d="M551 215l48 6M148 120l-16-74" stroke="#fffcdf" stroke-width="6"/>`;
 const a=[[23,290],[239,217],[463,273],[684,188]],dx=99,dy=230;
 const poly=a.concat(a.map(p=>[p[0]+dx,p[1]+dy]).reverse()).join(' ');
 return `<defs>
 <clipPath id="leaflet-panel"><rect width="224" height="280"/></clipPath>
 <g id="leaflet-print">${town}</g>
 <linearGradient id="edgeInk"><stop stop-color="#332555" stop-opacity=".16"/><stop offset=".12" stop-color="#36224e" stop-opacity=".06"/><stop offset=".88" stop-color="#301450" stop-opacity=".05"/><stop offset="1" stop-color="#161032" stop-opacity=".23"/></linearGradient>
 <clipPath id="folds"><polygon points="${poly}"/></clipPath>
 ${speckle('leaflet')}
 </defs>
 <polygon points="${poly}" transform="translate(-2 9)" fill="#a89ab0"/>
 <polygon points="${poly}" transform="translate(0 4)" fill="#e6dccb"/>
 ${repeat(3,i=>{
  const [x,y]=a[i],[x2,y2]=a[i+1];
  return `<g transform="matrix(${(x2-x)/224} ${(y2-y)/224} ${dx/280} ${dy/280} ${x} ${y})">
   <g clip-path="url(#leaflet-panel)">
    <use href="#leaflet-print" x="${-i*224}"/><rect width="224" height="280" fill="${i===1?'#392966':'#fff5b1'}" opacity="${i===1 ? .18 : .02}"/>
    <rect width="224" height="280" fill="url(#edgeInk)" opacity="${i===1 ? .84 : .5}"/>
   </g>
   <path d="M0 0L0 280" stroke="#fffbea" stroke-opacity=".6" stroke-width="2"/>
  </g>`
 })}
 <g clip-path="url(#folds)"><rect x="10" y="144" width="800" height="400" filter="url(#leaflet-ink)" style="mix-blend-mode:multiply" opacity=".44"/></g>`;
}
const graphic=(w,h,content,name='')=>`<svg class="${name}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${content}</svg>`;
const flash=`<path d="M0-30Q4-4 25 0Q3 4 0 30Q-5 5-25 0Q-4-5 0-30" fill="#fff9db"/>`;
function mapHero(){
 return graphic(810,554,`${mapPrint()}
 <ellipse class="landing" fill="#1a0e3d" opacity=".24" cx="272" cy="314" rx="110" ry="21" transform="rotate(-5 272 314)"/>
 ${tree(94,322,1.14,1)}${tree(135,309,.81)}${tree(65,329,.65)}
 ${tree(521,265,.85,0)}${tower(592,265,.91)}${house(681,261,.69)}${house(640,289,.6)}${tree(707,278,.88,1)}
 ${bridge(126,354,.67,-23)}${tree(146,403,.81,2)}${tree(131,417,.58,1)}
 ${boat(301,334,.86,16)}
 ${tree(692,412,1.02,0)}${tree(729,405,.8,1)}
 ${house(453,461,.48)}${tree(485,472,.53,1)}
 <g class="pin">${flag(588,392,1.03)}</g>
 <path fill="${banana}" d="M420 94Q436 32 453 52Q461 61 420 94M437 109Q482 79 479 96Q478 106 437 109"/>
 <g class="glint">${at(98,164,.76,flash,16)}${at(710,129,.58,flash,-12)}</g>`,'paper');
}
g.Atlas={mapHero,graphic,at,wordmark,tree,boat,bridge,tower,house,flag,speckle,flash,repeat};
})(window);
