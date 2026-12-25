'use strict';
const {makeServer}=require('../server.cjs');
async function lab(opts={}){
 const calls=[];
 let broken=false;
 const serve=async(arg,init)=>{
  const url=new URL(arg),q=url.searchParams;
  calls.push({path:url.pathname,redirect:init.redirect});
  if(broken)throw Error('Fixture server unavailable');
  if(url.pathname.endsWith('staticmap')){
   // Only the transport is being tested. Never stand in for a real map in the application.
   return new Response(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'),{headers:{'Content-Type':'image/png'}});
  }
  if(url.pathname.endsWith('around')){
   const term=q.get('keywords');
   const start=term.includes('博物馆');
   return Response.json({status:'1',infocode:'10000',pois:[{name:term+'（测试）',id:start?'start':'stop',type:start?'场馆':'公园',location:start?'120.623,31.324':'120.626,31.328',address:'苏州测试入口'}]});
  }
  if(url.pathname.endsWith('walking')){
   return Response.json({status:'1',infocode:'10000',route:{paths:[{distance:'655',cost:{duration:'480'},steps:[{navi:{walk_type:'0'},instruction:'沿测试路前行',polyline:q.get('origin')+';120.6231,31.326;120.6244,31.326;'+q.get('destination')}]}]}});
  }
  throw Error('Unexpected endpoint');
 };
 const server=makeServer({webKey:'fake-testing-only',live:true,staticMaps:true,daily:80,fetchImpl:serve,...opts});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {url:'http://127.0.0.1:'+server.address().port,calls,breakUpstream:()=>{broken=true},close:()=>{server.close();server.closeAllConnections()}};
}
module.exports={lab};
