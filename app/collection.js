(function(g){
'use strict';
const {at,repeat,graphic,flash,tower,tree,house,boat,bridge}=g.Atlas;
const tones={
 cake:['#fb667c','#c22c51','#4c1527','#ffdec2'],duck:['#ffb04d','#bc4222','#571d0d','#ffeab0'],
 lantern:['#fd9a40','#4a4f95','#141e48','#fff0c0'],umbrella:['#ff8c7e','#437d94','#142941','#ffcdb5'],
 leaf:['#adeda2','#007a70','#072a28','#e4ffc2'],flower:['#ffe9c4','#598359','#1e342d','#fdf4d9'],
 teacup:['#8ae5ca','#227374','#0b2d38','#fff5bd'],osmanthus:['#ffce4a','#ab5c2d','#512b19','#ffeda6'],
 coffee:['#e8a873','#8c4c27','#351b10','#fff2dc']
};
function fruit(){
 return `<path fill="url(#berry)" stroke="#77152b" stroke-width=".8" d="M-13 -6C-10 -18 10 -15 13 -5C16 3 7 17 1 18C-4 20-17 5-13-6"/>
 <path d="M-9 1Q-11-7-4-8" stroke="#ff98a7" stroke-width="2.1" stroke-linecap="round" fill="none"/>
 ${repeat(4,i=>repeat(4-i,j=>`<ellipse rx=".83" ry="1.16" cx="${(j-(3-i)/2)*5.9}" cy="${-4+i*5}" fill="#ffdf8c"/>`))}
 <path d="M-1 -11Q-11-18-16-13L-9-10L-15-6Q-4-7-2-11L-1-5L4-11L13-8L9-13L14-16Q6-17 2-13L3-21L0-20Z" fill="#08583c"/>
 <path d="M-12-13Q-7-14 0-11L-9-10M3-13Q7-16 11-15L8-13" fill="#8bd550"/>`
}
const cream=`<path d="M-12 3Q-15-1-9-5Q-13-10-5-12Q-10-16 3-21Q2-17 8-15Q11-13 9-10Q15-6 10-4Q18 3 7 5Q-8 9-12 3" fill="#fff3ce" stroke="#b76757" stroke-width=".8"/><path d="M-11 2Q9 2 10-5Q10-1 7 1Q9 4-5 5M-9-5Q6-6 9-10Q9-4-5-3M-6-11L6-15L2-12" fill="#edb28c"/>`;
const bean=`<g><ellipse rx="10" ry="6.5" fill="#5b2c15" stroke="#24120a" stroke-width="1.6"/><ellipse cx="-2.5" cy="-1.8" rx="4.2" ry="1.8" fill="#a8643a" opacity=".6"/><path d="M-7 1Q0-3 7-1" fill="none" stroke="#e4b17f" stroke-width="1.5" stroke-linecap="round"/></g>`;
const latteHeart=`<path d="M0 11C-7 7-15 3-14-3C-13-8-5-9 0-3C5-9 13-8 14-3C15 3 7 7 0 11Z" fill="#fff6e6" stroke="#7c4220" stroke-width="1.2"/>`;
function diorama(id){
 const [hot,mid,shade,light]=tones[id]||tones.cake;
 const isCake=id==='cake',isCoffee=id==='coffee',moon=['umbrella','lantern'].includes(id),flowers=['leaf','flower','teacup'].includes(id);
 const sky=`<defs>
 <radialGradient id="air" cx=".5" cy=".58" r=".59"><stop stop-color="${hot}"/><stop offset=".54" stop-color="${mid}"/><stop offset=".84" stop-color="${shade}"/><stop offset="1" stop-color="#101015"/></radialGradient>
 <radialGradient id="berry" cx=".25" cy=".24" r=".77"><stop stop-color="#ff7284"/><stop offset=".45" stop-color="#fa2d4a"/><stop offset="1" stop-color="#ad002b"/></radialGradient>
 <linearGradient id="gilt">${['#9a6550','#ffefb4','#c8884b','#ffdf83','#fff9dc','#b47730','#fed889'].map((c,i)=>`<stop offset="${i/6}" stop-color="${c}"/>`).join('')}</linearGradient>
 <linearGradient id="ribbon"><stop stop-color="${shade}"/><stop offset=".29" stop-color="${mid}"/><stop offset=".68" stop-color="${hot}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
 <linearGradient id="porcelain" x2="0%" y2="100%"><stop stop-color="${light}"/><stop offset=".6" stop-color="#fff6e1"/><stop offset="1" stop-color="${hot}"/></linearGradient>
 </defs>
 <path fill="url(#air)" d="M0 0H400V400H0Z"/>
 <g fill="none" stroke="${light}" stroke-width=".7" opacity=".27">${[151,155,171].map(r=>`<circle cx="200" cy="209" r="${r}"/>`).join('')}</g>
 <g fill="${light}">${repeat(58,i=>`<circle cx="${(i*131+11)%378+11}" cy="${(i*i*29+i*3)%247+21}" opacity="${(2+i%7)/11}" r="${i%4*.32+.46}"/>`)}</g>
 <circle fill="${light}" opacity=".93" cx="200" cy="209" r="134"/>
 <path fill="${hot}" opacity=".58" d="M0 241Q51 210 86 235T200 231T311 232T400 234V349H0Z"/>
 <path fill="${mid}" d="M0 249Q22 208 54 249L86 262L86 312H313V237Q358 187 400 246V400H0Z"/>
 <g opacity=".85">${house(45,275,.51)}${tower(351,272,.62)}${tree(19,280,.63,1)}${tree(382,285,.85)}</g>
 <path fill="${shade}" d="M0 274Q182 253 400 280V400H0Z"/>
 <g stroke="${light}" opacity=".43" stroke-linecap="round">${repeat(32,i=>`<path d="M${(i*79)%400} ${(i*11)%70+281}h${i%6*3+3}"/>`)}</g>
 <g class="glint">${at(64,118,.45,flash,8)}${at(326,96,.3,flash)}${at(302,62,.16,flash)}${at(32,173,.16,flash)}</g>`;
 const platform=`<ellipse cx="200" cy="359" rx="154" ry="29" fill="#08060b" opacity=".44"/>
 <path d="M45 296v29c0 61 310 61 310 0v-29" fill="url(#ribbon)"/>
 <path d="M45 314v7c0 61 310 61 310 0v-7c0 61-310 61-310 0" fill="url(#gilt)"/>
 <path d="M45 328v2c0 61 310 61 310 0v-2c0 61-310 61-310 0" fill="url(#gilt)"/>
 <ellipse cx="200" cy="299" rx="159" ry="47" fill="url(#gilt)"/>
 <ellipse cx="200" cy="295" rx="158" ry="45" fill="url(#porcelain)"/>
 <ellipse cx="200" cy="295" rx="144" ry="37" fill="none" stroke="url(#gilt)" stroke-width="2"/>
 <ellipse cx="200" cy="295" rx="78" ry="15" fill="${shade}" opacity=".18"/><ellipse cx="200" cy="294" rx="50" ry="8" fill="${shade}" opacity=".14"/>`;
 const petals=`${repeat(6,i=>`<ellipse cy="-9" rx="5" ry="10" transform="rotate(${i*60})" fill="${light}" stroke="${hot}" stroke-width=".65"/>`)}<circle r="5" fill="#ffc538"/>`;
 const lamp=`<path d="M0 -29V-5M0 12V25M-2 12V23M2 12V23" fill="none" stroke="#ffc63c" stroke-width="2"/>
 <ellipse rx="17" ry="14" fill="#f55525"/> <ellipse rx="12" ry="14" fill="#ff9233"/><ellipse rx="6" ry="14" fill="#ffcf63"/><path d="M-7-13H7M-7 13H7" stroke="#572833" stroke-width="3"/>`;
 const garnish=isCake?
  at(82,285,.84,cream,-16)+at(312,282,.89,fruit(),34)+at(332,301,.63,cream,7)+at(76,307,1.25,fruit(),-39)+at(117,320,.9,cream,8)+at(291,323,1.08,fruit(),24)+at(261,333,.96,cream,13):
  isCoffee?
  at(86,294,.92,bean,-24)+at(314,290,.96,bean,28)+at(122,318,.78,latteHeart,-14)+at(286,320,.82,latteHeart,16)+at(332,312,.72,bean,-12)+at(72,316,.76,bean,19):
  moon?at(81,302,.85,lamp,-16)+at(317,304,.84,lamp,12)+boat(201,335,.52,0):
  repeat(7,i=>{const x=[82,110,141,302,332,271,241][i];return at(x,323-(x-200)**2*.0016,.48+.22*(i%3),`<ellipse cx="0" cy="7" rx="22" ry="8" fill="${flowers?'#007044':'#c86519'}"/>`+petals,25*i)});
 const skyGems=moon?at(56,164,.72,lamp,9)+at(336,153,.82,lamp,-8):isCake?at(62,157,.72,fruit(),22)+at(322,147,.61,fruit(),-32):isCoffee?at(64,158,.78,latteHeart,-16)+at(326,150,.72,bean,24):at(53,151,.8,petals)+at(332,146,.7,petals,12);
 return graphic(400,400,sky+platform+`<g class="floating">${skyGems}</g>`+garnish,'diorama');
}
g.Collection={tones,diorama,fruit,cream};
})(window);
