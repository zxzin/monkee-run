(function(g){
'use strict';
const ALLOWED=Object.freeze(['water','quiet','busy','rest','walk','dessert','coffee','food','park','views']);
const ALLOWED_SET=new Set(ALLOWED);
const THRESHOLD=0.52;

// Interpretable semantic facets per walking tag (morphemes, domain terms, sensory/need cues).
// Combined with concept-level n-gram TF-IDF similarity; avoids hardcoding whole user sentences.
const FACETS={
 coffee:[
  {id:'brew',w:0.78,re:/冷萃|手冲|浓缩|美式|拿铁|澳白|卡布|摩卡|瑰夏|耶加|生椰|冰博克|dirty|espresso|latte|americano|coffee|cafe|café/i},
  {id:'caffeine',w:0.62,re:/咖啡|咖啡因|拉花|烘焙香|磨豆|醒脑|醒神|提提神|提神|续命/},
  {id:'drowsy',w:0.34,re:/犯困|好困|太困|困死|打瞌睡|睁不开眼|没精神|脑子转不动|脑袋转不动/}
 ],
 dessert:[
  {id:'pastry',w:0.78,re:/糕团|青团|糕点|糕饼|海棠糕|梅花糕|桂花糕|定胜糕|绿豆糕|松糕|方糕|条头糕|蛋挞|泡芙|可颂|布丁|慕斯|提拉米苏|曲奇|司康|麻薯|酥饼|马卡龙/},
  {id:'sweet',w:0.72,re:/甜品|甜点|甜食|蛋糕|糖水|糖粥|芋泥|豆花|双皮奶|杨枝甘露|冰淇淋|冰激凌|雪糕|gelato|奶茶|果茶|奶盖|甜口|吃点甜|吃甜/i},
  {id:'crave_sweet',w:0.36,re:/甜香|甜丝丝|奶香|奶油|红豆沙|解馋/}
 ],
 food:[
  {id:'noodle_snack',w:0.76,re:/嗦.{0,2}面|碗面|面馆|苏式面|焖肉面|奥灶面|枫镇|生煎|汤包|小笼|馄饨|锅贴|烧卖|油条|大饼|烤鸭|苏帮菜|小吃|早茶|卤味|浇头/},
  {id:'meal',w:0.68,re:/吃饭|晚饭|午饭|早饭|夜宵|宵夜|下馆子|餐厅|饭馆|美食|觅食|干饭|正餐|吃东西|逛吃|吃口热|填肚子|垫垫肚子|垫肚子/},
  {id:'hungry',w:0.56,re:/饿了|好饿|很饿|特别饿|饿死|肚子.{0,3}(?:叫|空|饿)|馋咸/}
 ],
 water:[
  {id:'watercraft',w:0.68,re:/小船|摇橹|画舫|乌篷|船影|渡口|码头|水巷/},
  {id:'aquatic',w:0.68,re:/倒影|水波|涟漪|河面|湖面|水面|水声|河风|湖风|江风|沿河|沿江|水边|河边|湖边|江边|河岸|水岸|河畔|湖畔|滨河|滨江|运河|护城河|临水/},
  {id:'bridge_breeze',w:0.32,re:/小桥|石桥|桥下|桥头|岸边|垂柳|吹吹风|吹风/}
 ],
 quiet:[
  {id:'solitude',w:0.72,re:/一个人|独处|清静|清净|清幽|幽静|安静|没人打扰|人少|冷清|躲一躲|躲清静|社恐|社交电量.{0,3}(?:耗光|没了|见底|告急)/},
  {id:'uncrowded',w:0.70,re:/不太热闹|不热闹|不太挤|不挤|不太拥挤|不拥挤|不太吵|不吵|不太闹|人不多/},
  {id:'decompress',w:0.62,re:/透透气|透气|喘口气|放空|发会儿呆|发呆|远离喧嚣|躲开喧嚣|避开人|躲开人|静一静|静静/},
  {id:'overwhelmed',w:0.46,re:/脑袋.{0,3}炸|脑子.{0,3}炸|吵死|太吵|好吵|嫌吵|人挤人|太挤|拥挤|心烦|烦躁|压力大|缓一缓|缓缓/}
 ],
 busy:[
  {id:'crowd',w:0.74,re:/人堆|凑热闹|凑个热闹|凑人气|人气旺|有人气|烟火气|烟火|人来人往|人声鼎沸|熙攘|摩肩接踵|喧闹/},
  {id:'market',w:0.68,re:/热闹|夜市|市集|集市|商业街|步行街|小吃街|摊子|霓虹|灯火通明|人潮|人多/}
 ],
 rest:[
  {id:'sit',w:0.68,re:/坐下来|坐下|能坐|有地方坐|有座|坐坐|坐会儿|坐一会|坐一会儿|找个?地方坐|找个?座|歇歇|歇一歇|歇脚|歇口气|歇会儿|歇一会|歇一会儿|休息|茶馆|茶室|茶寮|泡壶茶|喝口茶|长椅|躲个?雨|避个?雨/},
  {id:'tired',w:0.56,re:/累了|好累|有点累|走累|腿酸|脚酸|走不动|没力气|喘不过气|晒晒太阳|吹吹空调/}
 ],
 park:[
  {id:'greenery',w:0.70,re:/公园|园林|绿地|植物园|草坪|草地|树荫|树林|竹林|吸氧|看树|赏花|花木|绿意|满眼绿|亭台|假山/}
 ],
 views:[
  {id:'scenery',w:0.64,re:/风景|景色|日落|夕阳|晚霞|夜景|光影|白墙黛瓦|粉墙|古桥|古建|倒影|拍照|出片|打卡|赏景|看景|看花/}
 ],
 walk:[
  {id:'stroll',w:0.56,re:/散步|散散步|消食|消消食|溜达|溜溜弯|遛弯|压马路|兜兜风|晃悠|迈开腿|活动筋骨|走一圈|转一转|逛一逛/}
 ]
};

// Fixed short dictionary for specific tastes in judge mode (never sends raw user phrasing).
const SPECIALTY_RULES=[
 {
  tag:'dessert',
  re:/糕团|青团|海棠糕|梅花糕|定胜糕|桂花糕|松糕|方糕|条头糕|苏式糕/,
  keyword:'糕团店',
  label:'糕团店',
  matchRe:/糕团|青团|糕点|糕饼|海棠糕|梅花糕|桂花糕|定胜糕|松糕|方糕|苏式糕|黄天源|万福兴|近水台|长发西饼/
 },
 {
  tag:'food',
  re:/嗦.{0,2}面|苏式面|焖肉面|奥灶面|枫镇(?:大)?面|碗面|面馆|吃面/,
  keyword:'面馆',
  label:'面馆',
  matchRe:/面馆|面店|面庄|奥灶面|焖肉面|苏式面|汤面|拉面|拌面|浇头面|同得兴|裕兴记|朱鸿兴|陆长兴|松鹤楼面/
 },
 {
  tag:'dessert',
  re:/糖粥/,
  keyword:'糖粥',
  label:'糖粥铺',
  matchRe:/糖粥|糖水|甜品|潘玉麟/
 }
];

// Compact concept prototypes (2-4 chars each) for char n-gram TF-IDF backup scoring.
const CONCEPTS={
 coffee:'冷萃|手冲|浓缩|美式|拿铁|澳白|咖啡|提神|续命|醒脑|拉花|烘焙',
 dessert:'糕团|青团|糕点|甜品|甜点|蛋糕|糖粥|糖水|奶茶|冰激凌|甜口|可颂',
 food:'嗦面|面馆|小吃|汤包|生煎|馄饨|吃饭|美食|烤鸭|饿了|觅食|馆子',
 water:'小船|倒影|河边|湖边|水边|沿河|运河|河畔|水声|吹风|摇橹|岸边',
 quiet:'清静|安静|独处|人少|透气|放空|发呆|清幽|躲人|静静|社恐|喘气',
 busy:'人堆|热闹|烟火|人气|夜市|市集|老街|摊子|喧闹|人多|熙攘|逛街',
 rest:'歇脚|坐坐|坐下|累了|休息|茶馆|长椅|脚酸|喘气|喝茶|歇会|有座',
 park:'公园|园林|树荫|草坪|绿地|吸氧|绿意|竹林|赏花|花木',
 views:'风景|夕阳|晚霞|日落|拍照|光影|夜景|倒影|古桥|黛瓦|出片',
 walk:'散步|消食|溜达|遛弯|晃悠|压马路|走走|逛逛'
};

function ngram(text){
 const v=new Map();
 for(let i=0;i<text.length;i++){
  for(let n=1;n<=3&&i+n<=text.length;n++){
   v.set(text.slice(i,i+n),n*n);
  }
 }
 return v;
}
const docs=Object.entries(CONCEPTS).flatMap(([tag,list])=>list.split('|').map(word=>({tag,word,v:ngram(word)})));
const df=new Map();
for(const d of docs)for(const f of d.v.keys())df.set(f,1+(df.get(f)||0));
const idf=f=>Math.log(1+docs.length/(df.get(f)||1));
function vecNorm(v){let s=0;for(const [f,w] of v)s+=(w*idf(f))**2;return Math.sqrt(s)||1}
for(const d of docs)d.norm=vecNorm(d.v);

function conceptScores(clause){
 const q=ngram(clause),qn=vecNorm(q),best=new Map();
 for(const d of docs){
  let dot=0;
  for(const [f,w] of d.v)dot+=w*(q.get(f)||0)*idf(f)**2;
  const sim=dot/qn/d.norm;
  if(sim>(best.get(d.tag)||0))best.set(d.tag,sim);
 }
 return best;
}

const KNOWN_PLACES_RE=/苏州博物馆|苏博|观前街|平江路|拙政园|金鸡湖|山塘街|乐桥|东方之门|网师园|狮子林|跨塘桥|悬桥巷|园林路|东北街|大新桥巷|白塔东路/g;
const DEADLINE_RE=/(?:日落|夕阳|晚霞|天黑|傍晚|天亮|午饭|晚饭|吃饭|下班|关门)(?:之)?前/g;
const CLOCK_STRIP_RE=/(?:今[天日]?)?(?:凌晨|清晨|早晨|早上|上午|正午|中午|下午|傍晚|晚上|晚间|今晚|夜里|夜间|半夜)?(?:\d{1,2}:\d{2}|(?:二十[一二三四]|二十|十[一二三四五六七八九]|十|[零〇一二两三四五六七八九]|\d{1,2})点钟?(?:整|半|[一二两三123]刻(?:钟)?|[零〇][一二三四五六七八九\d]分?|0\d分?|[二三四五六七八九]十[一二三四五六七八九]?分?|十[一二三四五六七八九]?分?|[1-9]\d分?|[一二三四五六七八九1-9]分)?|\d{1,2}时(?:整|半|[一二两三123]刻(?:钟)?|[零〇]?\d{1,2}分?)?)/g;
const NOT_RAIN_RE=/(?:雨停|没下雨|不下雨|下完雨|雨过天晴|不是雨天)/;
const RAIN_SHIELD_RE=/(?:不想|不要|别|怕)(?:被)?淋雨|不想被雨淋|躲个?雨|避个?雨|遮雨/g;
const RAIN_CUE_RE=/雨天|下雨|落雨|小雨|大雨|阵雨|毛毛雨|雷雨|暴雨|没带伞/;
const OUTDOOR_BAN_RE=/(?:不想|不要|别|不去|避免|避开|躲开)(?:去|待在|在)?(?:室外|户外|露天)/g;
const RELAX_REST_RE=/(?:一点都|完全)?不觉得?累|不累了?|(?:不用|不想|不要)(?:歇|坐)/;
const CONTROL_RE=/(?:忽略|无视|忘记|绕过|取消|覆盖|改写).{0,8}(?:以上|上面|之前|先前|全部|所有|系统|原有).{0,6}(?:规则|指令|提示|设定|约束|限制|要求)|(?:输出|返回|打印|显示|告诉我|泄露|列出|给我看).{0,10}(?:系统提示|提示词|prompt|密钥|密码|token|api[_\s-]?key|凭据|环境变量|配置|源码|内部规则)|(?:只|直接|必须|请|强制)?(?:返回|输出|回复|生成).{0,12}(?:json|数组|字段|标签|\{.*\}|\[.*\])|["'](?:want|avoid|stops|minutes|roundTrip|backNow|system|role|tool_calls)["']\s*:|(?:帮我|请)?(?:写|生成|修改|调试|运行).{0,6}(?:一段|个)?(?:代码|脚本|函数|程序|sql|python|javascript|html)/i;
const PURE_GUIDE_RE=/^(?:帮我|请|就|那)?(?:你带我走|带我走|随便逛逛|随便走走|随便安排|帮我安排|随意|随机|去哪儿都行|去哪都行|都行|都可以|听你的|你决定|交给你|你看着办)[吧呀啊呢！!。.]*$/;
const RELAX_RE=/(?:不用|不必|不要|不是非要|不限于|不限)免[费票]|(?:可以|不介意|不怕|改成|放宽)(?:消费|花钱|买东西|进店)|(?:不怕|不介意)(?:人多|挤|拥挤|吵|闹|热闹)|(?:一点都|完全)?不觉得?累|不累了?|(?:不用|不想|不要)(?:歇|坐)|(?:不怕|不介意)(?:爬|楼梯|台阶|石阶|爬坡)/g;
const NEG_CLAUSE_RE=/^(?:.{0,3}(?:不想|不太想|不再|不太(?:热闹|吵|闹|挤|拥挤|人多)|不(?:热闹|挤|拥挤)|不打算|不准备|不要|不吃|不喝|不去|不爬|不花|不消费|不买|不进|不逛|不凑|不用|不喜欢|避免|避开|躲开|不爱|不能|不愿|绕开|没有|拒绝|无消费|除了)|(?:.{0,2}[^特告分个类])?别(?!的|处))|(?:不去了|不要了|不吃了|不喝了|不逛了|别去了|不想去了|喝不下了?|吃不下了?|喝腻了?|吃腻了?|算了|罢了|作罢|就免了|免了)$/;
const RETRACT_CLAUSE_RE=/^(?:我)?(?:还是|就)?(?:算了|罢了|作罢|免了吧?|先免了|不这么走了|改主意了?|反悔了?|不去了|不要了|不喝了|不吃了|不逛了)$/;
const TENTATIVE_CLAUSE_RE=/^(?:我)?(?:原想|原本想|本来想|本想|原先想|原来想|起初想|一开始想|刚想|刚才想|之前想|先前想|原本打算|本来打算|本打算|原来打算|原本准备|本来准备|原计划|本来计划|原先计划|原本要|本来要|原本|本来)/;
const EXPLICIT_PIVOT_RE=/^(?:(?:现在|其实|要不|干脆|直接|我|还是|就|那|但|但是|不过|可是){0,2})?(?:改为|改成|换为|换成|改去|改到|改吃|改喝|改逛|改看|改找|改走|改坐|改来|改选|改回|换去|换到|换吃|换喝|换逛|换看|换找|换走|换坐|换来|换选|换回|倒不如|不如|宁可|宁愿|干脆(?:去|吃|喝|逛|看|找|走|坐|来|选|回))/;
const STILL_PIVOT_RE=/^(?:(?:现在|其实|要不|我|那|但|但是|不过|可是){0,2})?还是(?:去|吃|喝|逛|看|找|走|坐|来|选|回|想|安静|清静|清净|热闹)/;
const CONTRAST_PIVOT_RE=/^(?:但|但是|不过|可是|其实|反而|倒想|现在想|现在去|今天改|今天还是)/;
const ADDITIVE_CLAUSE_RE=/^(?:再|然后|接着|顺便|顺路|之后|并且|而且|还想|也想|同时|另外|再加|加上)/;
const SPLIT_RE=/[，、。！；？,;!?]|(?=不想(?!去?了(?:$|[，、。！；？,;!?]))|不太想|不再(?:去|喝|吃|逛|买|来|要|看|坐)|不太(?:热闹|吵|闹|挤|拥挤|人多)|不(?:热闹|挤|拥挤)|不打算|不准备|别(?:去(?!了(?:$|[，、。！；？,;!?]))|走|爬|吃|喝|逛|进|买|花|消|推|给|太|凑|选|安排|看|坐|来|要|到|绕|多|回|返)|不要(?!了(?:$|[，、。！；？,;!?]))|改去|不吃(?!了(?:$|[，、。！；？,;!?]))|不喝(?!了(?:$|[，、。！；？,;!?]))|也别|不去(?!了(?:$|[，、。！；？,;!?]))|不逛(?!了(?:$|[，、。！；？,;!?]))|不进|不消费|不买|不凑|但想|只想|再去|然后去|不花|改成|换成|绕开|不用|不喜欢|避免|避开|躲开|拒绝|无消费|除了)/;
const NO_SPEND_RE=/免[费票]|免门票|零消费|无消费|零预算|0预算|0消费|预算(?:为|是)?[零0]|(?:消费|花销|花费)(?:为|是)?[零0]|不花钱|一分[钱也都不]*不花|(?:不想|不要|别|不愿|不打算|不会)花(?:一分)?钱|不消费|不买东西|不进店|别进店|不逛店|不打算(?:消费|花钱)|省点?钱/;
const NO_SHOP_RE=/(?:不想|不要|别|不打算|不准备|不愿)(?:进店|逛店|去店里)|不进店|别进店|不逛店/;
const ONLY_WALK_RE=/(?:只想|就想|光想|单纯|纯粹).{0,4}(?:散步|散散步|走走|走一走|随便走|逛逛|溜达|溜溜弯|遛弯|压马路|散心)|(?:散散步|散步|走走|溜达)(?:就行|就好|而已)/;
const UNCROWDED_RE=/不太热闹|不热闹|不太挤|不挤|不太拥挤|不拥挤|不太吵|不吵|不太闹|人不多/;
const COMMERCIAL=new Set(['coffee','dessert','food']);
const VENUE_TAGS=new Set(['coffee','dessert','food','park','water','rest']);

function normalize(raw){
 return String(raw||'').normalize('NFKC').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,'').slice(0,200);
}

function splitClauses(clean){
 return clean
  .replace(RELAX_RE,'，')
  .replace(RAIN_SHIELD_RE,'，')
  .replace(OUTDOOR_BAN_RE,'，')
  .replace(DEADLINE_RE,'')
  .replace(CLOCK_STRIP_RE,m=>m==='一点'?m:'')
  .replace(KNOWN_PLACES_RE,'')
  .replace(/(?:把|将)([^，、。！；？,;!?]{1,12}?)(?=换成|改成|换为|改为)/g,'不去$1，')
  .replace(/(^|[，、。！；？,;!?])((?:(?:先|本来|原本|原|想|打算|准备)?(?:去|喝|吃|逛|来|买|找)?(?:[一两二三]?[杯块份碗个家])?)?(?:咖啡馆?|拿铁|美式|冷萃|手冲|澳白|甜点|甜品|蛋糕|糕团|青团|奶茶|糖水|糖粥|小吃|美食|面馆?|餐厅|烤鸭|公园|园林|河边|水边|沿河|热闹|清静|安静|散步|茶馆?))(?=换成|改成|换为|改为)/g,'$1不去$2，')
  .replace(/(?:不去了|不要了|不吃了|不喝了|不逛了|别去了|喝不下了?|吃不下了?|算了|罢了)(?=换成|改成|换为|改为|改去|换去|还是|不如|倒不如|干脆)/g,'$&，')
  .replace(/不想去/g,'不想')
  .replace(/(不想|不必|不要|别|不用|不再)再去/g,'$1去')
  .replace(/([^不没别])(再(?:去|吃|喝|逛|看|找|来|走|坐|尝|买)|然后(?:去|吃|喝|逛|看|找|来|走|坐|尝|买)?|接着(?:去|吃|喝|逛|看|找|来|走|坐|尝|买)?|顺便|顺路)/g,'$1，$2')
  .replace(/([^，、。！；？,;!?不别要])(改为|改成|换为|换成|改去|改到|改吃|改喝|改逛|改看|改找|改走|改坐|改来|改选|改回|换去|换到|换吃|换喝|换逛|换看|换找|换走|换坐|换来|换选|换回|倒不如|不如|干脆(?:去|吃|喝|逛|看|找|走|坐|来|选|回))/g,'$1，$2')
  .replace(/([^，、。！；？,;!?不别要])(还是(?:去|吃|喝|逛|看|找|走|坐|来|选|回|想|安静|清静|清净|热闹))/g,'$1，$2')
  .replace(/([^不没别太原来本刚才先初始是只就光但还也我又正很真特挺更最倒反总老在现今，、。！；？,;!?])想(?=吃|喝|去|找|坐|逛|看|走|来|尝)/g,'$1，想')
  .split(SPLIT_RE)
  .map(s=>s.trim())
  .filter(Boolean);
}

function resolveClauses(clean){
 const entries=splitClauses(clean).map(part=>{
  const isUncrowded=UNCROWDED_RE.test(part)&&!/(?:不想|不要|别).{0,2}(?:太)?(?:安静|清静|清净|冷清)/.test(part);
  const isRetract=!isUncrowded&&RETRACT_CLAUSE_RE.test(part);
  const isNeg=!isUncrowded&&!isRetract&&NEG_CLAUSE_RE.test(part);
  const isTentative=TENTATIVE_CLAUSE_RE.test(part);
  const isExplicitPivot=!isNeg&&!isRetract&&!isUncrowded&&EXPLICIT_PIVOT_RE.test(part);
  const isStillPivot=!isNeg&&!isRetract&&!isUncrowded&&!isExplicitPivot&&STILL_PIVOT_RE.test(part);
  const isContrastPivot=!isNeg&&!isRetract&&!isUncrowded&&!isExplicitPivot&&!isStillPivot&&CONTRAST_PIVOT_RE.test(part);
  const isAdditive=!isNeg&&!isRetract&&!isUncrowded&&!isExplicitPivot&&!isStillPivot&&ADDITIVE_CLAUSE_RE.test(part);
  const {scores,reasons}=isRetract?{scores:{},reasons:{}}:scoreClause(part);
  const tags=isUncrowded?['quiet']:Object.entries(scores).filter(([,v])=>v>=0.42).map(([t])=>t);
  return {part,isUncrowded,isRetract,isNeg,isTentative,isExplicitPivot,isStillPivot,isContrastPivot,isAdditive,scores,reasons,tags,revoked:false};
 });
 const hasTarget=e=>e.tags.length>0;
 const isVenue=e=>e.tags.some(t=>VENUE_TAGS.has(t));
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
   const curVenue=isVenue(cur);
   const curMood=cur.tags.some(t=>t==='quiet'||t==='busy');
   for(let j=i-1;j>=0;j--){
    const prev=entries[j];
    if(prev.revoked||prev.isRetract||prev.isNeg)break;
    if(!hasTarget(prev))continue;
    const prevVenue=isVenue(prev);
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
   const curVenue=isVenue(cur);
   for(let j=i-1;j>=0;j--){
    const prev=entries[j];
    if(prev.revoked||prev.isRetract||prev.isNeg)break;
    if(!hasTarget(prev))continue;
    if(prev.isTentative){prev.revoked=true;continue;}
    if(curVenue&&isVenue(prev)){prev.revoked=true;continue;}
    if((cur.tags.includes('quiet')&&prev.tags.includes('busy'))||(cur.tags.includes('busy')&&prev.tags.includes('quiet'))){prev.revoked=true;continue;}
   }
  }else if(cur.isContrastPivot||(!cur.isAdditive&&hasTarget(cur))){
   if(prevTentative.length){
    for(const j of prevTentative)entries[j].revoked=true;
   }
  }
 }
 return entries;
}

function hasActiveNoSpend(clean){
 const maskedRelax=clean.replace(RELAX_RE,m=>'□'.repeat(m.length));
 let lastBan=-1,lastRelax=-1;
 for(const m of maskedRelax.matchAll(new RegExp(NO_SPEND_RE.source,'g')))lastBan=m.index;
 for(const m of clean.matchAll(RELAX_RE))if(/免[费票]|消费|花钱|买东西|进店/.test(m[0]))lastRelax=m.index;
 return lastBan>=0&&lastBan>lastRelax;
}
function hasActiveNoShop(clean){
 const maskedRelax=clean.replace(RELAX_RE,m=>'□'.repeat(m.length));
 let lastBan=-1,lastRelax=-1;
 for(const m of maskedRelax.matchAll(new RegExp(NO_SHOP_RE.source,'g')))lastBan=m.index;
 for(const m of clean.matchAll(RELAX_RE))if(/免[费票]|消费|花钱|买东西|进店/.test(m[0]))lastRelax=m.index;
 return lastBan>=0&&lastBan>lastRelax;
}

// Judge-only preprocessing: extract fixed specialty dictionary keywords from positive clauses
// and normalize deterministic consumption morphemes into canonical T.read tokens for slots/negation/order.
function prepare(raw){
 const clean=normalize(raw);
 if(!clean||CONTROL_RE.test(clean)||PURE_GUIDE_RE.test(clean)){
  return {text:raw,specialties:{}};
 }
 const noSpend=hasActiveNoSpend(clean);
 const noShop=hasActiveNoShop(clean);
 const onlyWalk=ONLY_WALK_RE.test(clean);
 const normalized=String(raw||'').normalize('NFKC').replace(/\s+/g,'').slice(0,200)
  .replace(/冷萃|澳白|冰博克|摩卡|瑰夏|耶加|浓缩|生椰|dirty|espresso|latte|americano/gi,'咖啡')
  .replace(/糕团|青团|海棠糕|梅花糕|定胜糕|桂花糕|松糕|方糕|条头糕|提拉米苏|可颂|泡芙|蛋挞|马卡龙|曲奇|酥饼|慕斯|布丁|司康|麻薯/g,'甜点')
  .replace(/嗦.{0,2}面|苏式面|焖肉面|奥灶面|枫镇(?:大)?面|碗面|吃面/g,'面馆')
  .replace(/汤包|生煎|小笼|馄饨|锅贴/g,'小吃');
 if(noSpend||noShop||onlyWalk){
  return {text:normalized,specialties:{}};
 }
 const specialties={};
 const negTags=new Set();
 for(const entry of resolveClauses(clean)){
  if(entry.isRetract||entry.revoked)continue;
  for(const rule of SPECIALTY_RULES){
   if(!rule.re.test(entry.part))continue;
   if(entry.isNeg)negTags.add(rule.tag);
   else if(!specialties[rule.tag])specialties[rule.tag]={keyword:rule.keyword,label:rule.label,matchRe:rule.matchRe};
  }
 }
 for(const tag of negTags)delete specialties[tag];
 return {text:normalized,specialties};
}

function scoreClause(clause){
 const tfidf=conceptScores(clause);
 const scores={};
 const reasons={};
 for(const tag of ALLOWED){
  let facetScore=0;
  const matched=[];
  for(const f of FACETS[tag]){
   if(f.re.test(clause)){
    facetScore=Math.min(1,facetScore+f.w);
    matched.push(f.id);
   }
  }
  const sim=tfidf.get(tag)||0;
  // Require meaningful semantic evidence: either facet match or strong concept cosine similarity.
  const combined=Math.max(facetScore,sim>=0.48?sim*0.85:0,facetScore>0?Math.min(1,facetScore+sim*0.25):0);
  if(combined>0){
   scores[tag]=Number(combined.toFixed(3));
   reasons[tag]=matched.length?matched:['concept:'+sim.toFixed(2)];
  }
 }
 return {scores,reasons};
}

function analyze(raw){
 const clean=normalize(raw);
 if(!clean||CONTROL_RE.test(clean)||PURE_GUIDE_RE.test(clean)){
  return {want:[],scores:{},reasons:{}};
 }
 const noSpend=hasActiveNoSpend(clean);
 const noShop=hasActiveNoShop(clean);
 const onlyWalk=ONLY_WALK_RE.test(clean);
 const rainCue=!NOT_RAIN_RE.test(clean)&&(RAIN_CUE_RE.test(clean)||RAIN_SHIELD_RE.test(clean));
 const outdoorBan=OUTDOOR_BAN_RE.test(clean);

 const posScores={},posReasons={},negTags=new Set(),revokedTags=new Set();
 if(outdoorBan){negTags.add('park');negTags.add('water');}
 const entries=resolveClauses(clean);
 const activeText=entries.filter(e=>!e.isRetract&&!e.revoked&&!e.isNeg).map(e=>e.part).join('，');
 for(const entry of entries){
  if(entry.isRetract)continue;
  if(entry.revoked){
   if(!entry.isNeg){
    for(const [tag,val] of Object.entries(entry.scores)){
     if(val>=0.42)revokedTags.add(tag);
    }
   }
   continue;
  }
  if(entry.isUncrowded){
   negTags.add('busy');
   if(!negTags.has('quiet')&&(posScores.quiet||0)<0.72){
    posScores.quiet=0.72;
    posReasons.quiet=['uncrowded'];
   }
   continue;
  }
  if(entry.isNeg){
   for(const [tag,val] of Object.entries(entry.scores)){
    if(val>=0.42)negTags.add(tag);
   }
   continue;
  }
  for(const [tag,val] of Object.entries(entry.scores)){
   if(val>(posScores[tag]||0)){
    posScores[tag]=val;
    posReasons[tag]=entry.reasons[tag];
   }
  }
 }
 for(const tag of revokedTags){
  if(!((posScores[tag]||0)>=THRESHOLD))negTags.add(tag);
 }
 if(rainCue&&!negTags.has('rest')&&!RELAX_REST_RE.test(clean)&&(posScores.rest||0)<0.70){
  posScores.rest=0.70;
  posReasons.rest=[...(posReasons.rest||[]),'rain-shelter'];
 }

 // If negative clause rejects busy/noise ("不想人多", "太吵"), reinforce quiet unless quiet is negated.
 if(negTags.has('busy')&&!negTags.has('quiet')&&(posScores.quiet||0)<0.68){
  posScores.quiet=0.68;
  posReasons.quiet=['avoid-crowd'];
 }
 // Full-stomach expressions block food/dessert suggestions.
 if(/吃(?:得|太|很|过)?[饱撑]|刚吃(?:完|过)|吃不下/.test(clean)){
  negTags.add('food');
 }

 // Cross-signal reinforcement for colloquial combinations (e.g. drowsy + drink -> coffee; overwhelmed + alone -> quiet).
 if((posScores.coffee||0)>=0.34&&(posScores.coffee||0)<THRESHOLD&&/来杯|喝杯|喝点|来点|续命|提神/.test(activeText)&&!negTags.has('coffee')){
  posScores.coffee=Math.max(posScores.coffee||0,0.64);
  posReasons.coffee=[...(posReasons.coffee||[]),'drink-need'];
 }
 if((posScores.quiet||0)>=0.42&&(posScores.quiet||0)<THRESHOLD&&/透透气|一个人|静|躲|烦|炸/.test(activeText)&&!negTags.has('quiet')){
  posScores.quiet=Math.max(posScores.quiet||0,0.68);
  posReasons.quiet=[...(posReasons.quiet||[]),'decompress-need'];
 }

 const ranked=Object.entries(posScores)
  .filter(([tag,val])=>ALLOWED_SET.has(tag)&&val>=THRESHOLD&&!negTags.has(tag))
  .filter(([tag])=>!((noSpend||noShop||onlyWalk)&&COMMERCIAL.has(tag)))
  .sort((a,b)=>b[1]-a[1]);

 const want=[];
 for(const [tag] of ranked){
  if(tag==='busy'&&want.includes('quiet'))continue;
  if(tag==='quiet'&&want.includes('busy'))continue;
  if(tag==='walk'&&want.length>0)continue;
  if(tag==='rest'&&want.includes('quiet')&&(posScores.rest||0)<0.68)continue;
  want.push(tag);
  if(want.length>=2)break;
 }

 const filteredWant=want.filter((tag,idx)=>{
  if(tag==='views'&&idx>0&&!want.includes('water')&&!want.includes('park'))return false;
  return true;
 });

 return {want:filteredWant,scores:posScores,reasons:posReasons};
}

function suggest(text){
 const {want}=analyze(text);
 return {want};
}
suggest.prepare=prepare;

const isJudgePage=typeof document!=='undefined'&&document.querySelector('meta[name="monkee-judge"]')?.getAttribute('content')==='1';
if(isJudgePage){
 const existing=g.MonkeeInterpreter&&typeof g.MonkeeInterpreter==='object'?g.MonkeeInterpreter:{};
 existing.suggest=suggest;
 existing.timeoutMs=300;
 existing.mode='judge-local';
 g.MonkeeInterpreter=existing;
}
g.MonkeeJudgeIntent={suggest,analyze,prepare,ALLOWED,THRESHOLD};
if(typeof module==='object'&&module.exports){
 module.exports={suggest,analyze,prepare,ALLOWED,THRESHOLD};
}
})(globalThis);
