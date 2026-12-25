import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {gzipSync} from 'node:zlib';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const read=f=>readFileSync(f,'utf8');
const scripts=['vendor/monkee.js','src/world-data.js','src/hats.js','app/intent.js','app/suzhou.js','app/profile.js','app/engine.js','app/atelier.js','app/collection.js','app/postcards.js','app/flight.js','app/map.js','app/scene.js','app/interpreter.js','app/judge-intent.js','app/game.js'].map(f=>{
 const js=read(f);
 if (/<\/script/i.test(js)) throw new Error('Unsafe inline script in '+f);
 return '<script>\n'+js+'\n</script>';
}).join('\n');
const poses=JSON.parse(read('app/runner/poses.json'));
const atlas=readFileSync('app/runner/island.webp').toString('base64');
const runner=`<script>window.IslandFrames={...${JSON.stringify(poses)},src:'data:image/webp;base64,${atlas}'};</script>`;
const judgeMeta='<meta name="robots" content="noindex, nofollow, noarchive"><meta name="monkee-judge" content="1">';
const html=read('app/page.html').replace('<title>',()=>judgeMeta+'<title>').replace('/*css*/',()=>read('app/style.css')).replace('<!--scripts-->',()=>runner+scripts)+'\n<!--'+read('app/runner/Three-LICENSE.txt')+'-->\n';
mkdirSync('site',{recursive:true});
writeFileSync('site/index.html',html);
console.log('HTML',Buffer.byteLength(html),'gzip',gzipSync(html).length);
