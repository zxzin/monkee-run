'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');

const {
  ALLOWED_TAGS,
  SYSTEM_PROMPT,
  validateModelUrl,
  isLoopbackModelUrl,
  validateModelName,
  resolveTimeoutMs,
  sanitizeUserText,
  parseModelTags,
  createIntentClient,
} = require('./intent.cjs');

function makeJsonResponse(body, { status = 200, headers = {}, redirected = false } = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  const headerMap = new Headers(
    Object.assign({ 'content-type': 'application/json; charset=utf-8' }, headers)
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    redirected,
    headers: headerMap,
    async text() {
      return text;
    },
  };
}

function makeChatCompletion(content, extraChoice = {}, extraMsg = {}) {
  return {
    id: 'chatcmpl-test',
    object: 'chat.completion',
    choices: [
      Object.assign(
        {
          index: 0,
          finish_reason: 'stop',
          message: Object.assign({ role: 'assistant', content }, extraMsg),
        },
        extraChoice
      ),
    ],
  };
}

test('module contract: no process.env, no console usage, and no secret leaks on client object', () => {
  const src = fs.readFileSync(path.join(__dirname, 'intent.cjs'), 'utf8');
  assert.equal(/\bprocess\.env\b/.test(src), false, 'intent.cjs must not read process.env');
  assert.equal(/\bconsole\./.test(src), false, 'intent.cjs must not log to console');

  const secret = 'TEST_ONLY_SYNTHETIC_VALUE';
  const client = createIntentClient({
    url: 'https://api.example.invalid/v1/chat/completions',
    model: 'demo-model',
    apiKey: secret,
    fetchImpl: async () => makeJsonResponse(makeChatCompletion('{"want":["quiet"]}')),
  });
  assert.equal(typeof client.suggest, 'function');
  assert.ok(!util.inspect(client, { depth: 6 }).includes(secret));
});

test('validateModelUrl enforces loopback-only http and safe https endpoints', () => {
  assert.ok(validateModelUrl('http://127.0.0.1:18991/v1/chat/completions'));
  assert.equal(isLoopbackModelUrl('http://127.0.0.1:18991/v1/chat/completions'), true);
  assert.ok(validateModelUrl('http://localhost:18991/v1/chat/completions'));
  assert.ok(validateModelUrl('http://[::1]:18991/v1/chat/completions'));
  assert.ok(validateModelUrl('https://llm.example.com/v1/chat/completions'));
  assert.equal(isLoopbackModelUrl('https://llm.example.com/v1/chat/completions'), false);

  for (const bad of [
    '',
    null,
    'not-a-url',
    'http://192.168.1.5:8080/v1/chat/completions',
    'http://example.com/v1/chat/completions',
    'https://169.254.169.254/latest/meta-data',
    'https://0.0.0.0/v1/chat/completions',
    'https://user:pass@example.com/v1/chat/completions',
    'https://example.com/v1/chat/completions#frag',
    'https://example.com/',
    'file:///etc/passwd',
    'ftp://127.0.0.1/v1/chat/completions',
  ]) {
    assert.equal(validateModelUrl(bad), null, `expected rejected URL: ${bad}`);
  }

  assert.equal(validateModelName('monkee-local'), 'monkee-local');
  assert.equal(validateModelName('qwen/qwen3-4b:free'), 'qwen/qwen3-4b:free');
  assert.equal(validateModelName(''), null);
  assert.equal(validateModelName('bad name with spaces'), null);
  assert.equal(resolveTimeoutMs(undefined), 4500);
  assert.equal(resolveTimeoutMs(3000), 3000);
  assert.equal(resolveTimeoutMs(999999), 12000);
  assert.equal(resolveTimeoutMs(10), 4500);
});

