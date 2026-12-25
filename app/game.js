(()=>{
'use strict';
const $=s=>document.querySelector(s), root=$('#root'), box=$('#panel'), T=Trail, M=MonkeeRun, P=window.MonkeeProfile;
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const km=n=>n>=1000?(n/1000).toFixed(1)+' 公里':n+' 米';
const mon=(state='listening',expression='auto')=>`<monkee-character id="pal" color="#b89cff" state="${state}" expression="${expression}" follow="page" temperament="curious" aria-label="Monkee"></monkee-character>`;
const A=window.Atlas;
const shapes={
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9 9a3 3 0 1 1 4.7 2.5Q12 12.5 12 14M12 17v.2',
 wave:'M2 8.3c3 0 3-3.1 5.3-3.1s3 3.1 5.2 3.1 3-3.1 5.2-3.1S20 8.3 22 8.3M2 14c3 0 3-3.1 5.3-3.1s3 3.1 5.2 3.1 3-3.1 5.2-3.1S20 14 22 14M2 19.5c3 0 3-3.1 5.3-3.1s3 3.1 5.2 3.1 3-3.1 5.2-3.1S20 19.5 22 19.5',
 cake:'M3 19h18V10l-4-3L3 12v7Zm0-7h18M6 15.5h12M9 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM12 4l1-2',
 dice:'M4 7l12-4q2-.5 2.5 1.5l3.3 11.2q.6 2-1.5 2.6l-12 3.3q-2 .6-2.6-1.3L2.5 9.5Q2 7.6 4 7ZM7.5 9v.2M12 12v.2M16.5 15v.2M15 7v.2M9 17v.2',
 map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2V5Zm7-2v16m6-14v16',
 bag:'M6 8h12l2 13H4L6 8ZM9 10V6a3 3 0 0 1 6 0v4',
 hat:'M4 15v-2a8 8 0 0 1 16 0v2M4 15h16l2 2c-1 3-6 2-9 1L4 15Zm11 0c0-6-3-9-6-9',
 close:'m6 6 12 12M18 6 6 18',dots:'M5 12h.6M12 12h.6M19 12h.6',
 pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.6 10a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0Z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2',
 trail:'M5 18c6-7 6 4 13-3 4-5-10-4-6-9M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 tune:'M3 8h4m4 0h10M3 16h10m4 0h4M11 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm6 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
 up:'m6 15 6-6 6 6',plus:'M5 12h14M12 5v14',ok:'m5 12 5 5L20 7',
 home:'M3 11 12 3l9 8M5 9v11h5v-6h4v6h5V9',again:'M4 11a8 8 0 1 1 2 6M4 5v6h6',
 save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 spark:'M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8L12 3Z'
};
const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${shapes[k]}"/></svg>`;
const btn=(act,txt,cl='',name='')=>`<button type="button" data-act="${act}" class="${cl}" ${name?'aria-label="'+html(name)+'"':''}>${txt}</button>`;
const ib=(act,k,label)=>btn(act,icon(k),'ic',label);
const word=A.wordmark;
const press=(act,txt)=>btn(act,txt,'primary');
const pad=n=>String(n).padStart(2,'0');
let svgUidSeq=0;
const svgUid=p=>`${p}_${++svgUidSeq}`;
const defaultCapSVG=()=>`<g data-hat-style="cap"><path d="M67 39H88L97 45Q95 48 88 48H65Z" fill="#eda83e" stroke="#23192e" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 43V33Q23 19 43 19H59Q77 22 77 41L73 46H25Z" fill="#ffd358" stroke="#23192e" stroke-width="1.8" stroke-linejoin="round"/><path d="M51 19H59Q77 22 77 41H65Q65 23 51 19Z" fill="#eda83e"/><rect x="23" y="41" width="52" height="6" rx="2" fill="#ffd358" stroke="#23192e" stroke-width="1.6"/></g>`;
function monkeeHatLayer(hatId,prefix){
 return hatId&&hatId!=='none'&&M.HAT_META[hatId]?M.renderHatInnerSVG(hatId,svgUid(prefix+'_'+hatId)):defaultCapSVG();
}
function launchMonkeeSVG(hatId){
 const u=svgUid('lm');
 return `<svg class="peek-monkee" viewBox="0 -6 108 74" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="${u}_c"><rect x="2" y="-6" width="104" height="68" rx="14"/></clipPath></defs>
  <rect x="4" y="6" width="100" height="56" rx="14" fill="#fff4d6" stroke="#23192e" stroke-width="1.6"/>
  <path d="M12 46l18-8 18 7 22-9 24 8" fill="none" stroke="#e5cfa0" stroke-width="2" stroke-linecap="round"/>
  <path d="M16 53c14-6 26 2 41-5s23 1 35-4" fill="none" stroke="#6aa9fb" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 5" opacity=".75"/>
  <g clip-path="url(#${u}_c)">
   <path d="M74 58c13 2 21-7 18-16-2-6-9-6-10 0" fill="none" stroke="#23192e" stroke-width="8.2" stroke-linecap="round"/>
   <path d="M74 58c13 2 21-7 18-16-2-6-9-6-10 0" fill="none" stroke="#b89cff" stroke-width="5.2" stroke-linecap="round"/>
   <g transform="translate(0 4) rotate(-5 50 52)">
    <circle cx="28" cy="45" r="8.2" fill="none" stroke="#23192e" stroke-width="6.4"/>
    <circle cx="28" cy="45" r="8.2" fill="none" stroke="#b89cff" stroke-width="3.6"/>
    <circle cx="72" cy="45" r="8.2" fill="none" stroke="#23192e" stroke-width="6.4"/>
    <circle cx="72" cy="45" r="8.2" fill="none" stroke="#b89cff" stroke-width="3.6"/>
    <ellipse cx="50" cy="51" rx="21.5" ry="22" fill="#b89cff" stroke="#23192e" stroke-width="1.8"/>
    <ellipse cx="38.5" cy="54.5" rx="3.4" ry="1.8" fill="#ff98a0" opacity=".68"/>
    <ellipse cx="61.5" cy="54.5" rx="3.4" ry="1.8" fill="#ff98a0" opacity=".68"/>
    <rect x="41.4" y="42.5" width="4.8" height="10.2" rx="2.4" fill="#181421"/>
    <rect x="53.8" y="42.5" width="4.8" height="10.2" rx="2.4" fill="#181421"/>
    <g transform="translate(16 0) scale(.68)">${monkeeHatLayer(hatId,'lh')}</g>
   </g>
  </g>
  <path d="M4 48a14 14 0 0 0 14 14h72a14 14 0 0 0 14-14" fill="none" stroke="#23192e" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M16 14q1 5 6 6q-5 1-6 6q-1-5-6-6q5-1 6-6Z" fill="#ffcf33" stroke="#23192e" stroke-width="1"/>
  <path d="M90 12l4-4m2 8l5-1" stroke="#23192e" stroke-width="1.8" stroke-linecap="round"/>
 </svg>`;
}
function ticketMonkeeSVG(hatId){
 const u=svgUid('tm');
 return `<svg class="ticket-monkee" viewBox="0 -8 112 94" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="${u}_c"><rect x="0" y="-8" width="112" height="94"/></clipPath></defs>
  <g clip-path="url(#${u}_c)">
   <path d="M16 18q2 6 8 7q-6 1-8 7q-2-6-8-7q6-1 8-7Z" fill="#ffcf33" stroke="#23192e" stroke-width="1.1"/>
   <path d="M97 22q1.2 4 5 4.8q-3.8.8-5 4.8q-1.2-4-5-4.8q3.8-.8 5-4.8Z" fill="#b89cff" stroke="#23192e" stroke-width="1"/>
   <path d="M19 42l-7-3m6 10l-7 1" stroke="#23192e" stroke-width="2" stroke-linecap="round"/>
   <path d="M84 74c15 2 22-9 18-19-2.5-6.5-10-6-10.5.5" fill="none" stroke="#23192e" stroke-width="8.8" stroke-linecap="round"/>
   <path d="M84 74c15 2 22-9 18-19-2.5-6.5-10-6-10.5.5" fill="none" stroke="#b89cff" stroke-width="5.6" stroke-linecap="round"/>
   <g transform="translate(2 4) rotate(-6 58 64)">
    <circle cx="33" cy="59" r="9.4" fill="none" stroke="#23192e" stroke-width="7"/>
    <circle cx="33" cy="59" r="9.4" fill="none" stroke="#b89cff" stroke-width="4"/>
    <circle cx="83" cy="59" r="9.4" fill="none" stroke="#23192e" stroke-width="7"/>
    <circle cx="83" cy="59" r="9.4" fill="none" stroke="#b89cff" stroke-width="4"/>
    <ellipse cx="58" cy="66" rx="24.5" ry="25" fill="#b89cff" stroke="#23192e" stroke-width="2"/>
    <ellipse cx="44" cy="69" rx="3.8" ry="2" fill="#ff949d" opacity=".7"/>
    <ellipse cx="69" cy="69" rx="3.8" ry="2" fill="#ff949d" opacity=".7"/>
    <rect x="46.5" y="55" width="5.4" height="12" rx="2.7" fill="#181421"/>
    <rect x="60.5" y="55" width="5.4" height="12" rx="2.7" fill="#181421"/>
    <g transform="translate(18 6) scale(.8)">${monkeeHatLayer(hatId,'th')}</g>
   </g>
  </g>
 </svg>`;
}
function prefArtSVG(key){
 const u=svgUid('pa_'+key);
 const frame=(bg,inner)=>`<svg class="pref-svg" viewBox="0 0 68 54" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${u}"><rect x="2" y="2" width="64" height="50" rx="11"/></clipPath></defs><rect x="2" y="2" width="64" height="50" rx="11" fill="${bg}"/><g clip-path="url(#${u})">${inner}</g><rect x="2" y="2" width="64" height="50" rx="11" fill="none" stroke="#23192e" stroke-width="1.5"/></svg>`;
 switch(key){
 case 'water':
  return frame('#f7f2df',`
   <path d="M2 27c10-4 20 3 32-1s21-4 32 1v25H2Z" fill="#529ef8"/>
   <path d="M8 29q14-18 30 0v6h-7q-8-9-16 0H8Z" fill="#fff1c9" stroke="#23192e" stroke-width="1.6" stroke-linejoin="round"/>
   <path d="M11 26q12-13 24 0" fill="none" stroke="#6f5d78" stroke-width="1.3" stroke-linecap="round"/>
   <g transform="translate(46 33) rotate(5)">
    <path d="M-12 0c4 5 18 5 23 0q-11 1-23 0Z" fill="#23192e"/>
    <path d="M-6 0q2-7 8-7h5q-3 2-3 7Z" fill="#ffdf40" stroke="#23192e" stroke-width="1.3" stroke-linejoin="round"/>
   </g>
   <path d="M9 40c5 0 6-3 11-3s6 3 11 3 6-3 11-3 6 3 11 3" fill="none" stroke="#d5f0ff" stroke-width="2" stroke-linecap="round"/>
   <path d="M17 46c4 0 5-2 9-2s5 2 9 2 5-2 9-2" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
   <path d="M51 12q4 4 10 3q-4 5-10 3Z" fill="#32b87e" stroke="#23192e" stroke-width="1.2"/>
   <path d="M56 8q2 4 8 5" fill="none" stroke="#23192e" stroke-width="1.2" stroke-linecap="round"/>`);
 case 'quiet':
  return frame('#fff4d8',`
   <path d="M37 21h29v31H37Z" fill="#fffdf6" stroke="#23192e" stroke-width="1.5"/>
   <path d="M33 22l7-8h26v8Z" fill="#585470" stroke="#23192e" stroke-width="1.5" stroke-linejoin="round"/>
   <circle cx="52" cy="36" r="7.5" fill="#dff0dc" stroke="#23192e" stroke-width="1.5"/>
   <path d="M46 36h12M52 29v14" stroke="#6a657d" stroke-width="1.2"/>
   <ellipse cx="24" cy="46" rx="14" ry="3.6" fill="#23192e" opacity=".14"/>
   <path d="M22 46l1-18h4l1 18Z" fill="#3c2a3f" stroke="#23192e" stroke-width="1.3"/>
   <path d="M24 34c-11 2-17-5-15-13 0-4 2-7 5-9 0-9 7-14 13-14 8 0 13 6 13 15 6 7 1 20-16 21Z" fill="#268654" stroke="#23192e" stroke-width="1.6" stroke-linejoin="round"/>
   <path d="M11 25c-3-3-1-11 4-14 0-8 6-12 11-12 5 0 8 4 7 11-1 6-5 12-10 15q-6 3-12 0Z" fill="#8fd84c"/>
   <path d="M24 36V19m0 9l6-6m-6 2l-6-5" fill="none" stroke="#23192e" stroke-width="1.6" stroke-linecap="round"/>
   <path d="M8 10q5-3 10 0m-7 4q4-2 8 0" fill="none" stroke="#539e7a" stroke-width="1.4" stroke-linecap="round"/>`);
 case 'busy':
  return frame('#efe9ff',`
   <rect x="13" y="20" width="42" height="32" rx="2" fill="#ffedc8" stroke="#23192e" stroke-width="1.6"/>
   <rect x="20" y="33" width="28" height="15" rx="2" fill="#ffd257" stroke="#23192e" stroke-width="1.5"/>
   <path d="M29 33v15m10-15v15M20 40h28" stroke="#6c493f" stroke-width="1.3"/>
   <path d="M9 21l5-10h40l5 10Z" fill="#524d6a" stroke="#23192e" stroke-width="1.6" stroke-linejoin="round"/>
   <path d="M11 21h46l3 7H8Z" fill="#ea553b" stroke="#23192e" stroke-width="1.5" stroke-linejoin="round"/>
   <path d="M18 21l-1 7m11-7v7m11-7v7m11-7l1 7" stroke="#fff6dc" stroke-width="3.6"/>
   <path d="M11 21h46l3 7H8Z" fill="none" stroke="#23192e" stroke-width="1.4" stroke-linejoin="round"/>
   <g transform="translate(14 33)"><path d="M0-5v3" stroke="#23192e" stroke-width="1.4"/><ellipse rx="4.6" ry="5.6" fill="#f65740" stroke="#23192e" stroke-width="1.4"/><ellipse rx="1.8" ry="4.4" fill="#ffbe4a"/><path d="M0 6v4" stroke="#f6b93b" stroke-width="1.6" stroke-linecap="round"/></g>
   <g transform="translate(54 33)"><path d="M0-5v3" stroke="#23192e" stroke-width="1.4"/><ellipse rx="4.6" ry="5.6" fill="#f65740" stroke="#23192e" stroke-width="1.4"/><ellipse rx="1.8" ry="4.4" fill="#ffbe4a"/><path d="M0 6v4" stroke="#f6b93b" stroke-width="1.6" stroke-linecap="round"/></g>
   <path d="M31 7q-2-3 1-5m6 5q-2-3 1-5" fill="none" stroke="#b89cff" stroke-width="1.6" stroke-linecap="round"/>`);
 case 'dessert':
  return frame('#fff2e4',`
   <ellipse cx="34" cy="45.5" rx="22" ry="4.5" fill="#f5c4cf" stroke="#23192e" stroke-width="1.5"/>
   <path d="M18 26v17q16 5 32 0V26Z" fill="#f6ca7e" stroke="#23192e" stroke-width="1.6" stroke-linejoin="round"/>
   <path d="M18.8 34.5q15.2 4 30.4 0v3.2q-15.2 4-30.4 0Z" fill="#e64a67"/>
   <path d="M17 26c0-5 34-5 34 0 1 3-2 6-5 4-2-2-3 4-7 3-3-1-4-4-7-3-3 1-4 4-8 3-3-1-4-4-6-2-2 1-2-2-1-5Z" fill="#ffffff" stroke="#23192e" stroke-width="1.5" stroke-linejoin="round"/>
   <path d="M27 21c-4-1-5-4-1-5 3 0 5 2 5 5Zm14 0c4-1 5-4 1-5-3 0-5 2-5 5Z" fill="#46a868" stroke="#23192e" stroke-width="1.2"/>
   <path d="M34 9c5 0 8 4 6 10-1 4-4 5-6 5s-5-1-6-5c-2-6 1-10 6-10Z" fill="#e83b56" stroke="#23192e" stroke-width="1.5"/>
   <circle cx="32" cy="15" r=".9" fill="#ffe18c"/><circle cx="36" cy="16.5" r=".9" fill="#ffe18c"/><circle cx="33.5" cy="19.2" r=".9" fill="#ffe18c"/>
   <path d="M54 12q1 3 4 4q-3 1-4 4q-1-3-4-4q3-1 4-4Z" fill="#ffcf33"/>`);
 case 'near':
  return frame('#fff3cf',`
   <path d="M2 39q24-6 64-1v14H2Z" fill="#a5da86"/>
   <path d="M2 39q24-6 64-1" fill="none" stroke="#23192e" stroke-width="1.4"/>
   <path d="M28 44c8-2 14-1 22-3" fill="none" stroke="#165ff4" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 6.5"/>
   <g transform="translate(52 36)">
    <path d="M0 4v-9" stroke="#23192e" stroke-width="2" stroke-linecap="round"/>
    <path d="M0-17c-5 0-8 4-8 8 0 5 8 11 8 11s8-6 8-11c0-4-3-8-8-8Z" fill="#236bff" stroke="#23192e" stroke-width="1.5"/>
    <circle cy="-9" r="3" fill="#fff"/>
   </g>
   <g transform="translate(22 29)">
    <path d="M9 8c6 1 9-4 7-8-1-3-5-2-5 1" fill="none" stroke="#23192e" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M9 8c6 1 9-4 7-8-1-3-5-2-5 1" fill="none" stroke="#b89cff" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="-10" cy="-3" r="3.8" fill="none" stroke="#23192e" stroke-width="3.2"/><circle cx="-10" cy="-3" r="3.8" fill="none" stroke="#b89cff" stroke-width="1.6"/>
    <circle cx="10" cy="-3" r="3.8" fill="none" stroke="#23192e" stroke-width="3.2"/><circle cx="10" cy="-3" r="3.8" fill="none" stroke="#b89cff" stroke-width="1.6"/>
    <ellipse cx="0" cy="0" rx="10" ry="10.2" fill="#b89cff" stroke="#23192e" stroke-width="1.6"/>
    <path d="M-5.5 0q2-2.6 4 0m3 0q2-2.6 4 0" fill="none" stroke="#181421" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M-8-8q8-6 16 0l4 2h-20Z" fill="#ffd358" stroke="#23192e" stroke-width="1.4" stroke-linejoin="round"/>
   </g>
   <path d="M10 11q4-2 7 0" fill="none" stroke="#60a875" stroke-width="1.4" stroke-linecap="round"/>`);
 case 'far':
  return frame('#ece5ff',`
   <path d="M2 37q20-10 64-6v21H2Z" fill="#f7ebd0"/>
   <path d="M2 37q20-10 64-6" fill="none" stroke="#23192e" stroke-width="1.4"/>
   <g transform="translate(52 31) scale(.56)">
    <path d="M0-30v9" stroke="#23192e" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-11-12h22l-2 12H-9Z" fill="#db5b39" stroke="#23192e" stroke-width="2"/>
    <path d="M-17-12q17-8 34 0q-17 4-34 0Z" fill="#585470" stroke="#23192e" stroke-width="2"/>
    <path d="M-8-21h16l-1 9H-7Z" fill="#fbdbc0" stroke="#23192e" stroke-width="2"/>
    <path d="M-13-21q13-7 26 0q-13 4-26 0Z" fill="#585470" stroke="#23192e" stroke-width="2"/>
   </g>
   <circle cx="60" cy="29" r="5" fill="#33bf86" stroke="#23192e" stroke-width="1.3"/>
   <path d="M14 47c14-1 10-8 25-8s12-6 19-6" fill="none" stroke="#165ff4" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 4.5"/>
   <path d="M6 19h8M4 25h9" stroke="#f2b21b" stroke-width="2" stroke-linecap="round"/>
   <g transform="translate(27 28) rotate(13)">
    <path d="M-10 4c-7 2-11-3-9-8 1-3 5-2 5 1" fill="none" stroke="#23192e" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M-10 4c-7 2-11-3-9-8 1-3 5-2 5 1" fill="none" stroke="#b89cff" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="-10" cy="-3" r="3.8" fill="none" stroke="#23192e" stroke-width="3.2"/><circle cx="-10" cy="-3" r="3.8" fill="none" stroke="#b89cff" stroke-width="1.6"/>
    <circle cx="10" cy="-3" r="3.8" fill="none" stroke="#23192e" stroke-width="3.2"/><circle cx="10" cy="-3" r="3.8" fill="none" stroke="#b89cff" stroke-width="1.6"/>
    <ellipse cx="0" cy="0" rx="10" ry="10.2" fill="#b89cff" stroke="#23192e" stroke-width="1.6"/>
    <rect x="-1.5" y="-3.6" width="2.5" height="5.2" rx="1.2" fill="#181421"/>
    <rect x="3.5" y="-3.6" width="2.5" height="5.2" rx="1.2" fill="#181421"/>
    <path d="M-8-8q8-6 16 0l5 1.5h-21Z" fill="#ffd358" stroke="#23192e" stroke-width="1.4" stroke-linejoin="round"/>
   </g>`);
 default:return '';
 }
}
const VIBE_CARDS=[
 ['water','水边','沿河吹风'],
 ['quiet','清静','避开人潮'],
 ['busy','烟火气','逛街看店'],
 ['dessert','甜点','找口甜的']
];
const PACE_CARDS=[
 ['near','近一点','轻松走几步'],
 ['far','多逛逛','多看几条街']
];
const prefCard=(act,key,title,hint,picked)=>`<button type="button" data-act="${act}:${key}" class="pref-card${picked?' picked':''}" aria-pressed="${picked?'true':'false'}"><span class="pref-art" aria-hidden="true">${prefArtSVG(key)}</span><span class="pref-meta"><strong>${title}</strong><small>${hint}</small></span><span class="pref-check" aria-hidden="true">${icon('ok')}</span></button>`;
const hats=Object.keys(M.HAT_META).filter(k=>k!=='none');
let owned=[],wear='',storeOK=true,exporting=false;
try{
 const bag=JSON.parse(localStorage.getItem('monkee.travel.v1')||'{}');
 owned=hats.filter(h=>bag.owned?.includes(h));wear=owned.includes(bag.wear)?bag.wear:'';
}catch{storeOK=false}
const history=P.createMemoryHistory();
let profile=null,profileStoreOK=true,profileSaved=false,draftProfile={vibe:'any',pace:'any'},launchDraft=null;
function loadProfile(){
 let raw;
 try{raw=localStorage.getItem(P.PROFILE_KEY)}catch{profileStoreOK=false;return}
 if(raw==null)return;
 const decoded=P.decodeProfile(raw);
 if(!decoded){try{localStorage.removeItem(P.PROFILE_KEY)}catch{}return}
 profile=decoded;profileSaved=true;
}
loadProfile();
function persistProfile(next){
 const raw=P.encodeProfile(next);
 if(!raw)return false;
 try{localStorage.setItem(P.PROFILE_KEY,raw);profileStoreOK=true;return true}
 catch{profileStoreOK=false;return false}
}
function saveProfileChoice(){
 const next=P.normalizeProfile({v:1,vibe:draftProfile.vibe,pace:draftProfile.pace,recent:profile?.recent||[]});
 if(!next)return;
 profile=next;
 const wrote=persistProfile(next);
 profileSaved=wrote;
 dismiss();
 if(step==='home')homeView();
 notice(wrote?(next.vibe==='any'&&next.pace==='any'?'已保存：随缘出发':'已记在这台设备'):'本机存储不可用，本次打开有效');
}
function forgetProfile(){
 profile=null;profileSaved=false;draftProfile={vibe:'any',pace:'any'};launchDraft=null;
 history.clear();
 let removed=true;
 try{localStorage.removeItem(P.PROFILE_KEY)}catch{profileStoreOK=false;removed=false}
 dismiss();
 if(step==='home')homeView();
 notice(removed?'已忘记本机偏好':'无法清除本机存储，暂时仅本次清除');
}
function assignQuests(past,queue){
 const used=(past||[]).map(l=>l.quest?.text).filter(Boolean);
 for(let i=0;i<queue.length;i++){
  const leg=queue[i];
  if(!leg.quest){
   const remaining=queue.slice(i+1).filter(x=>!x.back).length;
   leg.quest=P.pickSideQuest(leg,{index:(past?.length||0)+i,remaining,used});
  }
  if(leg.quest?.text)used.push(leg.quest.text);
 }
}
function questButton(leg){
 if(!leg?.quest)return '';
 const done=Boolean(leg.questDone);
 return `<button type="button" data-act="quest" class="quest-pill${done?' done':''}" aria-pressed="${done?'true':'false'}">${icon(done?'ok':'spark')}<span>${done?'已打卡 · ':'顺手找 · '}${html(leg.quest.text)}</span></button>`;
}
const chosenHat=()=>wear&&wear!=='none'?wear:'';
const runnerHat=()=>wear==='none'?'':(wear||complete().at(-1)?.to.hat||'');
const remainingFixed=t=>Array.from(new Set(t?.fixed||[])).filter(id=>t.queue.some(l=>!l.back&&l.to.id===id));
function save(){try{localStorage.setItem('monkee.travel.v1',JSON.stringify({owned,wear:chosenHat()}))}catch{storeOK=false}}
const isJudge=typeof document!=='undefined'&&/^https?:$/.test(location.protocol)&&document.querySelector('meta[name="monkee-live"]')?.getAttribute('content')==='1';
const judgePreset=p=>({id:'judge-'+p.id,k:'live-judge-'+p.id,name:p.name,point:p.point.slice(),tags:p.tags.slice(),hat:p.hat,clue:p.clue,quip:p.quip,free:false});
const JUDGE_ORIGINS=Suzhou.points.slice(0,5).map(judgePreset);
const apiCreds='omit';
const SESSION_KEY='monkee.city.session.v1';
let pendingResume=null;
function sessionBox(){try{return window.sessionStorage}catch{return null}}
function clearSession(){
 pendingResume=null;
 try{sessionBox()?.removeItem(SESSION_KEY)}catch{}
}
function saveSession(){
 pendingResume=null;
 if(isJudge||mode!=='city'||!trip){clearSession();return}
 const raw=T.citySession.encode(trip,step);
 if(!raw){clearSession();return}
 try{sessionBox()?.setItem(SESSION_KEY,raw)}catch{}
}
function loadSession(){
 if(isJudge)return null;
 const storage=sessionBox();
 if(!storage)return null;
 let raw;
 try{raw=storage.getItem(SESSION_KEY)}catch{return null}
 if(raw==null)return null;
 const saved=T.citySession.decode(raw);
 if(!saved){try{storage.removeItem(SESSION_KEY)}catch{}return null}
 return saved;
}
let hasMap=false,available=isJudge,mode=isJudge?'live':'city',wording='',custom=[],origin=isJudge?JUDGE_ORIGINS[0]:Suzhou.home,step='home',trip=null,request=null,lookupReq=null,version=0,busy=false,menu='',noticeTimer,choiceList=[],candidateType='stop',edit=null,actionKey=0,confirmingName='',lastLookupQuery='';
const center=[120.631,31.32];
const modeName=()=>isJudge?'高德实时':mode==='demo'?'离线试走':mode==='live'?'苏州 · 实时':'苏州 · 姑苏';
const modeNote=()=>mode==='demo'?'离线试走 · 虚构路线':isJudge?'高德实时步行 · 手动确认到达':'高德步行 · 手动确认到达';

function notice(text){
 const el=$('#notice');(box.open?box:document.body).append(el);el.textContent=text;el.classList.add('on');
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('on'),2600);
}
function sheet(type,title,body,{keepFocus=false}={}){
 menu=type;
 box.dataset.sheet=type;
 const prevScroll=keepFocus?box.scrollTop:0;
 if(box.querySelector('#notice'))document.body.append($('#notice'));
 box.innerHTML=`<div class="bar"><h2 id="dialog-title" tabindex="-1">${html(title)}</h2>${ib('close','close','关闭')}</div>${body}`;
 if(!box.open)box.showModal();
 box.scrollTop=prevScroll;
 if(!keepFocus)box.querySelector('#dialog-title')?.focus({preventScroll:true});
}
function dismiss(){lookupReq?.abort();lookupReq=null;launchDraft=null;menu='';delete box.dataset.sheet;if(box.open)box.close();if(box.querySelector('#notice'))document.body.append($('#notice'))}
box.addEventListener('click',e=>{if(e.target!==box||(e.detail===0&&e.clientX===0&&e.clientY===0))return;const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()});
box.addEventListener('cancel',()=>{lookupReq?.abort();lookupReq=null;launchDraft=null;menu='';delete box.dataset.sheet});
function suit(hat,action){
 const pal=$('#pal');if(!pal)return;
 if(hat)M.applyCustomHat(pal,hat);
 if(Stage.reduced())pal.pause();else if(action)requestAnimationFrame(()=>pal.play(action));
}
const top=()=>`<header>${step==='home'?word:btn('route',icon('trail')+' 这趟路'+(step==='chase'?' <span class="leg-number">'+(current().back?'返程':pad(complete().length+1)+' / '+pad(all().filter(l=>!l.back).length))+'</span>':''),'eyebrow')}<div class="right">${step==='home'?btn('mode',icon('pin')+modeName(),'eyebrow')+btn('bag',icon('hat')+(owned.length?'<b>'+owned.length+'</b>':''),'ic bag-key','我的帽子'):step==='end'?ib('home','close','回到首页'):ib('options','dots','行程选项')}</div></header>`;
function screen(page,content){
 clearTimeout(noticeTimer);$('#notice').classList.remove('on');
 Stage.unmount?.();step=page;version++;busy=false;
 root.className=page;
 root.innerHTML=top()+`<main>${content}</main>`;
 document.documentElement.scrollTop=0;
 root.querySelectorAll('textarea').forEach(fit);
}
function fit(el){el.style.height='auto';el.style.height=Math.min(116,el.scrollHeight+1)+'px'}
function field(value='',placeholder='比如，沿河散步半小时…',label='出发',id='wish'){
 const initial=id==='wish';
 const input=`<textarea id="${id}" rows="1" maxlength="150" enterkeyhint="go" aria-label="${initial?'今天想怎么逛':placeholder}" placeholder="${placeholder}" spellcheck="false">${html(value)}</textarea>`;
 const submit=`<button type="submit" class="takeoff">${label}</button>`;
 const selected=custom.map(p=>p.name).join(' · ');
 const tools=`<div class="entry-tools">${btn('duration',icon('clock')+'时间')+btn('choose',icon('pin')+(custom.length?custom.length+' 站':'地点'))}${submit}</div>`;
 return `<form class="entry" id="${id}Form">${initial&&selected?btn('choose',html(selected)+icon('tune'),'saved'):''}${input}${initial?tools:submit}</form>`;
}
function homeView(reset=false){
 if(reset){trip=null;wording='';custom=[];deferred=null;launchDraft=null;clearSession();}
 const hasPref=Boolean(profile&&(profile.vibe!=='any'||profile.pace!=='any'));
 screen('home',`<div class="welcome">
 <div class="hero"><div class="atlas">${A.mapHero()}<div class="jumper">${mon('idle')}</div></div></div>
 <div class="control"><h1>今天想<span>怎么逛？</span></h1>
 <nav aria-label="快捷玩法">${btn('sample:0',icon('wave')+'吹吹风')+btn('sample:1',icon('cake')+'吃点甜的')+btn('random',icon('dice')+'随便逛逛')}</nav>
 ${field(wording)}
 </div></div>
 <footer>${isJudge?btn('live',icon('map')+'<span>'+html(origin.name)+' · 换起点</span>','foot-origin','搜索其他公共起点'):btn('mode',icon('map')+'<span>'+(mode==='demo'?'青桥水巷 · 离线试走':html(origin.name)+'出发')+'</span>','foot-origin')}<div class="foot-actions">${btn('profile',(hasPref?'<i class="pref-dot" aria-hidden="true"></i>':icon('spark'))+'认识我','foot-pref'+(hasPref?' active':''),hasPref?'修改已记住的出门偏好':'聊聊出门偏好')}${btn('how',icon('help')+'怎么玩')}</div></footer>`);
 suit(chosenHat());
}
function syncHomePrefBadge(){
 const el=root.querySelector('.foot-pref');
 if(!el)return;
 const hasPref=Boolean(profile&&(profile.vibe!=='any'||profile.pace!=='any'));
 el.classList.toggle('active',hasPref);
 el.setAttribute('aria-label',hasPref?'修改已记住的出门偏好':'聊聊出门偏好');
 el.innerHTML=(hasPref?'<i class="pref-dot" aria-hidden="true"></i>':icon('spark'))+'认识我';
}
function syncPrefUI(vibeAct,paceAct,state){
 box.querySelectorAll(`[data-act^="${vibeAct}:"]`).forEach(el=>{
  const on=state.vibe===el.dataset.act.split(':')[1];
  el.classList.toggle('picked',on);
  el.setAttribute('aria-pressed',on?'true':'false');
 });
 box.querySelectorAll(`[data-act^="${paceAct}:"]`).forEach(el=>{
  const on=state.pace===el.dataset.act.split(':')[1];
  el.classList.toggle('picked',on);
  el.setAttribute('aria-pressed',on?'true':'false');
 });
}
function openLaunchCard(){
 if(busy||step!=='home')return;
 launchDraft={vibe:profile?.vibe||'any',pace:profile?.pace||'any',remember:false};
 launchPanel();
}
function launchPanel(){
 if(!launchDraft)return;
 const hasInput=Boolean(wording.trim()||custom.length);
 const note=hasInput?'先按你说的走，这两项随你选。':'不选也行，我来带路。';
 sheet('launch','出发前，选一选',`<div class="launch-lead">${launchMonkeeSVG(chosenHat())}<div class="launch-copy"><p class="launch-kicker">我该往哪儿跑？</p><p class="launch-hint">${note}</p></div></div>
 <div class="pref-group"><div class="pref-head"><p class="pref-label">想看什么？</p><span class="pref-opt">可选</span></div><div class="pref-grid">${VIBE_CARDS.map(([k,t,h])=>prefCard('launchVibe',k,t,h,launchDraft.vibe===k)).join('')}</div></div>
 <div class="pref-group"><div class="pref-head"><p class="pref-label">想走多远？</p><span class="pref-opt">可选</span></div><div class="pref-grid pref-pace">${PACE_CARDS.map(([k,t,h])=>prefCard('launchPace',k,t,h,launchDraft.pace===k)).join('')}</div></div>
 <label class="remember-row"><input type="checkbox" class="remember-input" data-role="launchRemember"${launchDraft.remember?' checked':''}><span class="remember-box" aria-hidden="true">${icon('ok')}</span><span class="remember-copy"><strong>记住我的选择</strong><small>${profileStoreOK?'下次可以在「认识我」里改':'本次打开有效'}</small></span></label>
 <div class="launch-actions">${press('launchGo','跟上 Monkee')}${btn('launchSkip','跳过，直接出发','launch-skip')}</div>`);
}
function confirmLaunch(){
 if(busy)return;
 const draft=launchDraft;
 const rememberEl=box.querySelector('[data-role="launchRemember"]');
 const remember=rememberEl?Boolean(rememberEl.checked):Boolean(draft?.remember);
 launchDraft=null;
 if(!draft){go(wording);return}
 const chosen=P.normalizeProfile({v:1,vibe:draft.vibe,pace:draft.pace,recent:remember?(profile?.recent||[]):[]});
 if(remember&&chosen){
  profile=chosen;
  profileSaved=persistProfile(chosen);
  syncHomePrefBadge();
 }
 go(wording,{tripPref:chosen});
}
function skipLaunch(){
 if(busy)return;
 launchDraft=null;
 go(wording);
}
function profilePanel(resetDraft=false){
 if(resetDraft)draftProfile={vibe:profile?.vibe||'any',pace:profile?.pace||'any'};
 const anyBtn=(act,cur)=>`<button type="button" data-act="${act}:any" class="pref-any${cur==='any'?' picked':''}" aria-pressed="${cur==='any'?'true':'false'}">随缘</button>`;
 sheet('profile','认识一下',`<div class="launch-lead">${launchMonkeeSVG(chosenHat())}<div class="launch-copy"><p class="launch-kicker">下次还这么逛？</p><p class="launch-hint">今天改主意了，还是听你的。</p></div></div>
 <div class="pref-group"><div class="pref-head"><p class="pref-label">想看什么？</p>${anyBtn('prefVibe',draftProfile.vibe)}</div><div class="pref-grid">${VIBE_CARDS.map(([k,t,h])=>prefCard('prefVibe',k,t,h,draftProfile.vibe===k)).join('')}</div></div>
 <div class="pref-group"><div class="pref-head"><p class="pref-label">想走多远？</p>${anyBtn('prefPace',draftProfile.pace)}</div><div class="pref-grid pref-pace">${PACE_CARDS.map(([k,t,h])=>prefCard('prefPace',k,t,h,draftProfile.pace===k)).join('')}</div></div>
 <p class="sub pref-note">${profileStoreOK?(isJudge?'只在这台设备记住喜好，不发给服务器。':'只在这台设备记住喜好和最近 6 个预设藏点，不发给模型。'):'当前未开启本机存储，所选喜好仅这次打开有效。'}</p>
 ${press('saveProfile',profileStoreOK?'记在这台设备':'这次用一下')}
 <div class="pref-links">${btn('close','跳过','textline')}${profile?btn('forgetProfile','一键忘记','textline danger-link'):''}</div>`);
}
function durationPanel(change=false){
 const title=change?'给剩下的路留多久？':'今天想逛多久？';
 sheet('duration',title,`<div class="chips minutes">${[15,30,45,60,90,120].map(m=>btn((change?'againTime:':'time:')+m,m+' 分钟')).join('')}</div>
 <p class="sub">${mode==='city'?'用于挑选站点，步行用时请看高德。':'含停留时间。'}${change?'已走过的路保持原样。':'也可以直接说「半小时后回来」。'}</p>`);
}
function setDuration(m){
 const txt=wording.replace(/(?:\d+(?:\.\d+)?|[一两二三四五六七八九十百]+)个?半?(?:小时|钟头|h)半?|半个?(?:小时|钟头)|(?:\d+|[一二两三四五六七八九十百零〇]+)分(?:钟)?|[一两二三123]刻钟/gi,'').replace(/^[，、。；,\s]+|[，、。；,\s]+$/g,'');
 wording=(txt?txt+'，':'')+m+'分钟';dismiss();homeView();
}
async function trimTrip(skip=false,newLimit){
 if(busy||!trip)return;
 deferred=m=>trimTrip(skip,m??newLimit);
 const skippedStop=skip&&trip.queue[0]&&!trip.queue[0].back?trip.queue[0].to.id:null;
 const rest=trip.queue.slice(skip?1:0);
 const stops=rest.filter(l=>!l.back).map(l=>l.to);
 const start=trip.past.at(-1)?.to||trip.origin;
 if(!stops.length&&(!rest.length||start.k===trip.origin.k)){
  finish();return;
 }
 const keptFixed=remainingFixed(trip).filter(id=>id!==skippedStop);
 const a={...trip.intent,stops:[],slots:[],backNow:!stops.length,roundTrip:rest.some(l=>l.back),minutes:newLimit??Math.max(1,trip.budget-T.stat(trip.past).minutes)};
 const c=new AbortController();request=c;busy=true;dismiss();
 if(mode==='live')loading(true);
 try{
  const result=await T.plan({intent:a,via:stops,start,origin:trip.origin,provider:mode==='live'?provider:null,signal:c.signal});
  if(c.signal.aborted)return;
  assignQuests(trip.past,result.legs);
  trip.intent=a;trip.caveats=result.caveats||[];trip.queue=result.legs;trip.budget=newLimit!=null?T.stat(trip.past).minutes+a.minutes:trip.budget;
  trip.fixed=keptFixed.filter(id=>result.legs.some(l=>!l.back&&l.to.id===id));
  if(skippedStop)trip.skipped=Array.from(new Set([...(trip.skipped||[]),skippedStop]));
  trip.extra=Math.max(0,T.stat(all()).minutes-trip.budget);chase();
 }catch(err){
  if(c.signal.aborted)return;
  deferred=m=>trimTrip(skip,m);
  const canRetry=isJudge&&!(err.minimum<=480)&&['limit','timeout','upstream','offline'].includes(err.code);
  const spentMin=T.stat(trip.past).minutes;
  const whereName=start.name;
  const baseErr=err instanceof T.Issue?err.message.replace(/。+$/,''):'';
  const detailMsg=err instanceof T.Issue?(err.minimum<=480?`从${whereName}出发，${baseErr}（总预算将变为 ${spentMin+err.minimum} 分钟），原行程已保留。`:`${baseErr}，原行程已保留。`):'没有算出新路线，原行程已保留。';
  sheet('retry',canRetry?'暂时没算出来':'改一下时间',`<p class="sub">${html(detailMsg)}</p>${err.minimum<=480?press('extend:'+err.minimum,'剩余改成 '+err.minimum+' 分钟'):canRetry?press('retryGo','重试'):''}${btn('close','保持原路线','textline')}`);
 }finally{if(request===c){busy=false;request=null;if($('#veil'))loading(false)}}
}

function help(){
 sheet('help','去找 Monkee',`<div class="instructions"><p>说一句今天的心情，或者直接出发。Monkee 会先跑一步，下一站先保密。</p><p>跟上它，找一截晃动的紫尾巴。戳中就能收集一顶帽子，在店外也可以玩。</p><p>想偷看路线、换个地方或回起点，点顶部的「这趟路」或右上角。</p><p class="sub">${mode==='demo'?'试走用的是虚构街区。指定的苏州地标只演示顺序和玩法，位置与用时均为示意。':isJudge?'本入口直连高德实时周边与步行路线，不含离线样例。找尾巴画面为玩法示意；请在安全地点操作，地图指引以高德为准，沿途实时天气、室内遮蔽、营业、客流、水岸视野与无障碍条件需现场确认。':'请在安全地点停下后再操作。地图指引以高德导航为准，沿途实时天气、室内遮蔽、人流与营业情况需现场确认。'}</p></div>${press('close','知道了')}`)
}
function wardrobe(active=chosenHat()){
 active=active==='none'?'':active;
 const cur=chosenHat();
 sheet('bag','我的帽子',`<div class="model">${mon('idle','auto')}<div class="stand"></div></div><p class="wear-name">${active?M.HAT_META[active].name:'黄色棒球帽'}</p><p class="count">已收藏 ${owned.length} / ${hats.length}　${storeOK?'':'本次打开有效'}</p>
 <div class="rack">${hats.map((k,i)=>btn('wear:'+k,M.renderHatBadgeSVG(k)+`<span>${owned.includes(k)?M.HAT_META[k].shortName:pad(i+1)}</span>`,(owned.includes(k)?'':'locked ')+(active===k?'picked':''),owned.includes(k)?M.HAT_META[k].shortName:'未找到的帽子 '+(i+1))).join('')}</div>
 ${active&&active!==cur?press('putOn:'+active,'戴着出发'):btn('wear:none','戴回棒球帽','textline')}`);
 const p=box.querySelector('monkee-character');p.id='modelHat';if(active)M.applyCustomHat(p,active);else p.setAttribute('hat','cap');
 if(Stage.reduced())p.pause();
}
function switchMode(next,p){
 if(isJudge&&next!=='live')return;
 if(mode!==next||p.k!==origin.k)custom=[];
 clearSession();
 origin=p;mode=next;dismiss();homeView();
}
function modePanel(){
 if(isJudge){
  sheet('mode','从哪里出发',`<div class="rows live-entry">${btn('live','<strong>搜其他公共起点</strong><small>高德实时搜索 · 苏州范围内</small>'+icon('plus'),'row')}</div>
  <div class="rows">${JUDGE_ORIGINS.map(p=>btn('judgeOrigin:'+p.id,'<strong>'+html(p.name)+'</strong>'+(p.k===origin.k?icon('ok'):''),'row')).join('')}</div>
  <p class="sub">当前为高德实时模式，不含离线样例。出发后按高德步行路线前进，营业、客流与无障碍条件请现场确认。</p>`);
  return;
 }
 const liveHead=available?`<div class="rows live-entry">${btn('live','<strong>'+(mode==='live'?html(origin.name)+' · 换个起点':'搜其他起点')+'</strong><small>高德实时搜索 · 苏州范围内</small>'+(mode==='live'?icon('ok'):icon('plus')),'row')}</div>`:'';
 sheet('mode','从哪里出发',`${liveHead}<div class="rows">${Suzhou.points.slice(0,7).map(p=>btn('city:'+p.id,'<strong>'+p.name+'</strong>'+(mode==='city'&&p.k===origin.k?icon('ok'):''),'row')).join('')}</div>
 <p class="sub">选地标附近的路口。出发后高德载入本段步行图，抵达由你确认。</p>
 <div class="rows">${btn('demo','<strong>离线试走</strong><small>虚构街区 · 无需联网</small>'+(mode==='demo'?icon('ok'):''),'row')}</div>`)
}
const api=async (name,data,signal)=>{
 const c=new AbortController(),abort=()=>c.abort(),timer=setTimeout(abort,13000);
 if(signal?.aborted)abort();
 signal?.addEventListener('abort',abort,{once:true});
 try{
  const resp=await fetch('/api/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:c.signal,credentials:apiCreds,redirect:'error'});
  if(resp.status===401||resp.status===403)throw new T.Issue('请求未通过安全校验，请刷新页面后重试。','auth');
  if(resp.status===503)throw new T.Issue('高德服务暂未就绪，请稍后重试。','offline');
  if(resp.status===429)throw new T.Issue('这会儿查得太频繁或达到限额，请稍后再试。','limit');
  if(resp.status===504)throw new T.Issue('高德响应有点慢，保留了你刚才的选择。请稍后重试。','timeout');
  if(resp.status===400)throw new T.Issue('关键词或位置不在当前支持范围，换个苏州常见地名试试。','bad');
  if(!resp.ok)throw new Error('upstream');
  const result=await resp.json();
  if(!Array.isArray(result))throw new Error('format');
  return result;
 }catch(e){if(e instanceof T.Issue)throw e;throw new T.Issue('没能连上高德，保留了你刚才的选择。请稍后重试。','upstream')}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
};
const provider={walk:(data,s)=>api('walk',data,s),search:(data,s)=>api('search',data,s)};
function choose(){
 const isDemo=mode==='demo';
 const selected=edit.map(p=>p.k);
 const items=(isDemo?T.catalog:mode==='city'?Suzhou.points:[]).filter(p=>p.k!==origin.k&&!selected.includes(p.k));
 sheet('choose','想去的地方',`<p class="sub">${isDemo?'地标按示意位置试走。最多选五站。':'按你选的顺序走，最多五站。'}</p>
 <div class="chosen">${edit.map((p,i)=>`<div><b>${pad(i+1)}</b><strong>${html(p.name)}</strong>${i?ib('up:'+i,'up','把'+p.name+'前移'):''}${ib('del:'+i,'close','移除'+p.name)}</div>`).join('')}</div>
 ${mode!=='live'?`<div class="chips">${items.map(p=>btn('add:'+p.id,p.name)).join('')}</div>`:btn('lookup',icon('plus')+'查找地点','textline')}
 <div class="bottom">${press('accept',edit.length?'选好了':'让 Monkee 决定')}</div>`);
}
let pendingLookups=[];
async function searchModal(kind,name=''){
 candidateType=kind;choiceList=[];confirmingName=kind==='confirm'?name:'';
 sheet('search',kind==='origin'?'选个公共起点':kind==='confirm'?'确认具体地点':'找一站',field(name,'输入苏州的地标或商店','查找','query')+'<div id="results" class="rows"></div>');
 if(name)await lookup(name);else $('#query').focus();
}
async function lookup(name){
 const out=$('#results'),serial=++actionKey;
 if(!name.trim())return;
 lastLookupQuery=name.trim();
 lookupReq?.abort();
 const lc=new AbortController();
 lookupReq=lc;
 out.innerHTML='<p class="sub">正在查找…</p>';
 try{
  const list=await provider.search({keyword:lastLookupQuery,center:origin?.point||center,radius:28000},lc.signal);
  if(serial!==actionKey||!out.isConnected||lc.signal.aborted)return;
  choiceList=list.map(T.livePlace);
  out.innerHTML=choiceList.map((p,i)=>btn('pick:'+i,'<strong>'+html(p.name)+'</strong><small>'+html(p.address||'苏州')+'</small>'+icon('plus'),'row')).join('')||'<p class="sub">没找到，再加一个路名试试。</p>';
 }catch(e){
  if(serial!==actionKey||!out.isConnected||lc.signal.aborted)return;
  out.innerHTML=`<p class="sub">${html(e.message)}</p>${isJudge?btn('retryLookup','重试','textline'):''}`;
 }finally{
  if(lookupReq===lc)lookupReq=null;
 }
}
function addPlace(p){
 if(edit.some(x=>x.k===p.k))return notice('这站已经选过了');
 if(edit.length>=5)return notice('最多选五站');
 edit.push(p);return true;
}
function chooseStart(p){
 clearSession();
 origin=p;mode='live';custom=[];dismiss();homeView();
}

let deferred=null;
const aLabel=(s,match,label)=>s.includes(match)?label:'';
function cue(txt,parsed){
 const part=parsed||T.read(txt);
 return !!(part.timeIssue||part.stops.length||part.exclude.length||part.excludedHats.length||part.want.length||part.avoid.length||part.relax.length||part.roundTrip||part.noReturn||part.backNow||part.returnTo||part.shortWalk||part.noShortWalk||part.moreWalk||part.onlyWalk||part.onlyOne||part.slow||part.noSlow||part.minutes||/随便|随意|去哪|不知道|安排|随机|没想好|带我|无聊|换一?个|换别的|换个地方|不去这|不想去这/.test(txt));
}
function confirmTime(msg,redo){
 sheet('retry','确认一下时间',`<p class="sub">${html(msg)}${redo?' 原行程已保留。':''}</p>${press(redo?'remaining':'duration',redo?'直接选剩余时间':'直接选时长')}${btn(redo?'adjust':'close',redo?'重新调整':'改一改','textline')}`);
}
function loading(on,message){
 root.classList.toggle('working',on);
 if(on){
  const text=message||(mode==='demo'?'看看往哪儿跑…':'正在查高德路线…');
  const veil=document.createElement('div');veil.id='veil';veil.innerHTML=`<div>${mon('thinking')}<p>${html(text)}</p>${btn('cancel','取消','textline')}</div>`;
  root.querySelector('main').inert=true;root.querySelector('header').inert=true;root.append(veil);
 }else{
  root.querySelector('#veil')?.remove();root.querySelector('main').inert=false;root.querySelector('header').inert=false;
 }
}
function clarify(text,redo){
 sheet('clarify','想怎么走？',`<p class="sub">还没听懂「${html(text)}」。你想指定地点，还是交给我？</p>${btn(redo?'adjust':'choose','自己选','textline')}${press(redo?'reroll':'random','你带我走')}`);
}
async function go(text=wording,{redo=false,back=false,limit=null,confirmed=null,shuffle=false,tripPref}={}){
 if(busy)return;
 const cfg={redo,back,limit,confirmed,shuffle,tripPref};
 deferred=(minutes,via)=>go(text,{...cfg,limit:minutes??limit,confirmed:via??confirmed});
 text=text.trim();
 const userPins=redo?[]:custom;
 if(!userPins.length&&text&&!back&&!confirmed&&T.isControlText(text)){
  clarify(text,redo);return;
 }
 const rawBase=T.read(text);
 const targetOrigin=redo?trip?.origin:origin;
 const namedBackNow=!back&&!userPins.length&&rawBase.returnTo&&targetOrigin&&T.placeMatchesName(targetOrigin,rawBase.returnTo)&&!rawBase.noReturn&&!rawBase.stops.length&&rawBase.returnNowHint&&!rawBase.returnLater;
 const suggest=(!back&&!shuffle&&text&&!rawBase.backNow&&!namedBackNow&&typeof window.MonkeeInterpreter?.suggest==='function')?window.MonkeeInterpreter.suggest:null;
 if(!userPins.length&&text&&!back&&!cue(text,rawBase)&&!confirmed&&!suggest){
  clarify(text,redo);return;
 }
 const c=new AbortController();request=c;busy=true;dismiss();
 let veilTimer=null;
 if(mode==='live')loading(true);
 else if(suggest)veilTimer=setTimeout(()=>{if(request===c&&!c.signal.aborted&&!$('#veil'))loading(true,'看看往哪儿跑…')},200);
 try{
  const original=trip;
  const timeout=Number.isFinite(window.MonkeeInterpreter?.timeoutMs)?window.MonkeeInterpreter.timeoutMs:undefined;
  let a=await T.interpret(text,{signal:c.signal,suggest,...(timeout!==undefined?{timeout}:{})});
  if(veilTimer){clearTimeout(veilTimer);veilTimer=null;if(mode!=='live'&&$('#veil'))loading(false)}
  if(c.signal.aborted)return;
  if(!userPins.length&&text&&!back&&!confirmed&&!cue(text,a)&&!a.suggestions?.length){
   if($('#veil'))loading(false);
   clarify(text,redo);return;
  }
  let via=confirmed||userPins.slice();
  let departure=redo?original.origin:origin;
  const first=a.stops[0];
  if(first&&new RegExp('(?:从|出发点是|起点(?:是|在)?|我在|现在在)'+first).test(text)){
   if(!redo&&mode!=='live'){
    departure=(mode==='city'?Suzhou.points:T.catalog).find(p=>p.name===first);
    if(!departure)throw new T.Issue('这个起点还没收录，换个地标出发吧。');
   }
   else if(!T.placeMatchesName(redo?original.past.at(-1)?.to||departure:departure,first))throw new T.Issue('说的起点和当前地点不一致，请先确认出发点。');
   a.stops.shift();
   a.spokenOrigin=null;
   a.slots=a.slots.filter(x=>x.i!==0).map(x=>x.tag?x:{...x,i:x.i-1});
  }
  if(via.length&&!confirmed){
   const spokenForVia=a.stops.length&&T.placeMatchesName(departure,a.stops.at(-1))&&!a.noReturn?a.stops.slice(0,-1):a.stops;
   const unknown=spokenForVia.filter(n=>!via.some(p=>T.placeMatchesName(p,n)));
   if(unknown.length)throw new T.Issue('输入框和选好的地点不一致，请在「指定地点」里确认顺序。');
  }
  if(mode==='live'&&a.stops.length&&!via.length&&!back&&!a.backNow){
   if(a.stops.length>5)throw new T.Issue('最多选五站。');
   pendingLookups=a.stops.slice();edit=[];searchModal('confirm',pendingLookups.shift());return;
  }
  const prefForTrip=tripPref!==undefined?tripPref:profile;
  if(!redo&&prefForTrip){
   a=P.applyProfile(a,prefForTrip,{via,redo:false});
  }
  if(back)a.backNow=true;
  let previous=redo?original.past.slice():[];
  let start=previous.at(-1)?.to||departure;
  const spent=T.stat(previous).minutes;
  let explicitMinutes=a.minutes!=null;
  const poolForSkip=mode==='city'?Suzhou.points:T.catalog;
  const currentLegId=redo&&original.queue.length&&!original.queue[0].back?original.queue[0].to.id:null;
  const explicitSkip=Boolean(currentLegId&&/(?:不去|不想去|不要去|别去|跳过|不要|换掉)这(?:一站|站|个|家|间|处|儿|里)?/.test(text));
  const pureSwap=redo&&!shuffle&&/^(?:帮我|请)?(?:再)?(?:换一?[个家间条处]|换别的|换个地方|换一家|换条路|换路线|换一换|重新推荐|重选)[吧呀啊！!]?$/.test(text)&&!a.want.length&&!a.avoid.length&&!a.stops.length&&!a.minutes&&!a.roundTrip&&!a.noReturn&&!a.backNow&&!a.shortWalk&&!a.moreWalk;
  const isShuffle=shuffle||pureSwap;
  const swapPhrase=/(?:换(?:一?[个家间条处]|别的|个地方|一家|家|一换|掉|路线)|另(?:一?[个家间处]|选)|别(?:的店|家)|重新推荐|重选)/.test(text);
  const swapCurrent=Boolean(currentLegId&&(isShuffle||explicitSkip||swapPhrase));
  const newAvoid=new Set(a.avoid||[]);
  const newExHats=new Set(a.excludedHats||[]);
  let extraAvoid=[],spendBlocked=false,avoidCurrentOnPivot=false;
  const oldStopIds=redo?original.queue.filter(l=>!l.back).map(l=>l.to.id):[];
  const oldComboKey=oldStopIds.length?P.comboKey(oldStopIds):'';
  if(redo){
   const prior=original.intent;
   const remaining=Math.max(1,original.budget-spent);
   const priorFixed=remainingFixed(original);
   const keptFixedStops=priorFixed.map(id=>original.queue.find(l=>!l.back&&l.to.id===id)?.to).filter(p=>p&&!a.exclude.some(ex=>T.placeMatchesName(p,ex))&&!(explicitSkip&&p.id===original.queue[0]?.to.id)&&(!p.tags.some(t=>newAvoid.has(t))||a.stops.some(n=>T.placeMatchesName(p,n)))&&!newExHats.has(p.hat));
   if(isShuffle){
    a={...prior,want:[...(prior.want||[])],avoid:[...(prior.avoid||[])],suggestions:prior.suggestions?[...prior.suggestions]:undefined,stops:[],slots:[],backNow:false,returnTo:null,noReturnTo:null,minutes:remaining};
    avoidCurrentOnPivot=Boolean(currentLegId&&!priorFixed.includes(currentLegId));
    if(keptFixedStops.length){
     const qNonBack=original.queue.filter(l=>!l.back);
     const recLegs=qNonBack.filter(l=>!priorFixed.includes(l.to.id));
     if(!recLegs.length){
      throw new T.Issue(original.queue[0].to.name+'是你指定的必经点，不会自动换掉。想跳过它请点「跳过这一站」，或明说「不去'+original.queue[0].to.name+'」。');
     }
     via=keptFixedStops;
     a.stops=keptFixedStops.map(p=>p.name);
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
       if(!a.want.includes(recTag)&&!a.avoid.includes(recTag))a.want.push(recTag);
       mergedSlots.push({at:mergedSlots.length,tag:recTag});
      }
     }
     a.slots=mergedSlots;
    }
   }else{
    const explicitWant=a.want.filter(t=>!a.suggestions?.includes(t));
    const relax=new Set(a.relax||[]);
    a.avoid=Array.from(new Set([...(prior.avoid||[]).filter(x=>!explicitWant.includes(x)&&!relax.has(x)),...a.avoid]));
    spendBlocked=a.avoid.includes('spend')&&!relax.has('spend')&&explicitWant.some(t=>['food','dessert','coffee'].includes(t));
    a.noShop=Boolean(a.noShop)||(!!prior.noShop&&!relax.has('spend')&&!explicitWant.some(t=>['food','dessert','coffee'].includes(t)));
    a.excludedHats=Array.from(new Set([...(prior.excludedHats||[]).filter(h=>(h!=='cake'||!a.specific.includes('蛋糕'))&&(h!=='duck'||!a.specific.includes('烤鸭'))),...a.excludedHats]));
    a.exclude=Array.from(new Set([...(prior.exclude||[]).filter(n=>!a.stops.includes(n)),...a.exclude]));
    a.roundTrip=a.roundTrip||a.backNow||(prior.roundTrip&&!a.noReturn&&!T.placeMatchesName(departure,a.noReturnTo));
    a.slow=a.slow||(prior.slow&&!a.noSlow);
    a.shortWalk=a.shortWalk||(prior.shortWalk&&!a.moreWalk&&!a.noShortWalk);
    const relaxOnlyWalk=relax.has('spend')||explicitWant.some(t=>['food','dessert','coffee'].includes(t))||a.stops.length>0||a.backNow;
    a.onlyWalk=a.onlyWalk||(!!prior.onlyWalk&&!relaxOnlyWalk);
    const priorQuiet=(prior.want||[]).some(t=>t==='quiet'&&!prior.suggestions?.includes(t));
    const keepQuiet=priorQuiet&&!explicitWant.includes('busy')&&!relax.has('busy')&&!a.avoid.includes('quiet')&&!a.backNow;
    if(keepQuiet&&!explicitWant.includes('quiet'))explicitWant.push('quiet');
    const blockCommercial=a.avoid.includes('spend')||a.noShop||a.onlyWalk;
    const keptSuggestions=(a.suggestions||[]).filter(t=>
     !a.avoid.includes(t)&&
     !(blockCommercial&&['food','dessert','coffee'].includes(t))&&
     !((keepQuiet||explicitWant.includes('quiet'))&&t==='busy')&&
     !(explicitWant.includes('busy')&&t==='quiet')&&
     !explicitWant.includes(t)
    );
    a.suggestions=keptSuggestions.length?keptSuggestions:undefined;
    a.want=Array.from(new Set([...explicitWant.filter(t=>!a.avoid.includes(t)),...keptSuggestions]));
    if(a.onlyWalk&&!a.want.includes('walk')&&!a.avoid.includes('walk')&&!a.backNow)a.want.push('walk');
    const isNamedBackNow=a.returnTo&&T.placeMatchesName(departure,a.returnTo)&&!a.noReturn&&!a.stops.length&&!via.length&&a.returnNowHint&&!a.returnLater;
    if(isNamedBackNow){
     a.backNow=true;a.roundTrip=true;a.want=[];a.suggestions=undefined;
    }
    const currentLegName=original.queue[0]?.to?.name||'';
    const currentNamed=Boolean(currentLegName&&a.stops.some(n=>T.placeMatchesName(original.queue[0].to,n)));
    avoidCurrentOnPivot=Boolean(currentLegId&&!a.backNow&&!priorFixed.includes(currentLegId)&&!currentNamed&&swapCurrent);
    if(!a.backNow&&keptFixedStops.length&&!via.length){
     if(!a.stops.length){
      via=keptFixedStops;
      a.stops=keptFixedStops.map(p=>p.name);
      a.slots=[...a.slots.filter(s=>s.tag),...keptFixedStops.map((_,i)=>({at:1000+i,i}))];
     }else{
      const trailingOrigin=a.stops.length&&T.placeMatchesName(departure,a.stops.at(-1))&&!a.noReturn;
      const coreSpoken=trailingOrigin?a.stops.slice(0,-1):a.stops.slice();
      const missingFixed=keptFixedStops.filter(p=>!coreSpoken.some(n=>T.placeMatchesName(p,n)));
      if(missingFixed.length){
       const firstSpoken=/^先/.test(text);
       const spokenObjs=coreSpoken.map(n=>poolForSkip.find(p=>p.name===n)).filter(Boolean);
       if(spokenObjs.length===coreSpoken.length){
        via=firstSpoken?[...spokenObjs,...missingFixed]:[...missingFixed,...spokenObjs];
       }
      }
     }
    }
    if(!a.minutes)a.minutes=remaining;
   }
  }
  if(a.backNow&&start.k===departure.k){
   if(redo){finish();return}
   throw new T.Issue('还在起点呢，先出去走走吧。');
  }
  if(a.minutes==null)a.minutes=40;
  if(limit!=null)a.minutes=limit;
  if(a.backNow)a.minutes=Math.max(a.minutes,1);
  const seed=redo?original.seed+1:Math.floor(Math.random()*997);
  const visitedIds=previous.map(l=>l.to.id);
  const namedIds=a.stops.map(n=>poolForSkip.find(p=>p.name===n)?.id).filter(Boolean);
  const baseSkipped=redo?(original.skipped||[]).filter(id=>!namedIds.includes(id)):[];
  const skippedIds=explicitSkip?Array.from(new Set([...baseSkipped,original.queue[0].to.id])):baseSkipped;
  const coreAvoid=Array.from(new Set([...visitedIds,...extraAvoid,...(avoidCurrentOnPivot?[currentLegId]:[])]));
  const avoidIds=Array.from(new Set([...coreAvoid,...skippedIds]));
  const rec=history.recentFor({mode,originKey:departure.k,profile:profileSaved?profile:null});
  const recentCombos=oldComboKey?Array.from(new Set([oldComboKey,...rec.combos])):rec.combos;
  const recentStopIds=oldStopIds.length?Array.from(new Set([...oldStopIds,...rec.stopIds])):rec.stopIds;
  let result;
  try{
   result=await T.plan({intent:a,via,origin:departure,start,avoidIds,recentCombos,recentStopIds,seed,provider:mode==='live'?provider:null,signal:c.signal});
  }catch(err){
   if(spendBlocked&&err instanceof T.Issue&&err.code==='change'){
    throw new T.Issue('之前设置了不消费，如果想进店消费，请明说「可以消费」再试。');
   }
   if(isShuffle&&err instanceof T.Issue&&err.code==='change'&&/没找到/.test(err.message)){
    notice('附近符合条件的暂时只有这一组，已保留当前路线');
    return;
   }
   throw err;
  }
  if(c.signal.aborted)return;
  if(!redo&&mode!=='live'&&!Stage.reduced()){
   const pal=$('#pal');
   if(pal?.isConnected){
    pal.play('wink');
    await Promise.race([
     pal.animate([{transform:'translate(0,0)'},{transform:'translate(-8px,5px) rotate(-6deg)',offset:.36},{opacity:0,transform:'translate(100px,-32px) scale(.55) rotate(18deg)'}],{duration:380,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{}),
     new Promise(r=>setTimeout(r,480))
    ]);
   }
  }
  const budget=redo&&limit==null&&!explicitMinutes?original.budget:spent+a.minutes;
  assignQuests(previous,result.legs);
  const newStopIds=result.legs.filter(l=>!l.back).map(l=>l.to.id);
  if(newStopIds.length)history.rememberRoute({mode,originKey:departure.k,stopIds:newStopIds});
  trip={origin:departure,budget,intent:result.intent,caveats:result.caveats||[],fixed:result.fixedIds||[],seed,past:previous,queue:result.legs,skipped:redo?skippedIds:[],extra:Math.max(0,T.stat(previous.concat(result.legs)).minutes-budget)};
  chase();
  if(redo){
   let summary='';
   if(a.backNow||!newStopIds.length){
    summary='已改道：直接回'+trip.origin.name;
   }else if(result.repeated){
    summary='附近符合条件的只有这一组合了';
   }else{
    const bits=[];
    const primaryTag=a.order.find(t=>a.want.includes(t))||['coffee','dessert','food','water','park','busy','rest','quiet'].find(t=>a.want.includes(t)&&!a.suggestions?.includes(t));
    if(isShuffle)bits.push('换了一组新路线');
    else if(primaryTag)bits.push('改往'+T.tags[primaryTag]+'方向');
    if(a.shortWalk)bits.push('少走点');
    const remStat=T.stat(result.legs);
    if(explicitMinutes)bits.push('余约 '+remStat.minutes+' 分钟'+(a.roundTrip?'含返程':''));
    else if(newStopIds.length!==oldStopIds.length)bits.push('余 '+newStopIds.length+' 站');
    else if(!bits.length)bits.push('已更新剩下 '+newStopIds.length+' 站');
    summary='已改道：'+bits.join(' · ');
   }
   if(summary)notice(summary);
  }else if(result.repeated){
   notice('附近符合条件的暂时只有这一组合');
  }
 }catch(err){
  if(c.signal.aborted)return;
  if(err instanceof T.Issue&&(err.code==='auth'||err.code==='expired')){promptReauth(err.code==='expired','go');return}
  const msg=err instanceof T.Issue?err.message:'这趟路没算出来，再试一次。';
  if(err.code==='specialty'){
   const alt=text.replaceAll('蛋糕','甜点').replaceAll('烤鸭','小吃');
   deferred=()=>{if(!redo)wording=alt;go(alt,cfg)};
   sheet('special','换一种口味？',`<p class="sub">${html(msg)}</p>${press('similar','换成'+[aLabel(text,'蛋糕','甜点'),aLabel(text,'烤鸭','小吃')].filter(Boolean).join('和'))}${redo||isJudge?'':btn('demo','离线试走','textline')}`);return;
  }
  const extend=err.code==='time'&&err.minimum<=480;
  const retryable=isJudge&&!extend&&['limit','timeout','upstream','offline'].includes(err.code);
  const whereName=redo&&trip?(trip.past.at(-1)?.to||trip.origin).name:'';
  const spentMin=redo&&trip?T.stat(trip.past).minutes:0;
  const baseMsg=msg.replace(/。+$/,'');
  const detailMsg=redo?(extend?`从${whereName}出发，${baseMsg}（总预算将变为 ${spentMin+err.minimum} 分钟），原行程已保留。`:`${baseMsg}，原行程已保留。`):msg;
  sheet('retry',extend?'时间有点紧':retryable?'暂时没连上':'换个走法',`<p class="sub">${html(detailMsg)}</p>${extend?press('extend:'+err.minimum,(redo?'剩余改成 ':'改成 ')+err.minimum+' 分钟'):retryable?press('retryGo','重试'):''}${redo?`<div class="pref-links">${btn('adjust','重新调整','textline')}${btn('close','保持原行程','textline')}</div>`:btn('close','改一改','textline')}`);

 }finally{if(veilTimer)clearTimeout(veilTimer);if(request===c){busy=false;request=null;if($('#veil'))loading(false)}}
}
const current=()=>trip.queue[0];
const complete=()=>trip.past.filter(l=>!l.back);
const all=()=>trip.past.concat(trip.queue);
function amapLink(leg,title='高德导航'){
 return `<a class="navLink" target="_blank" referrerpolicy="no-referrer" rel="noopener noreferrer" href="${html(Suzhou.compose(leg,false))}">${icon('pin')}${title}</a>`;
}
async function inspect(){
 const leg=current();
 const title='当前路段';
 const detail=`<p class="sub">${html(leg.from.name)} 至 ${html(leg.to.name)} · ${km(leg.meters)}</p>`;
 const instructions=leg.instruction?`<p class="sub">${html(leg.instruction.slice(0,390))}</p>`:'';
 sheet('map',title,detail+'<div id="street-map"></div>'+instructions+amapLink(leg));
 if(!hasMap)return;
 const target=$('#street-map');
 target.textContent='正在取图…';
 const controller=new AbortController();
 const abort=()=>controller.abort();
 box.addEventListener('close',abort,{once:true});
 const timer=setTimeout(abort,10000);
 try{
  const response=await fetch('/api/map',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({line:leg.line}),signal:controller.signal,credentials:apiCreds,redirect:'error'});
  if(!response.ok)throw new Error();
  const img=new Image();
  img.alt='高德地图 · 当前步行路段';
  const url=URL.createObjectURL(await response.blob());
  try{
   img.src=url;
   await img.decode();
   if(target.isConnected)target.replaceChildren(img);
  }finally{URL.revokeObjectURL(url)}
 }catch{target.textContent='这次没取到地图，可以打开高德查看。'}
 finally{clearTimeout(timer);box.removeEventListener('close',abort)}
}

