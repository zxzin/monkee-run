'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const T=require('../app/engine.js'),{suggest}=require('../app/judge-intent.js');
for(const [s,m] of [
 ['原计划一个小时，现在只有20分钟，来杯拿铁，回到起点',20],
 ['先喝咖啡，45分钟回来，改成30分钟',30],
 ['一个小时二十分钟，来杯拿铁，回到起点',80],
 ['本来只有半小时，现在有一小时，去公园',60]
])test('以最新明确的时间预算为准 '+s,async()=>assert.equal((await T.interpret(s,{suggest})).minutes,m));
test('单程改回返程',async()=>{const a=await T.interpret('本来想单程，还是30分钟回到起点，去喝拿铁',{suggest});assert.equal(a.roundTrip,true);assert.equal(a.noReturn,false)});
test('连续口述改第二站时保留第一站，与有标点时相同',async()=>{const a=await T.interpret('先去平江路再去拙政园，算了，改去狮子林，45分钟回来',{suggest});assert.deepEqual(a.stops,['平江路','狮子林'])});
