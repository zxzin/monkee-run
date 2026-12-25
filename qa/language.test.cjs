'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../app/engine.js');
const {suggest} = require('../app/judge-intent.js');
const {home} = require('../app/suzhou.js');

for (const {s, tag, block, min, back} of require('./oral001.json')) {
  test('口语偏好 · ' + s, async () => {
    const intent = await engine.interpret(s, {suggest});
    if (tag) assert.ok(intent.want.includes(tag));
    if (block) assert.ok(!intent.want.includes(block));
    if (min != null) assert.equal(intent.minutes, min);
    if (back != null) assert.equal(intent.roundTrip, back);
  });
}

const cases = [
['想来杯冷萃，改为甜点，就一站，45分钟回来','dessert','coffee',45,true],
['先来一杯咖啡，算了，改成去吃甜品，半小时回到起点','dessert','coffee',30,true],
['本来打算找蛋糕店，还是去喝杯拿铁吧，40分钟回来','coffee','dessert',40,true],
['30分钟回来，想喝咖啡，改去公园，不想花钱','park','coffee',30,true],
['想喝冷萃，然后再吃个蛋糕，一小时内回来','coffee,dessert','',60,true],
['想去吃甜点，再找一家咖啡店，90分钟回来','dessert,coffee','',90,true],
['不想喝拿铁，来点甜品，45分钟回去','dessert','coffee',45,true],
['不进店，就在河边散步，半小时回来','water','coffee,dessert,food',30,true],
['想找一个公园散散步，45分钟回来','park','coffee,dessert,food',45,true],
['去买杯拿铁，改吃蛋糕，再改成去公园，半小时内回来','park','coffee,dessert',30,true],
['不喝咖啡了，想吃点甜的，就一站，三十分钟回来','dessert','coffee',30,true],
['想去蛋糕店，后来还是想喝咖啡，就一站，30分钟回来','coffee','dessert',30,true],
['先去平江路，再找个咖啡馆，60分钟内回到起点','coffee','',60,true,['平江路']],
['不想进店，沿着河走走，30分钟回来','water','coffee,dessert,food',30,true],
['这次别吃甜食，去逛公园，50分钟回去','park','dessert',50,true],
['想去公园，再去咖啡店，90分钟回来','park,coffee','',90,true]
];
for (const [text, include, exclude, minutes, back, places = []] of cases) {
  test('多条件与顺序 · ' + text, async () => {
    const intent = await engine.interpret(text, {suggest});
    const requested = include.split(',');
    const avoid = exclude.split(',').filter(Boolean);
    assert.ok(requested.every(t => intent.want.includes(t)));
    assert.ok(avoid.every(t => !intent.want.includes(t)));
    assert.equal(intent.minutes, minutes);
    assert.equal(intent.roundTrip, back);
    assert.ok(places.every(s => intent.stops.includes(s)));
    if (requested.length > 1) {
      assert.deepEqual(intent.order.filter(t => requested.includes(t)), requested);
    }
  });
}

test('返程时刻与地标简称', async () => {
  const a = await engine.interpret('现在15:35，16:10前回苏博，只喝杯拿铁', {suggest});
  assert.equal(a.minutes, 35);
  assert.equal(a.returnTo, home.name);
  assert.ok(a.want.includes('coffee'));
  const b = await engine.interpret('现在下午三点半，四点整要回到起点，换成甜品，就一站', {suggest});
  assert.equal(b.minutes, 30);
  assert.equal(b.roundTrip, true);
  assert.ok(b.want.includes('dessert'));
});

test('过去的截止时刻需要澄清', async () => {
  const intent = await engine.interpret('现在16:40，16:30回到起点，想吃甜品', {suggest});
  assert.equal(intent.timeIssue.code, 'expired');
  await assert.rejects(engine.plan({intent, origin: home}), {code: 'time-clarify'});
});

test('避雨优先考虑休息点，说明遮蔽情况需要现场确认', async () => {
  const intent = await engine.interpret('下雨了，就想坐一会，半小时回到起点', {suggest});
  assert.ok(intent.want.includes('rest'));
  const trip = await engine.plan({intent, origin: home});
  assert.match(trip.caveats.join(' '), /遮蔽.*现场确认/);
});