let directions=false;
function chase({deferMap=false}={}){
 directions=false;
 const l=current(),n=complete().length,stations=all().filter(x=>!x.back).length;
 const left=T.stat(trip.queue).minutes;
 const offline=mode==='demo';
 const deferred=!offline&&deferMap;
 const progress=A.repeat(stations,i=>`<i class="${i<n?'earned':i===n?'hiding':''}">${i<n?icon('ok'):i===n?'?':''}</i>`);
 const meta=l.allowance?(l.back?'返回起点':n?'已找到 '+n+' 次':'第一条线索'):(km(l.meters)+' · 约 '+l.minutes+' 分钟');
 const title=l.back?'一起回去吧。':l.to.clue;
 screen('chase',`<section id="map-wrap" class="${offline?'practice':'official'}" aria-label="${modeNote()}">
  ${offline?Stage.practice(l):'<div id="map">'+(deferred?'':'<div class="unfold">'+word+'<i></i></div>')+'</div>'}
 </section>
 <section class="dock">
 <div class="meta"><span class="trackline">${progress}</span><span class="measure">${meta}</span>${offline?'<small>试走 · 余约 '+left+' 分钟</small>':amapLink(l)}</div>
 <h1>${html(title)}</h1>
 <div class="course">
  <div class="track-label"><span class="map-kind">${offline?'纸上漫游':deferred?html(l.from.name)+' 出发':'正在打开地图'}</span>${offline?'':'<button type="button" data-act="swapMap" class="swap-map" hidden>'+icon('map')+'<span>步行路线</span></button>'}${btn('replay',icon('again')+'重播','replay')}</div>
 </div>
 <p class="sub overrun" role="status" ${trip.extra?'':'hidden'}>${trip.extra?'预计超出计划 '+trip.extra+' 分钟':''}</p>
 <div class="actions">${btn('adjust',icon('tune')+'改路线','secondary')}${press('follow',offline?(l.back?'回去':'跟上它'):l.back?'回到起点了':'我到了')}</div>
 </section>`);
 saveSession();
 if(offline)Stage.rehearse(root,runnerHat());
 else if(deferred)Stage.pauseMap($('#map'),runnerHat(),'已恢复当前进度','载入本段地图');
 else drawMap();
}
function drawMap(){
 if(step!=='chase'||!$('#map')||busy)return;
 const leg=current(),intent=trip.intent;
 Stage.mount($('#map'),leg,{judge:isJudge,directions,past:trip.past,hat:runnerHat(),
  onWalking:route=>{
   if(!leg.allowance||leg!==current())return;
   T.applyWalking(leg,route,intent);
   $('.measure').textContent=km(leg.meters)+' · 约 '+leg.minutes+' 分钟';
   trip.extra=Math.max(0,T.stat(all()).minutes-trip.budget);
   const note=$('.overrun');
   note.hidden=!trip.extra;
   note.textContent=trip.extra?'预计超出计划 '+trip.extra+' 分钟':'';
   if(menu==='route'&&box.open){
    const wasOpen=Boolean(box.querySelector('.route-more')?.open);
    const active=document.activeElement;
    const focusAct=active&&box.contains(active)?active.dataset?.act||'':'';
    const focusSummary=active&&active.tagName==='SUMMARY'&&box.contains(active);
    routeInfo(wasOpen,true);
    if(focusSummary)box.querySelector('.route-more>summary')?.focus({preventScroll:true});
    else if(focusAct)box.querySelector(`[data-act="${focusAct}"]`)?.focus({preventScroll:true});
   }
  },
  resolve:async signal=>T.pickLive(await provider.walk({from:leg.from.point,to:leg.to.point},signal),intent)});
}
let spot=0;
function arrive(){
 if(!trip?.queue.length)return;
 const l=current();
 if(l.back){trip.past.push(trip.queue.shift());finish();return}
 if(!l.quest)assignQuests(trip.past,trip.queue);
 spot=Math.floor(Math.random()*3);
 const name=l.to.name;
 screen('hide',`<div class="play">
 <div class="scene-title"><p class="meta">${mode==='demo'?'试走到达':'已确认到达'} · ${html(name)}</p><h1>它躲在哪里？</h1></div>
 <div class="art">${Stage.streetScene(l.to,spot)}
 ${[0,1,2].map(i=>btn('seek:'+i,'','zone spot'+i,spot===i?'找到紫色尾巴':['看看左边','看看中间','看看右边'][i])).join('')}</div>
 <div class="play-foot"><p class="sub" id="tip" role="status">找找那截会动的紫尾巴</p><div class="hide-tools">${questButton(l)}${btn('hint','给我个提示','textline')}</div></div></div>`);
 saveSession();
}
function showFound(p,isNew){
 const next=current(),leg=trip?.past.at(-1);
 if(leg&&!leg.quest)leg.quest=P.pickSideQuest(leg,{index:Math.max(0,complete().length-1),remaining:trip.queue.filter(x=>!x.back).length});
 screen('found',`<div class="play">
 <article class="portrait" style="--accent:${Collection.tones[p.hat][0]}">
 <div class="still">${Collection.diorama(p.hat)}
 <div class="prize">${mon('idle','auto')}</div>
 <div class="edition">${word}<span>${pad(hats.indexOf(p.hat)+1)} <i>/</i> ${pad(hats.length)}</span></div></div>
 <div class="caption"><div><p class="credit">${icon('ok')}${!storeOK?'本次已收集':isNew?'新帽子已收藏':'已收藏'}</p>
 <h1>${M.HAT_META[p.hat].shortName}</h1><p class="address">第 ${pad(complete().length)} 站 <i>·</i> ${html(p.name)}</p></div>
 ${ib('print','save','保存这张收藏卡')}</div>
 </article>
 <div class="play-foot"><p id="found-quip" role="status"${leg?.questDone?' class="quest-reply"':''}>${html(leg?.questDone&&leg?.quest?.reply?leg.quest.reply:p.quip)}</p>${questButton(leg)}<div class="actions">
 ${btn('bag','试戴帽子','secondary')}${press('next',!next?'收好今天':next.back?'一起回去':'追下一站')}</div>
 </div></div>`);
 suit(p.hat,'ear');
 saveSession();
}
function reveal(){
 if(step!=='hide'||!trip?.queue.length||trip.queue[0].back)return;
 const leg=trip.queue.shift(),p=leg.to;
 trip.past.push(leg);
 trip.fixed=remainingFixed(trip);
 history.rememberStop(p.id);
 if(profileSaved&&profile){
  const updated=P.recordProfileRecent(profile,p,mode);
  if(updated&&updated!==profile){profile=updated;persistProfile(profile);}
 }
 const isNew=!owned.includes(p.hat);
 if(isNew){owned.push(p.hat);save()}
 showFound(p,isNew);
}
function routeInfo(detailsOpen=false,silentRefresh=false){
 if(!trip)return;
 const a=trip.intent,legs=all(),pastCount=trip.past.length,doneStops=complete().length,totalStops=legs.filter(l=>!l.back).length;
 const totalStat=T.stat(legs),totalMin=totalStat.minutes,totalStay=legs.reduce((sum,l)=>sum+(l.stay||0),0),totalWalk=Math.max(0,totalMin-totalStay);
 const pastMin=T.stat(trip.past).minutes;
 const remStat=T.stat(trip.queue),remMin=remStat.minutes,remStay=trip.queue.reduce((sum,l)=>sum+(l.stay||0),0),remWalk=Math.max(0,remMin-remStay);
 const margin=trip.budget-totalMin,over=Math.max(0,-margin),hasRem=trip.queue.length>0;
 const anyAllowance=legs.some(l=>l.allowance),allAllowance=legs.length>0&&legs.every(l=>l.allowance);
 const remAnyAllowance=trip.queue.some(l=>l.allowance),remAllAllowance=trip.queue.length>0&&trip.queue.every(l=>l.allowance);
 const sourceStamp=mode==='demo'?'试走示意':mode==='live'?'高德实时':(hasRem?(remAllAllowance?'预估用时':remAnyAllowance?'含估算':'高德步行'):(allAllowance?'预估用时':anyAllowance?'含估算':'高德步行'));
 const progressText=hasRem?(trip.queue[0].back?'正在返程':`已找到 ${doneStops} / ${totalStops} 站`):(totalStops?`已找到 ${doneStops} / ${totalStops} 站`:'已走完');
 const nextSceneStop=trip.queue.find(l=>!l.back);
 const ticketHat=nextSceneStop?.to?.hat||(hasRem?runnerHat():'')||complete().at(-1)?.to?.hat||chosenHat();
 const heroNum=hasRem?`<span class="ticket-prefix">还要</span><strong>${remMin}</strong><span class="ticket-unit">分钟</span>`:`<span class="ticket-prefix">共用</span><strong>${totalMin}</strong><span class="ticket-unit">分钟</span>`;
 const heroSplit=hasRem
  ?(remStay?`走 ${remWalk} 分钟 + 停 ${remStay} 分钟`:trip.queue[0]?.back?`返程步行 ${remWalk} 分钟`:`走 ${remWalk} 分钟`)
  :(totalStay?`走 ${totalWalk} 分钟 + 停 ${totalStay} 分钟`:`走 ${totalWalk} 分钟`);
 const marginBadge=hasRem
  ?(margin>0?`<span class="ticket-margin ok">余量 ${margin} 分钟</span>`:margin===0?'<span class="ticket-margin exact">没有多余时间</span>':`<span class="ticket-margin over">预计超时 ${over} 分钟</span>`)
  :(margin>0?`<span class="ticket-margin ok">比预算省 ${margin} 分钟</span>`:margin===0?'<span class="ticket-margin exact">刚好在预算内</span>':`<span class="ticket-margin over">超出预算 ${over} 分钟</span>`);
 const stopRows=legs.map((l,i)=>{
  const isDone=i<pastCount;
  const isCurrent=i===pastCount&&step!=='end';
  const isActive=isCurrent&&step!=='found';
  const cls=isDone?' done':isCurrent?' current':l.back?' return-stop':' upcoming';
  const statusLabel=isDone?(mode==='demo'?'已试走':l.back?'已返回':'已找到'):isActive?(step==='hide'?'已到达 · 找尾巴':l.back?'正在返程':'正在追踪'):isCurrent?(l.back?'下一段 · 返程':'下一站'):(l.back?'返程':'待出发');
  const distPart=!l.allowance&&Number.isFinite(l.meters)?[km(l.meters),'约 '+l.minutes+' 分钟']:['预估 '+l.minutes+' 分钟'];
  const stayPart=l.stay?['停 '+l.stay+' 分钟']:[];
  const metaText=[statusLabel,...distPart,...stayPart].join(' · ');
  const nodeHTML=isDone
   ?`<span class="stop-node done-node" aria-hidden="true">${icon('ok')}</span>`
   :isCurrent
    ?`<span class="stop-node cur-node" aria-hidden="true">${l.back?icon('home'):'?'}</span>`
    :`<span class="stop-node${l.back?' ret-node':''}" aria-hidden="true">${l.back?icon('home'):''}</span>`;
  const hatBadge=!l.back&&l.to?.hat&&l.to.hat!=='none'&&M.HAT_META[l.to.hat]?`<span class="stop-hat" aria-hidden="true">${M.renderHatBadgeSVG(l.to.hat,'stop-hat-svg')}</span>`:'';
  return `<div class="stop${cls}">${nodeHTML}<div class="stop-body"><strong>${html(l.to.name)}</strong><small>${html(metaText)}</small></div>${hatBadge}</div>`;
 }).join('');
 const planned=hasRem?trip.queue:legs;
 const covered=a.want.filter(t=>planned.some(l=>!l.back&&l.to.tags.includes(t))).map(t=>T.tags[t]).filter(Boolean);
 const avoid=a.avoid.map(t=>T.tags[t]).filter(Boolean);
 const whyParts=[
  covered.length?'优先考虑'+covered.slice(0,3).join('、'):'',
  avoid.length?'避开'+avoid.join('、'):'',
  a.shortWalk?'少走路':'',
  a.slow?'按慢步速估时':'',
  planned.some(l=>l.back)?'已计入返程':''
 ].filter(Boolean);
 const distance=totalStat.meters!=null?km(totalStat.meters)+' · ':'';
 const totalLine=distance+'约 '+totalMin+' 分钟（走 '+totalWalk+' + 停 '+totalStay+' 分钟）';
 const budgetDetail=trip.budget+' 分钟 · 已用 '+pastMin+' 分钟 · '+(hasRem?'预计还要 '+remMin+' 分钟':'已走完');
 const routeSource=allAllowance?'按预设点间距离估算。':anyAllowance?'部分路段按高德步行路线估时，其余按预设点间距离估算。':'按高德步行路线估时。';
 const sourceNote=mode==='demo'
  ?'离线试走使用虚构街区，距离和用时均为示意。'
  :mode==='city'
   ?routeSource+(trip.caveats?.length?'无需入店。':'藏点在路边，无需入店。')
   :'高德提供步行路线，每段多留 1 分钟。'+(a.want.includes('water')?'路线可能只有部分路段临水。':'')+(trip.caveats?.length?'无障碍条件和客流请现场确认。':'天气、室内遮蔽、无障碍条件、客流与营业情况请现场确认。');
 const footerCTA=step==='end'?press('close','收好'):press('adjust','调整剩下的路');
 sheet('route','这趟路',`<section class="route-ticket" aria-label="行程用时摘要">
  <div class="ticket-main">
   <div class="ticket-eyebrow"><span class="ticket-stamp">${html(sourceStamp)}</span><span class="ticket-prog">${html(progressText)}</span></div>
   <p class="ticket-time">${heroNum}</p>
   <p class="ticket-split">${html(heroSplit)}</p>
   <div class="ticket-foot">${marginBadge}</div>
  </div>
  <div class="ticket-art" aria-hidden="true">${ticketMonkeeSVG(ticketHat)}</div>
 </section>
 <div class="stops" aria-label="站点进度">
  <div class="stop stop-origin"><span class="stop-node origin-node" aria-hidden="true"></span><div class="stop-body"><strong>${html(trip.origin.name)}</strong><small>从这里出发</small></div></div>
  ${stopRows}
 </div>
 <details class="route-more"${detailsOpen?' open':''}>
  <summary><span>全程用时和选路原因</span><span class="route-more-tag">${html(sourceStamp)}</span></summary>
  <dl class="route-facts">
   <div><dt>全程</dt><dd>${html(totalLine)}</dd></div>
   <div><dt>预算</dt><dd>${html(budgetDetail)}</dd></div>
   <div><dt>选路</dt><dd>${html(whyParts.length?whyParts.join('，'):'按可用时间和步行距离挑选')}</dd></div>
   <div><dt>来源</dt><dd>${html([...(trip.caveats||[]),sourceNote].join(' '))}</dd></div>
  </dl>
 </details>
 <div class="route-foot">${footerCTA}</div>`,{keepFocus:silentRefresh});
}
function options(){
 const styleLabel=step==='chase'?MonkeeMaps.styleAction():'';
 const styleRow=styleLabel?btn('mapStyle',styleLabel+icon('map'),'row'):'';
 sheet('options','接下来',`<div class="rows">${btn('route','看整条路'+icon('trail'),'row')+styleRow+(step==='chase'&&mode!=='demo'?btn('reloadMap','重新载入地图'+icon('again'),'row'):'')+(step==='chase'&&mode==='live'?btn('inspect','本段步行详情','row'):'')+(step==='chase'&&!current().back?btn('skip','跳过这一站','row'):'')+btn('adjust','改主意了'+icon('tune'),'row')+btn('bag','我的帽子'+icon('hat'),'row')+btn('how','怎么玩','row')+btn('finish',trip.past.length?'就走到这儿':'回到首页','row')}</div><p class="sub">${modeNote()}</p>`)
}
function adjust(){
 const spent=T.stat(trip.past).minutes;
 const remStat=T.stat(trip.queue),remStay=trip.queue.reduce((sum,l)=>sum+l.stay,0),remWalk=remStat.minutes-remStay;
 const where=trip.past.at(-1)?.to||trip.origin;
 if(step==='hide')return sheet('at','已经到这儿了',`<p class="sub">找到尾巴后再选下一站。也可以现在结束。</p>${press('close','继续找')}${btn('finish','结束散步','textline')}`);
 const canReturn=where.k!==trip.origin.k;
 const quick=[btn('pivot:water','去水边'),btn('pivot:short','少走点'),btn('pivot:food','找吃的'),btn('pivot:busy','热闹点'),canReturn?btn('back','直接回起点'):''].filter(Boolean).join('');
 sheet('adjust','改主意了',`<p class="sub">从${html(where.name)}继续出发。总预算 ${trip.budget} 分钟${spent?`（已用 ${spent} 分钟）`:''}，剩余可用约 ${Math.max(0,trip.budget-spent)} 分钟${trip.queue.length?`（当前剩余步行 ${remWalk} + 停留 ${remStay} 分钟）`:''}。</p>
 ${field('','比如，不去咖啡店了，换成沿河…','改道','change')}
 <div class="chips quick-pivots" aria-label="快捷改道">${quick}</div>
 <div class="rows">${btn('rest','累了，找个座','row')+btn('reroll','换个地方'+icon('again'),'row')+(trip.queue.length?btn('remaining','调整剩余时间'+icon('clock'),'row'):'')+btn('finish',spent?'就走到这儿':'回到首页','row')}</div>`);
}
function finish(){
 dismiss();
 clearSession();
 if(!trip?.past.length)return homeView(true);
 trip.queue=[];
 const legs=complete(),stats=T.stat(trip.past),last=legs.at(-1);
 screen('end',`<div class="play"><div class="scene-title"><p class="meta">${mode==='demo'?'青桥试走':'苏州散步'} · ${legs.length} 站</p><h1>今天，找到你了。</h1></div>
 <div id="poster"><div class="souvenir">${A.mapHero()}${mon('idle','smile')}</div><div class="badges">${legs.map(l=>M.renderHatBadgeSVG(l.to.hat)).join('')}</div>
 <p>${mode==='city'?html(trip.origin.name)+(trip.past.at(-1).back?' · 已返回起点':' → '+html(trip.past.at(-1).to.name)):km(stats.meters)+'　约 '+stats.minutes+' 分钟'}</p></div>
 <div class="play-foot">${btn('route','看看走过的路','textline')}<div class="actions">${btn('save',icon('save')+'存卡片','secondary')}${press('home','再走一趟')}</div></div></div>`);
 suit(last?.to.hat,'ear');
}

