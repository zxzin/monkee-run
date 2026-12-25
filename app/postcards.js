// Small landscapes for the departure sheet. The atlas and the hunt share the same landmarks.
(function (g) {
'use strict';
const {repeat, at, boat, tower, bridge, house, tree} = g.Atlas;
let serial=0;
const stars = pts=>pts.map(([x,y,r])=>at(x,y,r,'<path fill="#fff6cf" d="M0-10Q1 0 8 0Q1 1 0 10Q-1 1-8 0Q-1 0 0-10Z"/>')).join('');
const hill=(y,color,d)=>`<path fill="${color}" d="M-10 ${y}${d} L340 250H-10Z"/>`;
const line=(d,color,w,opacity=1)=>`<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none" opacity="${opacity}"/>`;
const glow=(x,y,r,color,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${o}"/>`;
const sun=(x,y,r,c)=>glow(x,y,r*1.57,c,.08)+glow(x,y,r*1.25,c,.13)+glow(x,y,r,c);
const bird=(x,y,s)=>at(x,y,s,line('M-11 0Q-4 -2 0 4Q3 -3 10 -4','#192949',2.6));
const foliage=(x,y,s,c,light)=>at(x,y,s,`
 <path fill="${c}" d="M-50 22Q-68-2-45-7Q-49-27-28-27C-20-50 8-48 13-34Q35-45 39-23Q65-12 43 13Z"/>
 <path fill="${light}" d="M-43-7Q-45-27-25-23Q-16-46 3-36Q-13-34-15-13Q-31-22-43-7M7-22Q7-33 21-33Q10-30 7-22"/>`);
const lantern=(x,y,s)=>at(x,y,s,`
 ${glow(0,0,35,'#ff9438',.11)}${glow(0,0,23,'#ff8735',.22)}
 <path d="M0-14v-32M0 16v12" stroke="#461f2a" stroke-width="2"/>
 <path d="M0 15v11" stroke="#e8432f" stroke-width="4"/>
 <ellipse rx="12" ry="16" fill="#ee422d"/>
 <ellipse rx="8.2" ry="15" fill="#ff9841"/>
 <ellipse rx="4" ry="14" fill="#ffdf6a"/>
 <path d="M-6-14H6M-6 15H6" stroke="#632338" stroke-width="4"/>`);

function canal({sky,ground}){
 return `<rect width="320" height="222" fill="${sky}"/>
 ${sun(218,77,37,'#fff0ba')}
 <path fill="#ffefde" opacity=".86" d="M65 95h67q-3-6-16-6-10-17-31-2-16-3-20 8M243 67h53q-6-8-14-5-14-12-23 1-9-2-16 4"/>
 ${bird(154,81,.64)}${bird(175,74,.45)}
 ${hill(115,'#659aca','Q38 101 75 111T146 109T226 96T338 91')}
 ${hill(113,'#316491','Q33 94 77 122Q139 96 182 123Q255 93 330 114')}
 <path fill="${ground}" d="M0 129h320v93H0z"/>
 <path fill="#ffefa8" opacity=".72" d="M201 142h39l-9 3 17 3-55 3 32 4-21 2 45 1-40 3 24 5-44 2 36-8-40-2 23-4-24-3Z"/>
 ${tree(257,126,.52,0)}${tree(275,125,.72,1)}${house(315,123,.57)}
 ${tree(17,132,.74,1)}${house(55,127,.63)}${house(98,132,.41)}
 <path fill="#22203c" d="M-6 128l132 8-20 8-115 9M235 132l96-13v15l-107 5Z"/>
 ${bridge(176,137,.92,-3)}
 <path fill="#203f79" opacity=".55" d="M-1 152l116-10-24 6 15 3-55 6 18 5-84 15M114 146l29-1 8 4 1 9-23-5 9-2-23-1M225 144l35-7-4 6-22 7 13 1-26 5Z"/>
 ${line('M8 159l42-4m28 13 21-2m-69 22 51-5m100 21 32-2m-39 9 12-1m78-43 32-3m-54 19 45-6','#9ce9ed',3,.84)}
 <g class="skiff">${boat(160,180,1.06,-5)}${line('M89 191l36-1m43 0 32-5m-49 11 17-1','#ccfbff',2.7)}</g>
 ${foliage(9,223,1.42,'#0f4450','#348b74')}${foliage(76,239,1.1,'#102741','#0c615f')}
 ${foliage(289,232,1.68,'#114759','#2c9176')}${foliage(320,213,1.12,'#112c4c','#176255')}
 ${stars([[74,173,.54],[237,176,.58],[208,191,.41]])}
 ${at(280,-6,1,`<path d="M-72 0Q-14 46 52 7V-2" fill="#143e50"/>${repeat(8,i=>at(47-i*13,13-i*1.7,1,`<path fill="#134658" d="M0 0q7 16-2 ${i<4?76-10*i:39-i*3}Q-8 13-4 0"/>`,i*2-2))}`)}
 `;
}

function bamboo(x,y,s,angle){
 return at(x,y,s,`<path d="M-2 0Q16-50 1-109" stroke="#12312d" stroke-width="4" fill="none"/>
 ${repeat(8,i=>at(6,-19-i*10,1,`<path d="M0 0q-27-10-30-31Q-9-23 0 0" fill="${['#0e4f42','#16654d','#246c53'][i%3]}"/>`,i%2?74:-10))}`,angle);
}
function garden({sky,ground,uid}){
 return `<rect width="320" height="222" fill="${sky}"/>
 <defs><clipPath id="${uid}-door"><circle cx="202" cy="130" r="67"/></clipPath></defs>
 <path d="M0 101L320 57V205H0Z" fill="#6cb795"/>
 <path d="M-8 97L145 82M241 78L327 60" stroke="#152f3e" stroke-width="15"/>
 <path d="M-8 92L145 77M241 73L327 55" stroke="#588e81" stroke-width="3"/>
 <circle cx="202" cy="130" r="76" fill="#b8e4bb"/>
 <circle cx="202" cy="130" r="72" fill="#153c42"/>
 <g clip-path="url(#${uid}-door)">
  <rect x="110" y="47" width="160" height="145" fill="${ground}"/>
  ${sun(214,86,23,'#fff6b5')}
  ${hill(122,'#83bea3','Q118 66 162 109T247 95T334 122')}
  ${hill(143,'#3e9581','Q149 80 186 124T336 111')}
  ${house(213,136,.41)}
  ${tree(246,139,.7,1)}${tree(173,144,.44,0)}
  <path fill="#81c98d" d="M106 138q106-18 168-1v42H106Z"/>
  ${foliage(143,143,.77,'#208266','#75c960')}${foliage(238,162,.64,'#348950','#85ca52')}
  <path fill="#ffe5aa" d="M166 183Q227 168 196 152Q176 143 210 136C151 143 229 156 137 179Z"/>
  ${bird(174,90,.46)}
 </g>
 <path d="M0 178L146 162L240 164L320 147V228H0Z" fill="#489460"/>
 <path d="M166 161h45l-66 63H43Z" fill="#afd375"/>
 ${repeat(5,i=>at(189-i*i*5-2*i,158+i*10.8+i*i*.72,.44+i*.18,`<path fill="#527871" d="M-42-4L25-8L45 1L31 9H-35Z"/><path fill="#fce7b5" d="M-42-4L25-9L45-3L30 4H-33Z"/>`))}
 ${tree(81,171,.89,0)}${foliage(61,184,1.1,'#146952','#7cc44e')}
 ${foliage(303,184,1.15,'#08634f','#7bbd56')}
 ${bamboo(294,192,1.32,-8)}${bamboo(23,206,.9,6)}
 <g transform="translate(240,187)"><path d="M-12 4L-6-27H6L13 4" fill="#274241"/><path d="M-9-17V-35H10V-17Z" fill="#ffd977"/><path d="M-12-17H13M0-17V-36" stroke="#21323d" stroke-width="4"/><path d="M-25-33Q-9-36 0-50Q9-36 25-33Z" fill="#23363e"/><path d="M-23-36Q-9-42 0-50" stroke="#b1c39b" fill="none" stroke-width="3"/></g>
 ${foliage(279,226,1.1,'#0c4c44','#248053')}${foliage(14,230,1.35,'#0d433d','#25815a')}
 ${repeat(11,i=>at((i*47+52)%292,149+i*7,.68,`<ellipse fill="#fff286" rx="3" ry="6"/>`,i*77))}
 ${stars([[130,124,.64],[212,192,.75],[112,168,.55]])}`;
}

function market({sky,ground}){
 const shop=(x,y,s)=>at(x,y,s,`
  <path fill="#571c32" d="M-13 15V-88L101-45V5Z"/>
  <path fill="#f27832" d="M-2 2V-36L92-16V1Z"/>
  <path d="M-6-32L92-15M-6-66L90-36" stroke="#ffc649" stroke-width="10"/>
  <path fill="#37213a" d="M-20-84L92-46L119-43L95-60L-3-110Z"/>
  <path fill="#101731" d="M-6-69Q103-7 130-47L100-45L-10-92Z"/>
  <path fill="#ad3d34" d="M-3-76L103-36V-25L-3-53Z"/>
  ${repeat(6,i=>`<path d="M${i*16} ${-70+i*6}V3" stroke="#632638" stroke-width="6"/>`)}
  <path d="M-7-55L95-21L112-26M-6-1L101-4" stroke="#1f132c" fill="none" stroke-width="8"/>
  <path d="M-10-55L95-23L112-27" stroke="#ffc768" fill="none" stroke-width="3"/>
  <path d="M-7-90Q92-30 130-49" stroke="#e6784a" fill="none" stroke-width="3"/>
  ${lantern(76,-25,.6)}${lantern(53,-29,.68)}${lantern(25,-37,.91)}`);
 return `<rect width="320" height="222" fill="${sky}"/>
 ${sun(186,111,45,'#ffdf84')}
 ${hill(148,'#8c3c53','Q28 85 71 106T135 137T227 133T342 99')}
 <path d="M0 156H320V228H0Z" fill="${ground}"/>
 ${tower(176,154,.388)}
 ${shop(70,169,.74)}<g transform="translate(342) scale(-1 1)">${shop(74,166,.72)}${shop(10,200,1.18)}</g>
 ${shop(-14,191,1.21)}
 <path d="M76 226L155 158L117 221M178 164L232 224H258Z" fill="#ff9a4a" opacity=".8"/>
 ${line('M130 179l41-1m-81 17 65-2m-31 19 57-4m-1-24h39m-26 14h66m-152 18-90-6m226 2 68 4','#ffbb60',3,.85)}
 ${line('M149 67Q251 85 328-6','#502339',3)}
 ${[0,1,2,3,4,5].map(i=>at(152+i*30,70-i*i*2.55,.51+i*.105,`<ellipse rx="11" ry="14" fill="#ec4333"/><ellipse rx="7" ry="13" fill="#ffac45"/><ellipse rx="4" ry="12" fill="#ffed92"/><path d="M-5-13h10M-5 13h10" stroke="#481735" stroke-width="3"/>`)).join('')}
 <g class="lantern">${lantern(285,70,1.84)}</g>${lantern(244,89,1.12)}
 <g fill="#291733">${[38,67,208,222,271,291,121,134].map((x,i)=>at(x,[233,232,187,184,228,233,181,180][i],[1.22,1,.59,.43,.95,1.24,.53,.39][i],`<circle cy="-37" r="7"/><path d="M-11 1L-10-23Q-10-33 0-33T10-23L12 0Z"/>`)).join('')}</g>
 ${stars([[101,76,.7],[211,95,.45],[240,59,.58],[94,158,.62]])}`;
}
function sweets({sky,ground,uid}){
 const berry=g.Collection.fruit().replaceAll('url(#berry)','url(#'+uid+'-berry)');
 return `<rect width="320" height="222" fill="${sky}"/>
 <defs><linearGradient id="${uid}-berry" x2="0.38" y2="1"><stop stop-color="#ff5460"/><stop offset="1" stop-color="#ba103e"/></linearGradient></defs>
 ${sun(194,136,82,'#ffd8af')}
 <g opacity=".85">
  ${repeat(9,i=>`<path fill="${i%2?'#ffafa5':'#db4062'}" d="M${i*26+43} 0H${i*26+69}L${i*38+27} 59q-18 26-38 0Z"/>`)}
  <path d="M9 15Q10 95-5 152H25Q71 137 75 29Z" fill="#ae2845"/>
  <path d="M323 12V195L296 169L276 180Q258 141 275 39Z" fill="#bf355c"/>
  ${line('M297 68Q284 109 302 164M35 69Q26 124 7 133','#fb6a70',7)}
 </g>
 <path fill="${ground}" d="M0 170Q150 145 320 157V230H0Z"/>
 ${repeat(9,i=>line(`M${86+i*23} 160L${i*53-85} 230`,'#ffe8ac',16,.31))}
 ${line('M0 177Q140 158 328 168M0 197Q149 178 329 188M0 220Q140 201 329 211','#fff6bd',10,.25)}
 <ellipse cx="174" cy="194" rx="101" ry="15" fill="#812a47" opacity=".6"/>
 <g transform="translate(41 68) scale(2.56) rotate(-4 50 30)">${g.MonkeeRun.renderHatInnerSVG('cake',uid+'-cake')}</g>
 ${at(71,184,1.01,berry,-23)}
 ${at(261,174,1.26,berry,31)}${at(47,198,.8,berry,55)}
 ${stars([[83,104,1],[110,92,.56],[264,123,.75],[235,99,1],[289,198,.62]])}`;
}

function stroll({sky,ground},far){
 return `<rect width="320" height="168" fill="${sky}"/>
 ${sun(246,70,42,far?'#fff1a9':'#fffacf')}
 ${hill(130,far?'#9c597a':'#739b91','Q55 92 107 111T222 100T331 98')}
 ${far?tower(283,127,.298)+house(313,133,.5)+tree(259,134,.5,2):tree(282,121,.72,0)+tree(313,127,.61,1)+tree(101,124,.50,1)}
 <path d="M0 132Q130 107 210 121T320 113V168H0Z" fill="${ground}"/>
 <path d="M0 159Q88 146 129 150T319 126" fill="none" stroke="${far?'#ffd098':'#dded95'}" stroke-width="10"/>
 ${foliage(4,172,.93,far?'#7d3b4a':'#184743',far?'#f57c3e':'#57a951')}
 ${foliage(299,180,1,far?'#492b45':'#0b413e',far?'#df7732':'#539948')}
 ${far?line('M92 89h21m-56 12h34m-1 14h22','#fff6ae',4):bird(82,94,.71)+bird(62,85,.45)}
 <ellipse cx="192" cy="140" rx="49" ry="7" fill="#252341" opacity=".26"/>
 `;
}
const palette={
 water:['#183e83','#51b3d0','#fed8a5','#6cdae1','#1260a5'],
 quiet:['#0c423b','#27896b','#9cc966','#fff8c2','#9fdb89'],
 busy:['#281748','#984165','#fd934b','#ffb057','#83223e'],
 dessert:['#7f2047','#ef6a74','#ffe2b4','#ffc097','#dd3d63'],
 near:['#194661','#58aec0','#ffeab8','#acce68','#409362'],
 far:['#4a3269','#c56a6e','#ffdd83','#df9451','#ad503a']
};
function landscape(key){
 const uid='souvenir'+(++serial),[top,mid,end,light,base]=palette[key];
 const paint={uid,sky:`url(#${uid}-sky)`,ground:`url(#${uid}-ground)`};
 const view={water:canal,quiet:garden,busy:market,dessert:sweets};
 const pace=key==='near'||key==='far';
 const scene=pace?stroll(paint,key==='far'):view[key](paint);
 return `<svg aria-hidden="true" viewBox="0 0 320 ${pace?168:222}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="${uid}-sky" x1="0" y1="0" x2=".16" y2=".72">
   <stop stop-color="${top}"/><stop offset=".63" stop-color="${mid}"/><stop offset="1" stop-color="${end}"/>
  </linearGradient>
  <linearGradient id="${uid}-ground" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="${light}"/><stop offset="1" stop-color="${base}"/>
  </linearGradient>
 </defs>${scene}</svg>`;
}
g.MonkeePostcards={landscape};
})(window);
