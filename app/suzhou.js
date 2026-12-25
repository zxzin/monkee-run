(function(g){
'use strict';
// Handpicked outdoor meeting points in GCJ-02, near the public street side of each landmark.
// Only AMap supplies the map and walking directions. These coordinates do not represent storefront entrances.
const points=[
 ['museum','苏州博物馆',120.62792,31.32259,'walk views','umbrella','黑瓦白墙，像张折好的纸。','还好我的尾巴有颜色。'],
 ['gate','拙政园',120.63044,31.32324,'walk park views','flower','有朵花跑到园门外了。','没摘花，是它选中了我。'],
 ['lion','狮子林',120.62980,31.32085,'walk views park','leaf','这儿的狮子不咬人。','别怕，那是石头。'],
 ['boat','平江路',120.63258,31.31867,'water walk views busy','lantern','小船摇到哪儿了？','我和船比了一场，赢了。'],
 ['bridge','跨塘桥',120.62720,31.32235,'walk views water','leaf','听，桥下有水声。','风把我的帽子吹歪了。'],
 ['alley','悬桥巷',120.63269,31.31497,'water walk views quiet rest','umbrella','沿着水，找一座小桥。','桥上有我，水里也有我。'],
 ['library','园林路北段',120.62956,31.32181,'walk views quiet rest','flower','白墙边闪过一抹紫。','这条巷子，走慢点才好看。'],
 ['coffee','园林路咖啡店旁',120.62996,31.32040,'coffee rest','coffee','这回，跟着咖啡香。','拉花画得有点像我。'],
 ['ice','东北街甜品店旁',120.63054,31.32312,'dessert rest','cake','谁把奶油蹭到鼻尖了？','只吃了一口。好大一口。'],
 ['sugar','大新桥巷糖粥铺旁',120.63354,31.31513,'dessert food','osmanthus','巷口飘着一股甜香。','一勺糖，把风也变甜了。'],
 ['food','白塔东路面馆旁',120.63280,31.31904,'food rest busy','lantern','面汤咕嘟响，尾巴藏不好。','有一根面条比我尾巴还长。'],
 ['tea','平江路茶饮店旁',120.63311,31.31664,'rest water','teacup','谁捧着茶在等船？','我在杯底发现了月亮。']
].map(([id,name,lng,lat,tags,hat,clue,quip],i)=>({id,k:'sz-'+id,name,point:[lng,lat],tags:tags.split(' '),hat,clue,quip,free:i<7,district:true}));
const byName=name=>points.find(p=>p.name===name);
const compose=(leg,embed=true)=>{
 const url=new URL(embed?'https://www.amap.com/ssr/embed/dir':'https://uri.amap.com/navigation');
 const entry=(p,name)=>p.point.join(',')+','+String(name).replace(/[,|\r\n]/g,' ');
 url.searchParams.set('from',entry(leg.from,leg.from.name));
 url.searchParams.set('to',entry(leg.to,embed&&!leg.back?'Monkee 的藏点':leg.to.name));
 if(embed){
  // Start close enough to see the two blocks while AMap fetches and fits the walking route.
  const [x,y]=leg.from.point,[u,v]=leg.to.point;
  const span=Math.max(1,Math.abs(x-u)*94900,Math.abs(y-v)*111000);
  const zoom=Math.max(10,Math.min(17,Math.floor(Math.log2(133700*184/span))));
  url.searchParams.set('type','walk');url.searchParams.set('platform','pc');
  url.searchParams.set('zoom',String(zoom));
 }
 else{url.searchParams.set('mode','walk');url.searchParams.set('coordinate','gaode');url.searchParams.set('callnative','1')}
 url.searchParams.set('src','monkee.run');
 return url.href.replaceAll('%2C',',').replaceAll('+','%20');
};
g.Suzhou={points,home:points[0],byName,compose};
if(typeof module==='object'&&module.exports)module.exports=g.Suzhou;
})(globalThis);