async function artwork(node,width,height=width){
 const src=node.cloneNode(true);
 src.setAttribute('width',width);src.setAttribute('height',height);
 src.setAttribute('style','color:#b89cff');
 const image=new Image();
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(src));
 await image.decode();
 return image;
}
const ink=(ctx,text,x,y,size,color='#f7f7f2',weight=600,max=1020)=>{
 ctx.font=weight+' '+size+'px "PingFang SC",system-ui,sans-serif';ctx.fillStyle=color;ctx.fillText(text,x,y,max);
};
async function keepsake(){
 if(exporting)return;
 const v=version,spot=complete().at(-1)?.to;
 if(!spot||step!=='found')return;
 exporting=true;
 try{
 const card=document.querySelector('.portrait');
 const [art,figure,logo]=await Promise.all([artwork(card.querySelector('.diorama'),1200),artwork(card.querySelector('#pal').shadowRoot.querySelector('svg'),744),artwork(card.querySelector('.signature'),364,89)]);
 if(v!==version||box.open)return;
 const c=document.createElement('canvas');c.width=1200;c.height=1620;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#101015';ctx.fillRect(0,0,1200,1620);
 ctx.drawImage(art,0,0);ctx.drawImage(logo,82,59);
 ctx.save();ctx.translate(600,572);ctx.rotate(-Math.PI/30);
 ctx.shadowColor='#52317f';ctx.shadowOffsetY=11;ctx.drawImage(figure,-372,-372);ctx.restore();
 const mask=ctx.createLinearGradient(0,1010,0,1200);mask.addColorStop(0,'#10101500');mask.addColorStop(1,'#101015');
 ctx.fillStyle=mask;ctx.fillRect(0,1010,1200,190);
 ink(ctx,card.querySelector('.edition span').textContent,954,117,42);
 ink(ctx,mode==='demo'?'青桥试走':'苏州散步',81,1288,42,'#7decae');
 ink(ctx,card.querySelector('h1').textContent,76,1419,100);
 ink(ctx,card.querySelector('.address').textContent,81,1531,46,'#ceccd5',450);
 const url=c.toDataURL('image/png');
 if(v!==version||box.open)return;
 sheet('card','保存收藏卡',`<img class="card" src="${url}" alt="${M.HAT_META[spot.hat].shortName}"><a class="primary" download="Monkee-${spot.hat}.png" href="${url}">保存图片</a>`);
 }finally{exporting=false}
}