test('sanitizeUserText scrubs PII while keeping walking semantics and durations intact', () => {
  const dirty =
    '我叫张三，电话13000000000，邮箱sample@example.com，身份证00000000000000000X，住阳光小区3栋2单元501室，https://evil.test 想躲开喧嚣走30分钟';
  const clean = sanitizeUserText(dirty);
  assert.doesNotMatch(clean, /张三|13000000000|sample@example\.com|00000000000000000X|501室|https:/);
  assert.match(clean, /想躲开喧嚣走30分钟/);

  assert.equal(sanitizeUserText('社交电量耗光了，想躲开喧嚣'), '社交电量耗光了,想躲开喧嚣');
  assert.equal(sanitizeUserText('脑袋转不动了，来点能提神的'), '脑袋转不动了,来点能提神的');
  assert.equal(sanitizeUserText('今天想感受烟火气'), '今天想感受烟火气');
  assert.equal(sanitizeUserText('能看到倒影的地方'), '能看到倒影的地方');
  assert.equal(sanitizeUserText('电话１３０００００００００ 想看水'), '电话 想看水');
  assert.equal(sanitizeUserText('   13000000000   '), '');
});

test('parseModelTags accepts strict JSON objects and rejects sloppy prose, unknown tags, extras, and tool calls', () => {
  assert.deepEqual(parseModelTags(makeChatCompletion('{"want":["quiet","water"]}')), {
    want: ['quiet', 'water'],
  });
  assert.deepEqual(parseModelTags(makeChatCompletion('{"want":[]}')), { want: [] });
  assert.deepEqual(parseModelTags(makeChatCompletion('<think>\n</think>\n{"want":["coffee"]}')), {
    want: ['coffee'],
  });
  assert.deepEqual(parseModelTags(makeChatCompletion('{"want":["water","water","views"]}')), {
    want: ['water', 'views'],
  });

  const badPayloads = [
    null,
    {},
    { choices: [] },
    makeChatCompletion('好的，结果是 {"want":["quiet"]}'),
    makeChatCompletion('```json\n{"want":["quiet"]}\n```'),
    makeChatCompletion('<think>思考过程</think>{"want":["quiet"]}'),
    makeChatCompletion('["quiet"]'),
    makeChatCompletion('{"want":["quiet"],"stops":["平江路"]}'),
    makeChatCompletion('{"want":["quiet"],"minutes":90}'),
    makeChatCompletion('{"want":["quiet"],"reply":"祝你愉快"}'),
    makeChatCompletion('{"want":["stairs"]}'),
    makeChatCompletion('{"want":["spend"]}'),
    makeChatCompletion('{"want":["__proto__"]}'),
    makeChatCompletion('{"want":["unknown"]}'),
    makeChatCompletion('{"want":["water","park","views","quiet"]}'),
    makeChatCompletion('{"want":["quiet","busy"]}'),
    makeChatCompletion('{"want":[123]}'),
    makeChatCompletion('{"want":["quiet"]}', { finish_reason: 'tool_calls' }),
    makeChatCompletion('{"want":["quiet"]}', {}, {
      tool_calls: [{ id: '1', type: 'function', function: { name: 'exec', arguments: '{}' } }],
    }),
    makeChatCompletion('{"want":["quiet"]}', {}, { function_call: { name: 'exec', arguments: '{}' } }),
    makeChatCompletion(''),
  ];
  for (const payload of badPayloads) {
    assert.throws(() => parseModelTags(payload), (err) => err.name === 'IntentError');
  }
});

