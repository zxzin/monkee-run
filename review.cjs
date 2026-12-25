'use strict';
const { createInterface } = require('node:readline/promises');
const { Writable } = require('node:stream');
const { makeServer } = require('./server.cjs');
const ADDRESS='127.0.0.1';
const PORT=18745;
const MAX_CALLS=40;

function createReviewServer(webKey, opts={}) {
  if(!/^[a-zA-Z0-9]{20,64}$/.test(webKey||'')) throw Error('invalid');
  let calls=0;
  const baseFetch=typeof opts.fetchImpl==='function'?opts.fetchImpl:fetch;
  const minGapMs=Number.isFinite(opts.minGapMs)&&opts.minGapMs>=0?opts.minGapMs:370;
  const api=makeServer({
    webKey, mcpKey:webKey, live:true, staticMaps:false, daily:MAX_CALLS, minGapMs,
    fetchImpl:(input,init)=>{
      if(calls>=MAX_CALLS) throw Object.assign(Error('limit'),{statusCode:429});
      calls+=1;
      return baseFetch(input,init);
    },
  });
  const [serve]=api.listeners('request');
  api.off('request',serve);
  api.on('request',(req,res)=>{
    const host=ADDRESS+':'+req.socket.localPort;
    const origin='http://'+host;
    const h=req.headers;
    if(req.socket.remoteAddress!==ADDRESS||h.host!==host||
       (h.origin&&h.origin!==origin)||(req.method==='POST'&&h.origin!==origin)||
       Object.keys(h).some(k=>k==='forwarded'||k.startsWith('x-forwarded-'))){
      res.writeHead(403,{'Cache-Control':'no-store'});res.end();return;
    }
    serve(req,res);
  });
  return api;
}

async function main(){
  if(Number(process.versions.node.split('.')[0])<22){
    console.error('请使用 Node.js 22 或更高版本。');process.exitCode=1;return;
  }
  if(!process.stdin.isTTY||!process.stdout.isTTY||process.argv.length!==2){
    console.error('请在交互式终端运行 node review.cjs。无需在命令行添加参数。');process.exitCode=1;return;
  }
  console.log('Monkee Run  ·  苏州实时体验');
  console.log('免配置试玩请双击 site/index.html。实时体验会使用您自己的高德 Web 服务额度，每次启动最多 40 次网关上游请求。');
  console.log('请确认账号权限与额度。按回车退出，或输入本次使用的 Web 服务 Key（输入隐藏）。');
  const muted=new Writable({write(_chunk,_encoding,done){done()}});
  const terminal=createInterface({input:process.stdin,output:muted,terminal:true,historySize:0});
  terminal.on('SIGINT',()=>{terminal.close();process.exit(0)});
  let webKey='';
  try{webKey=(await terminal.question('')).trim()}finally{terminal.close()}
  if(!webKey)return;
  if(!/^[a-zA-Z0-9]{20,64}$/.test(webKey)){
    console.error('格式不匹配，请使用高德 Web 服务 Key。');process.exitCode=1;return;
  }
  const api=createReviewServer(webKey);
  webKey='';
  api.once('error',e=>{
    console.error(e.code==='EADDRINUSE'?'本机端口 18745 已占用。请关闭占用该端口的程序后重试。':'本机启动失败，请按 README.md 检查运行条件后重试。');
    process.exitCode=1;
  });
  api.listen(PORT,ADDRESS,()=>{
    console.log('请在这台电脑的浏览器中打开 http://'+ADDRESS+':'+PORT+'/');
    console.log('请保留终端，体验结束后按 Ctrl+C 关闭服务。');
  });
}
if(require.main===module)main().catch(()=>{console.error('启动中止，请按 README.md 检查运行条件。');process.exitCode=1});
module.exports={createReviewServer,ADDRESS,PORT,MAX_CALLS};