async function postcard(){
 if(exporting)return;
 const v=version;
 if(step!=='end'||!trip?.past.length)return;
 exporting=true;
 try{
 const c=document.createElement('canvas');c.width=900;c.height=1200;
 const ctx=c.getContext('2d'),stats=T.stat(trip.past),legs=complete();
 ctx.fillStyle='#080809';ctx.fillRect(0,0,900,1200);
 function type(text,x,y,size,col='#f7f7f2',weight=600,max=758){
  ctx.font=weight+' '+size+'px "PingFang SC", system-ui, sans-serif';ctx.fillStyle=col;ctx.fillText(text,x,y,max)
 }
 const mark=document.createElement('div');mark.innerHTML=word;

 const logo=await artwork(mark.firstElementChild,310,76);
 ctx.drawImage(logo,65,46);
 type(mode==='demo'?'青桥试走':'苏州散步',652,98,33);
 type('今天，找到你了。',62,237,legs.length<=3?78:61);
 type(mode==='city'?trip.origin.name+'出发  ·  找到 '+legs.length+' 次':km(stats.meters)+'   ·   约 '+stats.minutes+' 分钟',67,321,38,'#c7cdce');
 const items=legs.slice(0,5);
 const art=await artwork($('#pal').shadowRoot.querySelector('svg'),570);
 const base=items.length<=3?812:484;
 if(items.length<=3){
  const backdrop=await artwork(document.querySelector('.souvenir .paper'),1300,889);
  ctx.drawImage(backdrop,191,390,518,354);
  ctx.save();ctx.translate(380,516);ctx.rotate(-.15);
  ctx.drawImage(art,-129,-129,258,258);ctx.restore();
 }else ctx.drawImage(art,606,116,230,230);
 const pictures=await Promise.all(items.map(l=>new Promise(resolve=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(M.renderHatBadgeSVG(l.to.hat).replace('viewBox','width="360" height="246" viewBox'));
 })));
 items.forEach((l,i)=>{
  const y=base+i*110+Math.max(0,3-items.length)*53;
  type(pad(i+1),67,y+26,32,'#b89cff');if(pictures[i])ctx.drawImage(pictures[i],145,y-60,142,96);
  type(l.to.name,311,y,37,'#f7f7f2',600,506);type(M.HAT_META[l.to.hat].shortName,312,y+43,28,'#b5b5ba',400);
 });
 type((mode==='demo'?'示意街区 · 试走记录':'步行计划 · 手动到达')+(legs.length>5?' · 前五站':''),67,1134,25,'#b6b6be',400);
 const url=c.toDataURL('image/png');
 if(v!==version||box.open)return;
 sheet('card','散步纪念卡',`<img class="card" src="${url}" alt="今天的帽子与路线记录"><a class="primary" download="Monkee-walk.png" href="${url}">保存图片</a><small class="count">也可以长按图片保存</small>`);
 }finally{exporting=false}
}
function resumeSummary(saved){
 const t=saved.trip,done=t.past.filter(l=>!l.back).length,total=t.past.concat(t.queue).filter(l=>!l.back).length;
 if(saved.step==='hide')return `第 ${done+1} 站，接着找尾巴。`;
 if(saved.step==='found')return `${t.origin.name}出发 · 已找到 ${done} / ${total} 站。`;
 if(t.queue[0]?.back)return `已找到 ${done} 站，正往${t.origin.name}走。`;
 return `${t.origin.name}出发 · 正去第 ${done+1} 站`;
}
function promptResume(saved){
 pendingResume=saved;
 const offline=typeof navigator!=='undefined'&&navigator.onLine===false;
 sheet('resume','继续刚才的散步？',`<p class="sub">${html(resumeSummary(saved))}${offline?'（离线）':''}</p>${press('resume','继续这趟路')}${btn('discardResume','重新开始','textline')}`);
}
function resumeTrip(){
 const saved=pendingResume;
 if(!saved){dismiss();return}
 pendingResume=null;
 mode='city';
 origin=saved.trip.origin;
 trip=saved.trip;
 custom=[];
 wording='';
 for(const l of trip.past)if(!l.back&&l.to?.hat&&!owned.includes(l.to.hat))owned.push(l.to.hat);
 assignQuests(trip.past,trip.queue);
 dismiss();
 if(saved.step==='hide')arrive();
 else if(saved.step==='found')showFound(trip.past.at(-1).to,false);
 else chase({deferMap:true});
}
const samples=['想沿河走半小时，清静点，走完回来','想吃蛋糕，顺便喝杯咖啡'];
document.addEventListener('click',e=>{
 const key=e.target.closest('[data-act]')?.dataset.act;
 if(!key)return;
 const [act,arg]=key.split(':');
 if(busy&&act!=='cancel')return;
 switch(act){
 case 'cancel':request?.abort();break;
 case 'close':dismiss();break;
 case 'how':help();break;
 case 'profile':profilePanel(true);break;
 case 'prefVibe':if(P.VIBES.includes(arg)){draftProfile.vibe=arg;syncPrefUI('prefVibe','prefPace',draftProfile)}break;
 case 'prefPace':if(P.PACES.includes(arg)){draftProfile.pace=arg;syncPrefUI('prefVibe','prefPace',draftProfile)}break;
 case 'launchVibe':if(launchDraft&&P.VIBES.includes(arg)&&arg!=='any'){launchDraft.vibe=launchDraft.vibe===arg?'any':arg;syncPrefUI('launchVibe','launchPace',launchDraft)}break;
 case 'launchPace':if(launchDraft&&P.PACES.includes(arg)&&arg!=='any'){launchDraft.pace=launchDraft.pace===arg?'any':arg;syncPrefUI('launchVibe','launchPace',launchDraft)}break;
 case 'launchGo':confirmLaunch();break;
 case 'launchSkip':skipLaunch();break;
 case 'saveProfile':saveProfileChoice();break;
 case 'forgetProfile':forgetProfile();break;
 case 'pivot':{
  const map={water:'换成沿河水边走走',short:'累了，少走点',food:'想找点吃的',busy:'想再热闹一点'};
  if(map[arg])go(map[arg],{redo:true});
  break;
 }
 case 'quest':{
  const targetLeg=step==='hide'?current():step==='found'?trip?.past.at(-1):null;
  if(!targetLeg?.quest)break;
  targetLeg.questDone=!targetLeg.questDone;
  const el=document.querySelector('[data-act="quest"]');
  if(el){
   el.classList.toggle('done',targetLeg.questDone);
   el.setAttribute('aria-pressed',targetLeg.questDone?'true':'false');
   el.innerHTML=`${icon(targetLeg.questDone?'ok':'spark')}<span>${targetLeg.questDone?'已打卡 · ':'顺手找 · '}${html(targetLeg.quest.text)}</span>`;
  }
  if(step==='found'){
   const quipEl=$('#found-quip');
   if(quipEl){
    quipEl.textContent=targetLeg.questDone?(targetLeg.quest.reply||targetLeg.to.quip):targetLeg.to.quip;
    quipEl.classList.toggle('quest-reply',targetLeg.questDone);
   }
  }else if(step==='hide'){
   const tipEl=$('#tip');
   if(tipEl){
    tipEl.textContent=targetLeg.questDone?(targetLeg.quest.reply||'记下这个小发现'):'找找那截会动的紫尾巴';
    tipEl.classList.toggle('quest-reply',targetLeg.questDone);
   }
  }
  if(targetLeg.questDone)$('#pal')?.play('ear');
  break;
 }
 case 'duration':durationPanel();break;
 case 'remaining':durationPanel(true);break;
 case 'time':setDuration(+arg);break;
 case 'againTime':trimTrip(false,+arg);break;
 case 'skip':trimTrip(true);break;
 case 'mode':modePanel();break;
 case 'aboutLive':dismiss();notice('高德服务尚未连接，可以先试走');break;
 case 'live':searchModal('origin');break;
 case 'judgeOrigin':{
  const target=JUDGE_ORIGINS.find(p=>p.id===arg);
  if(target)chooseStart(target);
  break;
 }
 case 'demo':if(!isJudge)switchMode('demo',T.home);break;
 case 'city':if(!isJudge)switchMode('city',Suzhou.points.find(p=>p.id===arg));break;
 case 'similar':dismiss();deferred();break;
 case 'retryGo':dismiss();deferred?.();break;
 case 'retryLookup':if(lastLookupQuery)lookup(lastLookupQuery);break;
 case 'home':dismiss();homeView(true);break;
 case 'random':dismiss();wording='';custom=[];go();break;
 case 'sample':wording=(mode==='city'||isJudge)&&arg==='1'?'想吃点甜的，再喝杯咖啡':samples[arg];homeView();$('#wish').focus();break;
 case 'choose':edit=custom.slice();choose();break;
 case 'add':if(addPlace((mode==='city'?Suzhou.points:T.catalog).find(p=>p.id===arg)))choose();break;
 case 'up':edit.splice(arg-1,0,edit.splice(+arg,1)[0]);choose();break;
 case 'del':edit.splice(+arg,1);choose();break;
 case 'accept':custom=edit.slice();dismiss();homeView();break;
 case 'lookup':searchModal('stop');break;
 case 'pick':{
  const rawPick=choiceList[arg];
  if(!rawPick)break;
  const knownLandmark=lastLookupQuery&&T.catalog.concat(Suzhou.points).some(q=>q.name===lastLookupQuery)&&String(rawPick.name||'').startsWith(lastLookupQuery)?lastLookupQuery:'';
  const boundName=candidateType==='confirm'&&confirmingName?confirmingName:knownLandmark;
  const p=boundName?{...rawPick,confirmedFor:boundName}:rawPick;
  if(candidateType==='origin')chooseStart(p);
  else if(addPlace(p)){
   if(candidateType==='confirm'){
    if(pendingLookups.length)searchModal('confirm',pendingLookups.shift());
    else{dismiss();deferred(null,edit.slice())}
   }else choose();
  }
  break;
 }
 case 'bag':wardrobe(step==='found'?complete().at(-1).to.hat:chosenHat());break;
 case 'putOn':
  if(owned.includes(arg)){
   wear=arg;save();dismiss();
   if(step==='home')suit(chosenHat());
   if(step==='chase')Stage.wear(runnerHat());
   notice('戴好啦');
  }
  break;
 case 'wear':
  if(arg==='none'||owned.includes(arg)){
   wear=arg==='none'?'none':arg;save();wardrobe();
   if(step==='home'){if(chosenHat())suit(chosenHat());else $('#pal').setAttribute('hat','cap')}
   if(step==='chase')Stage.wear(runnerHat());
  }else notice('找到 Monkee 就能解锁帽子');
  break;
 case 'extend':dismiss();deferred(+arg);break;
 case 'route':routeInfo();break;
 case 'inspect':inspect();break;
 case 'swapMap':directions=!directions;drawMap();break;
 case 'replay':Stage.replay();break;
 case 'reloadMap':{
  if(!directions&&MonkeeMaps.loading?.(current())){dismiss();break}
  const m=$('#map'),k=$('.map-kind');
  if(m)m.innerHTML='<div class="unfold">'+word+'<i></i></div>';
  if(k)k.textContent='正在打开地图';
  drawMap();dismiss();break;
 }
 case 'resume':resumeTrip();break;
 case 'discardResume':clearSession();dismiss();break;
 case 'mapStyle':
  dismiss();
  try{MonkeeMaps.toggleStyle()}catch{notice('地图切换失败，请稍后再试')}
  break;
 case 'options':options();break;
 case 'adjust':adjust();break;
 case 'back':go('现在回起点',{redo:true,back:true});break;
 case 'finish':finish();break;
 case 'rest':go('累了，想找个地方坐坐',{redo:true});break;
 case 'reroll':go('',{redo:true,shuffle:true});break;
 case 'follow':if(step==='chase')arrive();break;
 case 'seek':
  if(step!=='hide')break;
  if(+arg===spot)reveal();
  else{
   const tipEl=$('#tip');
   tipEl.classList.remove('quest-reply');
   tipEl.textContent='差一点。再看看哪儿在动？';
   if(!Stage.reduced())$('.art').animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:240});
  }
  break;
 case 'hint':if(step==='hide'){$('.spot'+spot).classList.add('shown');const tipEl=$('#tip');tipEl.classList.remove('quest-reply');tipEl.textContent=['看左边','就在中间','看看右边'][spot]}break;
 case 'next':if(step==='found'&&trip){if(current())chase();else finish();}break;
 case 'print':keepsake().catch(()=>notice('卡片生成失败，请重试'));break;
 case 'save':postcard().catch(()=>notice('图片生成失败，请截屏保存'));break;
 }
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='wishForm'){wording=$('#wish').value;openLaunchCard()}
 if(e.target.id==='changeForm'){const v=$('#change').value;if(v.trim())go(v,{redo:true});else notice('说说你想怎么改')}
 if(e.target.id==='queryForm')lookup($('#query').value);
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-role="launchRemember"]')&&launchDraft){launchDraft.remember=e.target.checked}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.target.matches('textarea')){e.preventDefault();e.target.form.requestSubmit()}
});
document.addEventListener('input',e=>{
 if(e.target.matches('textarea'))fit(e.target);
 if(e.target.id==='wish'){wording=e.target.value;$('#pal').play('ear')}
});

window.addEventListener('pagehide',()=>{
 if(!isJudge&&mode==='city'&&trip&&(step==='chase'||step==='hide'||step==='found'))saveSession();
});

homeView();
const restored=loadSession();
if(restored)promptResume(restored);
if(/^https?:$/.test(location.protocol)){
 fetch('/api/status',{redirect:'error',credentials:apiCreds,signal:AbortSignal.timeout(4000)}).then(r=>r.ok?r.json():{}).then(s=>{
  if(s&&typeof s==='object'&&Object.hasOwn(s,'ready')){
   available=s.ready===true;
   hasMap=available&&s.maps===true;
   if(!isJudge&&s.intent===true)window.MonkeeInterpreter?.enableRemote?.();
   if(menu==='mode'&&box.open)modePanel();
  }
 }).catch(()=>{});
}
})();