test('createIntentClient sends a single constrained standard OpenAI request with /no_think, redirect=error, and optional Bearer key', async () => {
  const calls = [];
  const apiKey = 'TEST_ONLY_SYNTHETIC_VALUE';
  const client = createIntentClient({
    url: 'https://provider.example.com/v1/chat/completions',
    model: 'remote-small-v1',
    apiKey,
    timeoutMs: 2500,
    fetchImpl: async (url, init) => {
      calls.push({ url, init, body: JSON.parse(init.body) });
      return makeJsonResponse(makeChatCompletion('{"want":["water","views"]}'));
    },
  });

  const out = await client.suggest('我叫李四 13000000000 能看到倒影的地方');
  assert.deepEqual(out, { want: ['water', 'views'] });
  assert.equal(calls.length, 1);

  const req = calls[0];
  assert.equal(req.url, 'https://provider.example.com/v1/chat/completions');
  assert.equal(req.init.method, 'POST');
  assert.equal(req.init.redirect, 'error');
  assert.equal(req.init.headers.Authorization, 'Bearer ' + apiKey);
  assert.equal(req.body.model, 'remote-small-v1');
  assert.equal(req.body.temperature, 0);
  assert.equal(req.body.stream, false);
  assert.equal(req.body.max_tokens, 64);
  assert.deepEqual(req.body.response_format, { type: 'json_object' });
  assert.equal(req.body.tools, undefined);
  assert.equal(req.body.chat_template_kwargs, undefined);
  assert.equal(req.body.messages.length, 2);
  assert.equal(req.body.messages[0].role, 'system');
  assert.ok(req.body.messages[0].content.length < 260, 'prompt should stay concise for small models');
  assert.equal(req.body.messages[0].content, SYSTEM_PROMPT);
  assert.equal(req.body.messages[1].role, 'user');
  assert.equal(req.body.messages[1].content, '能看到倒影的地方');
  assert.ok(ALLOWED_TAGS.every((t) => req.body.messages[0].content.includes(t)));
});

test('createIntentClient omits Authorization for local llama-server, enforces single-attempt timeout, abort, size limit, and hides upstream details', async () => {
  let localHeaders;
  const local = createIntentClient({
    url: 'http://127.0.0.1:18991/v1/chat/completions',
    model: 'monkee-local',
    timeoutMs: 120,
    fetchImpl: async (_url, init) => {
      localHeaders = init.headers;
      return makeJsonResponse(makeChatCompletion('{"want":["quiet"]}'));
    },
  });
  assert.deepEqual(await local.suggest('社交电量耗光了，想躲开喧嚣'), { want: ['quiet'] });
  assert.equal(localHeaders.Authorization, undefined);

  // Timeout with hanging fetch that ignores signal -> must still reject quickly and never retry.
  let timeoutCalls = 0;
  const slow = createIntentClient({
    url: 'http://127.0.0.1:18991/v1/chat/completions',
    model: 'monkee-local',
    timeoutMs: 100,
    fetchImpl: () => {
      timeoutCalls++;
      return new Promise(() => {});
    },
  });
  await assert.rejects(() => slow.suggest('能看到倒影的地方'), (err) => {
    assert.equal(err.code, 'INTENT_TIMEOUT');
    assert.equal(err.statusCode, 504);
    return true;
  });
  assert.equal(timeoutCalls, 1);

  // External abort cancels immediately without calling upstream if already aborted.
  let abortCalls = 0;
  const abortable = createIntentClient({
    url: 'http://127.0.0.1:18991/v1/chat/completions',
    model: 'monkee-local',
    fetchImpl: (_u, init) => {
      abortCalls++;
      return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      });
    },
  });
  const ac = new AbortController();
  const pending = abortable.suggest('想看水', { signal: ac.signal });
  ac.abort();
  await assert.rejects(() => pending, (err) => err.code === 'INTENT_ABORTED');
  assert.equal(abortCalls, 1);

  // Oversized response, non-JSON type, and upstream error containing secret must be rejected cleanly.
  const secret = 'TEST_ONLY_SYNTHETIC_VALUE';
  const badTypes = [
    async () => makeJsonResponse('<html>oops</html>', { headers: { 'content-type': 'text/html' } }),
    async () => makeJsonResponse('x'.repeat(70000)),
    async () => makeJsonResponse(makeChatCompletion('{"want":["quiet"]}'), { status: 500 }),
    async () => {
      throw new Error('upstream boom ' + secret + ' http://127.0.0.1:18991/v1/chat/completions');
    },
  ];
  for (const fetchImpl of badTypes) {
    const c = createIntentClient({
      url: 'http://127.0.0.1:18991/v1/chat/completions',
      model: 'monkee-local',
      apiKey: secret,
      fetchImpl,
    });
    await assert.rejects(() => c.suggest('想躲开喧嚣'), (err) => {
      assert.equal(err.name, 'IntentError');
      assert.ok(!err.message.includes(secret));
      assert.ok(!err.message.includes('18991'));
      return true;
    });
  }
});
