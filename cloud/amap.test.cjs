'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');

const { createAmap } = require('./amap.cjs');

const ALLOWED_BASES = new Set([
  'https://mcp.amap.com/mcp',
  'https://restapi.amap.com/v5/place/around',
  'https://restapi.amap.com/v5/direction/walking',
]);

function makeJsonResponse(body, { status = 200, headers = {}, redirected = false } = {}) {
  const headerMap = new Headers(
    Object.assign({ 'content-type': 'application/json; charset=utf-8' }, headers)
  );
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    redirected,
    headers: headerMap,
    async text() {
      return text;
    },
    async json() {
      return JSON.parse(text);
    },
  };
}

function makeSseStreamResponse(chunks, { status = 200, headers = {} } = {}) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return {
    ok: status >= 200 && status < 300,
    status,
    redirected: false,
    headers: new Headers(Object.assign({ 'content-type': 'text/event-stream' }, headers)),
    body,
    async text() {
      return chunks.join('');
    },
  };
}

function assertAllowedFetchCall(url, init) {
  const parsed = new URL(url);
  assert.equal(parsed.protocol, 'https:');
  assert.ok(
    ALLOWED_BASES.has(`${parsed.origin}${parsed.pathname}`),
    `Unexpected upstream URL: ${parsed.origin}${parsed.pathname}`
  );
  assert.equal(init.redirect, 'error', 'fetch must always set redirect: "error"');
  assert.ok(init.signal && typeof init.signal.aborted === 'boolean', 'fetch must receive an AbortSignal');
}

function assertNoSecretLeak(value, secrets) {
  const serialized = typeof value === 'string' ? value : util.inspect(value, { depth: 8 });
  for (const secret of secrets) {
    assert.ok(!serialized.includes(secret), `Leaked raw secret in output/error`);
    const encoded = encodeURIComponent(secret);
    assert.ok(!serialized.includes(encoded), `Leaked URI-encoded secret in output/error`);
    const formEncoded = new URLSearchParams([['k', secret]]).toString().slice(2);
    assert.ok(!serialized.includes(formEncoded), `Leaked form-encoded secret in output/error`);
  }
}

test('module contract: exports { createAmap }, no exposed secrets, no process.env or console usage', () => {
  const amap = createAmap({
    key: 'secret-web-only',
    mcpKey: 'secret-mcp-only',
    fetchImpl: async () => makeJsonResponse({ status: '1', pois: [] }),
  });

  assert.deepEqual(Object.keys(amap).sort(), ['search', 'walk']);
  assert.equal(typeof amap.search, 'function');
  assert.equal(typeof amap.walk, 'function');
  assertNoSecretLeak(amap, ['secret-web-only', 'secret-mcp-only']);

  const src = fs.readFileSync(path.join(__dirname, 'amap.cjs'), 'utf8');
  assert.equal(/\bprocess\.env\b/.test(src), false, 'amap.cjs must not read process.env');
  assert.equal(/\bconsole\./.test(src), false, 'amap.cjs must not log to console');
});

test('search (Web v5/place/around): params, max 8 cap, bad coordinate filtering, source="web"', async () => {
  const calls = [];
  const webKey = 'web-key-alpha-123';

  const pois = [
    // Valid POIs (10 total -> should cap at 8, with duplicate id skipped)
    { id: 'P1', name: '星巴克1', location: '116.401,39.901', address: '建国路1号', type: '餐饮服务;咖啡厅;星巴克' },
    { id: 'P1', name: '星巴克1重复', location: '116.401,39.901', address: '建国路1号', type: '餐饮服务;咖啡厅' },
    // Invalid / missing coordinates that must be filtered out
    { id: 'BAD1', name: '缺失坐标', location: '', address: '未知', type: '咖啡厅' },
    { id: 'BAD2', name: '超界经度', location: '190.1,39.9', address: '未知', type: '咖啡厅' },
    { id: 'BAD3', name: '超界纬度', location: '116.4,-95.2', address: '未知', type: '咖啡厅' },
    { id: 'BAD4', name: '零点坐标', location: '0,0', address: '未知', type: '咖啡厅' },
    { id: 'BAD5', name: '非法文本', location: 'NaN,39.9', address: '未知', type: '咖啡厅' },
    { id: 'BAD6', name: '无坐标字段', address: '未知', type: '咖啡厅' },
    // Remaining valid POIs (including Amap array-quirk empty address and business.keytag category)
    { id: 'P2', name: '咖啡2', location: '116.402,39.902', address: [], business: { keytag: '精品咖啡' } },
    { id: 'P3', name: '咖啡3', location: '116.403,39.903', address: '建国路3号', type: '咖啡厅' },
    { id: 'P4', name: '咖啡4', location: '116.404,39.904', address: '建国路4号', type: '咖啡厅' },
    { id: 'P5', name: '咖啡5', location: '116.405,39.905', address: '建国路5号', type: '咖啡厅' },
    { id: 'P6', name: '咖啡6', location: '116.406,39.906', address: '建国路6号', type: '咖啡厅' },
    { id: 'P7', name: '咖啡7', location: '116.407,39.907', address: '建国路7号', type: '咖啡厅' },
    { id: 'P8', name: '咖啡8', location: '116.408,39.908', address: '建国路8号', type: '咖啡厅' },
    { id: 'P9', name: '咖啡9超出上限', location: '116.409,39.909', address: '建国路9号', type: '咖啡厅' },
  ];

  const amap = createAmap({
    key: webKey,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      calls.push({ url: new URL(url), init });
      return makeJsonResponse({ status: '1', info: 'OK', infocode: '10000', pois });
    },
  });

  const results = await amap.search({
    keyword: ' 咖啡 ',
    center: [116.39742812, 39.90923045],
    radius: 1500,
  });

  assert.equal(calls.length, 1);
  const reqUrl = calls[0].url;
  assert.equal(`${reqUrl.origin}${reqUrl.pathname}`, 'https://restapi.amap.com/v5/place/around');
  assert.equal(reqUrl.searchParams.get('key'), webKey);
  assert.equal(reqUrl.searchParams.get('keywords'), '咖啡');
  assert.equal(reqUrl.searchParams.get('location'), '116.397428,39.90923');
  assert.equal(reqUrl.searchParams.get('radius'), '1500');
  assert.ok(Number(reqUrl.searchParams.get('page_size')) >= 8);
  assert.equal(reqUrl.searchParams.get('show_fields'), 'business');

  assert.equal(results.length, 8);
  assert.deepEqual(results[0], {
    id: 'P1',
    name: '星巴克1',
    point: [116.401, 39.901],
    address: '建国路1号',
    category: '餐饮服务;咖啡厅;星巴克',
    source: 'web',
  });
  assert.deepEqual(results[1], {
    id: 'P2',
    name: '咖啡2',
    point: [116.402, 39.902],
    address: '',
    category: '精品咖啡',
    source: 'web',
  });
  assert.equal(results[7].id, 'P8');
  assert.ok(results.every((item) => item.source === 'web'));
  assertNoSecretLeak(results, [webKey]);
});

test('search (Web): empty pois returns [] and upstream status="0" throws', async () => {
  const amapEmpty = createAmap({
    key: 'web-empty-key',
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return makeJsonResponse({ status: '1', info: 'OK', pois: [] });
    },
  });
  assert.deepEqual(
    await amapEmpty.search({ keyword: '不存在的地方', center: [116.4, 39.9], radius: 500 }),
    []
  );

  const amapFail = createAmap({
    key: 'web-fail-key',
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return makeJsonResponse({ status: '0', info: 'DAILY_QUERY_OVER_LIMIT', infocode: '10003' });
    },
  });
  await assert.rejects(
    () => amapFail.search({ keyword: '公园', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_UPSTREAM_ERROR');
      assert.match(err.message, /DAILY_QUERY_OVER_LIMIT/);
      assertNoSecretLeak(err, ['web-fail-key']);
      return true;
    }
  );
});

test('search (MCP JSON + session reuse + session expiry re-init)', async () => {
  const mcpKey = 'mcp-key-json-456';
  const trace = [];
  let activeSession = 'sess-001';
  let expireOnce = true;

  const amap = createAmap({
    mcpKey,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      const parsedUrl = new URL(url);
      assert.equal(`${parsedUrl.origin}${parsedUrl.pathname}`, 'https://mcp.amap.com/mcp');
      assert.equal(parsedUrl.searchParams.get('key'), mcpKey);
      assert.equal(init.method, 'POST');
      assert.match(init.headers.Accept, /application\/json/);
      assert.match(init.headers.Accept, /text\/event-stream/);

      const body = JSON.parse(init.body);
      trace.push({
        method: body.method,
        sessionId: init.headers['Mcp-Session-Id'] || null,
        params: body.params,
      });

      if (body.method === 'initialize') {
        activeSession = trace.filter((t) => t.method === 'initialize').length === 1 ? 'sess-001' : 'sess-002';
        return makeJsonResponse(
          {
            jsonrpc: '2.0',
            id: body.id,
            result: {
              protocolVersion: '2025-03-26',
              capabilities: { tools: {} },
              serverInfo: { name: 'amap-mcp', version: '1.0' },
            },
          },
          { headers: { 'Mcp-Session-Id': activeSession } }
        );
      }

      if (body.method === 'notifications/initialized') {
        assert.equal(init.headers['Mcp-Session-Id'], activeSession);
        return makeJsonResponse('', { status: 202 });
      }

      if (body.method === 'tools/list') {
        assert.equal(init.headers['Mcp-Session-Id'], activeSession);
        return makeJsonResponse({
          jsonrpc: '2.0',
          id: body.id,
          result: {
            tools: [
              { name: 'maps_geo', inputSchema: { type: 'object', properties: { address: { type: 'string' } } } },
              {
                name: 'maps_around_search',
                inputSchema: {
                  type: 'object',
                  properties: {
                    keywords: { type: 'string' },
                    location: { type: 'string' },
                    radius: { type: 'string' },
                  },
                },
              },
            ],
          },
        });
      }

      if (body.method === 'tools/call') {
        assert.equal(body.params.name, 'maps_around_search');
        assert.deepEqual(body.params.arguments, {
          keywords: '便利店',
          location: '121.4737,31.2304',
          radius: '800',
        });
        if (init.headers['Mcp-Session-Id'] === 'sess-001' && trace.filter((t) => t.method === 'tools/call').length === 2 && expireOnce) {
          expireOnce = false;
          return makeJsonResponse({ error: 'Session expired' }, { status: 404 });
        }
        return makeJsonResponse({
          jsonrpc: '2.0',
          id: body.id,
          result: {
            isError: false,
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  pois: [
                    {
                      id: 'M1',
                      name: '全家便利店',
                      location: '121.474,31.231',
                      address: '南京东路10号',
                      type: '购物服务;便民商店/便利店;全家',
                    },
                    {
                      id: 'M2',
                      name: '坏坐标店铺',
                      location: '999,999',
                      address: '异常地址',
                    },
                  ],
                }),
              },
            ],
          },
        });
      }

      throw new Error(`Unexpected RPC method: ${body.method}`);
    },
  });

  const first = await amap.search({ keyword: '便利店', center: [121.4737, 31.2304], radius: 800 });
  assert.deepEqual(first, [
    {
      id: 'M1',
      name: '全家便利店',
      point: [121.474, 31.231],
      address: '南京东路10号',
      category: '购物服务;便民商店/便利店;全家',
      source: 'mcp',
    },
  ]);

  // Second call reuses sess-001, hits 404 expired session, re-initializes sess-002 and succeeds.
  const second = await amap.search({ keyword: '便利店', center: [121.4737, 31.2304], radius: 800 });
  assert.equal(second.length, 1);
  assert.equal(second[0].id, 'M1');
  assert.equal(second[0].source, 'mcp');
  assert.deepEqual(
    trace.map((t) => `${t.method}:${t.sessionId}`),
    [
      'initialize:null',
      'notifications/initialized:sess-001',
      'tools/list:sess-001',
      'tools/call:sess-001',
      'tools/call:sess-001',
      'initialize:null',
      'notifications/initialized:sess-002',
      'tools/list:sess-002',
      'tools/call:sess-002',
    ]
  );
  assertNoSecretLeak(first, [mcpKey]);
});

test('search (MCP SSE stream + custom tool parameter adaptation + Web coordinate enrichment)', async () => {
  const mcpKey = 'mcp-sse-key-789';
  const webKey = 'web-enrich-key-321';
  let webCalled = 0;

  const amap = createAmap({
    key: webKey,
    mcpKey,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      const parsedUrl = new URL(url);

      if (`${parsedUrl.origin}${parsedUrl.pathname}` === 'https://restapi.amap.com/v5/place/around') {
        webCalled += 1;
        assert.equal(parsedUrl.searchParams.get('key'), webKey);
        assert.equal(parsedUrl.searchParams.get('show_fields'), 'business');
        return makeJsonResponse({
          status: '1',
          info: 'OK',
          pois: [
            {
              id: 'B0001',
              name: '奥森南园咖啡',
              location: '116.3915,40.0145',
              address: '科荟路33号',
              type: '餐饮服务;咖啡厅;咖啡厅',
            },
            {
              id: 'B0002',
              name: '公园小卖部',
              location: '116.3925,40.0155',
              address: '林萃路2号',
              type: '购物服务;便利店',
            },
          ],
        });
      }

      const body = JSON.parse(init.body);
      if (body.method === 'initialize') {
        return makeSseStreamResponse(
          [
            ': keep-alive\r\n',
            'event: ping\r\ndata: alive\r\n\r\n',
            'event: message\r',
            `\ndata: ${JSON.stringify({
              jsonrpc: '2.0',
              id: body.id,
              result: { protocolVersion: '2025-03-26', capabilities: {} },
            })}\r\n\r\n`,
          ],
          { headers: { 'mcp-session-id': 'sse-sess-9' } }
        );
      }

      if (body.method === 'notifications/initialized') {
        return makeJsonResponse('', { status: 202 });
      }

      if (body.method === 'tools/list') {
        return makeSseStreamResponse([
          `data: ${JSON.stringify({
            jsonrpc: '2.0',
            id: body.id,
            result: {
              tools: [
                {
                  name: 'amap_poi_around',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      keyword: { type: 'string' },
                      center: { type: 'string' },
                      distance: { type: 'integer' },
                    },
                  },
                },
              ],
            },
          })}\n\n`,
        ]);
      }

      if (body.method === 'tools/call') {
        assert.equal(init.headers['Mcp-Session-Id'], 'sse-sess-9');
        assert.equal(body.params.name, 'amap_poi_around');
        assert.deepEqual(body.params.arguments, {
          keyword: '补给点',
          center: '116.39,40.01',
          distance: 1200,
        });
        return makeSseStreamResponse([
          // Intermediate notification without id before final response
          `event: message\ndata: ${JSON.stringify({
            jsonrpc: '2.0',
            method: 'notifications/progress',
            params: { progress: 50 },
          })}\n\n`,
          `event: message\ndata: ${JSON.stringify({
            jsonrpc: '2.0',
            id: body.id,
            result: {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    pois: [
                      // Missing location -> matched by id from Web
                      { id: 'B0001', name: '奥森南园咖啡', address: '科荟路33号', typecode: '050500' },
                      // Missing location and id -> matched by unique name from Web
                      { name: '公园小卖部', address: '' },
                      // Already has valid location
                      { id: 'B0003', name: '直出坐标饮水点', location: '116.393,40.016', address: '跑道旁', type: '生活服务' },
                      // Missing location and not found in Web -> filtered out
                      { id: 'B9999', name: '无坐标无法补充', address: '未知' },
                    ],
                  }),
                },
              ],
            },
          })}\n\n`,
        ]);
      }

      throw new Error(`Unexpected RPC method: ${body.method}`);
    },
  });

  const results = await amap.search({ keyword: '补给点', center: [116.39, 40.01], radius: 1200 });
  assert.equal(webCalled, 1);
  assert.deepEqual(results, [
    {
      id: 'B0001',
      name: '奥森南园咖啡',
      point: [116.3915, 40.0145],
      address: '科荟路33号',
      category: '餐饮服务;咖啡厅;咖啡厅',
      source: 'mcp',
    },
    {
      id: 'B0002',
      name: '公园小卖部',
      point: [116.3925, 40.0155],
      address: '林萃路2号',
      category: '购物服务;便利店',
      source: 'mcp',
    },
    {
      id: 'B0003',
      name: '直出坐标饮水点',
      point: [116.393, 40.016],
      address: '跑道旁',
      category: '生活服务',
      source: 'mcp',
    },
  ]);
  assertNoSecretLeak(results, [mcpKey, webKey]);
});

test('search (MCP): empty results and explicit failure handling (never treats error as result)', async () => {
  function createMockMcp(callHandler, tools) {
    return createAmap({
      mcpKey: 'mcp-err-test-key',
      fetchImpl: async (url, init) => {
        assertAllowedFetchCall(url, init);
        const body = JSON.parse(init.body);
        if (body.method === 'initialize') {
          return makeJsonResponse({ jsonrpc: '2.0', id: body.id, result: { protocolVersion: '2025-03-26' } });
        }
        if (body.method === 'notifications/initialized') {
          return makeJsonResponse('', { status: 202 });
        }
        if (body.method === 'tools/list') {
          return makeJsonResponse({
            jsonrpc: '2.0',
            id: body.id,
            result: {
              tools: tools || [{ name: 'maps_around_search' }],
            },
          });
        }
        if (body.method === 'tools/call') {
          return callHandler(body);
        }
        throw new Error('Unexpected method');
      },
    });
  }

  // Empty pois array
  const emptyAmap = createMockMcp((body) =>
    makeJsonResponse({
      jsonrpc: '2.0',
      id: body.id,
      result: { content: [{ type: 'text', text: '{"pois":[]}' }] },
    })
  );
  assert.deepEqual(await emptyAmap.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }), []);

  // Missing coordinates without Web key -> filtered out cleanly to []
  const noCoordsNoWebKey = createMockMcp((body) =>
    makeJsonResponse({
      jsonrpc: '2.0',
      id: body.id,
      result: { content: [{ type: 'text', text: JSON.stringify({ pois: [{ id: 'X1', name: '无坐标POI' }] }) }] },
    })
  );
  assert.deepEqual(
    await noCoordsNoWebKey.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    []
  );

  // isError: true
  const toolErrorAmap = createMockMcp((body) =>
    makeJsonResponse({
      jsonrpc: '2.0',
      id: body.id,
      result: {
        isError: true,
        content: [{ type: 'text', text: 'Upstream failed for key mcp-err-test-key' }],
      },
    })
  );
  await assert.rejects(
    () => toolErrorAmap.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_UPSTREAM_ERROR');
      assertNoSecretLeak(err, ['mcp-err-test-key']);
      return true;
    }
  );

  // Non-JSON error text with isError: false -> must throw, never treat as real result
  const plainErrorTextAmap = createMockMcp((body) =>
    makeJsonResponse({
      jsonrpc: '2.0',
      id: body.id,
      result: {
        isError: false,
        content: [{ type: 'text', text: 'Error: INVALID_USER_KEY mcp-err-test-key' }],
      },
    })
  );
  await assert.rejects(
    () => plainErrorTextAmap.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_UPSTREAM_ERROR');
      assertNoSecretLeak(err, ['mcp-err-test-key']);
      return true;
    }
  );

  // Amap status="0" inside JSON text -> must throw
  const statusZeroAmap = createMockMcp((body) =>
    makeJsonResponse({
      jsonrpc: '2.0',
      id: body.id,
      result: {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ status: '0', info: 'INVALID_USER_KEY', infocode: '10001' }),
          },
        ],
      },
    })
  );
  await assert.rejects(
    () => statusZeroAmap.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    (err) => err.code === 'AMAP_UPSTREAM_ERROR' && /INVALID_USER_KEY/.test(err.message)
  );

  // JSON-RPC error object
  const rpcErrAmap = createMockMcp((body) =>
    makeJsonResponse({
      jsonrpc: '2.0',
      id: body.id,
      error: { code: -32001, message: 'Quota exceeded for mcp-err-test-key' },
    })
  );
  await assert.rejects(
    () => rpcErrAmap.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_UPSTREAM_ERROR');
      assertNoSecretLeak(err, ['mcp-err-test-key']);
      return true;
    }
  );

  // Missing around tool in tools/list
  const noToolAmap = createMockMcp(
    () => makeJsonResponse({}),
    [{ name: 'another_around_action', inputSchema: { type: 'object', properties: { location: { type: 'string' }, radius: { type: 'number' } } } }]
  );
  await assert.rejects(
    () => noToolAmap.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    (err) => err.code === 'AMAP_MCP_TOOL_NOT_FOUND'
  );
});

test('walk (v5/direction/walking): params, cost.duration, step polyline/walk_type dedup, invalid path filtering', async () => {
  const webKey = 'walk-web-key-555';
  const calls = [];

  const amap = createAmap({
    key: webKey,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      calls.push({ url: new URL(url), init });
      return makeJsonResponse({
        status: '1',
        info: 'OK',
        infocode: '10000',
        route: {
          paths: [
            // Valid path 1 with shared boundary point between steps and repeated walk_type
            {
              distance: '1250',
              cost: { duration: '930' },
              steps: [
                {
                  instruction: '沿朝阳路向东步行300米',
                  polyline: '116.40,39.90;116.41,39.90;',
                  navi: { walk_type: '0' },
                },
                {
                  instruction: '通过过街天桥',
                  polyline: '116.41,39.90;116.41,39.91',
                  navi: { walk_type: '4' },
                },
                {
                  instruction: '向北步行至终点',
                  polyline: '116.41,39.91;116.41,39.92',
                  navi: { walk_type: '0' },
                },
              ],
            },
            // Duplicate of path 1 (same polyline) -> should be deduplicated
            {
              distance: '1250',
              cost: { duration: '930' },
              steps: [
                {
                  instruction: '重复路线',
                  polyline: '116.40,39.90;116.41,39.90;116.41,39.91;116.41,39.92',
                  navi: { walk_type: '0' },
                },
              ],
            },
            // Invalid path: zero duration
            {
              distance: '800',
              cost: { duration: '0' },
              steps: [{ instruction: '零耗时', polyline: '116.40,39.90;116.42,39.92', navi: { walk_type: '1' } }],
            },
            // Invalid path: zero distance
            {
              distance: '0',
              cost: { duration: '600' },
              steps: [{ instruction: '零距离', polyline: '116.40,39.90;116.42,39.92', navi: { walk_type: '1' } }],
            },
            // Invalid path: degenerate single-point polyline
            {
              distance: '500',
              cost: { duration: '400' },
              steps: [{ instruction: '单点', polyline: '116.40,39.90;116.40,39.90', navi: { walk_type: '0' } }],
            },
            // Invalid path: corrupted out-of-range polyline point
            {
              distance: '900',
              cost: { duration: '700' },
              steps: [{ instruction: '异常点', polyline: '116.40,39.90;999,999;116.43,39.93', navi: { walk_type: '0' } }],
            },
            // Valid alternative path 2
            {
              distance: '1400',
              cost: { duration: '1050' },
              steps: [
                {
                  instruction: '穿过公园步道',
                  polyline: '116.40,39.90;116.42,39.905',
                  navi: { walk_type: '6' },
                },
                {
                  instruction: '经人行横道到达',
                  polyline: '116.42,39.905;116.41,39.92',
                  navi: { walk_type: '1' },
                },
              ],
            },
          ],
        },
      });
    },
  });

  const routes = await amap.walk({
    from: [116.4, 39.9],
    to: [116.41, 39.92],
  });

  assert.equal(calls.length, 1);
  const reqUrl = calls[0].url;
  assert.equal(`${reqUrl.origin}${reqUrl.pathname}`, 'https://restapi.amap.com/v5/direction/walking');
  assert.equal(reqUrl.searchParams.get('key'), webKey);
  assert.equal(reqUrl.searchParams.get('origin'), '116.4,39.9');
  assert.equal(reqUrl.searchParams.get('destination'), '116.41,39.92');
  assert.equal(reqUrl.searchParams.get('alternative_route'), '3');
  assert.equal(reqUrl.searchParams.get('show_fields'), 'cost,navi,polyline');

  assert.deepEqual(routes, [
    {
      meters: 1250,
      seconds: 930,
      line: [
        [116.4, 39.9],
        [116.41, 39.9],
        [116.41, 39.91],
        [116.41, 39.92],
      ],
      types: [0, 4],
      instruction: '沿朝阳路向东步行300米；通过过街天桥；向北步行至终点',
    },
    {
      meters: 1400,
      seconds: 1050,
      line: [
        [116.4, 39.9],
        [116.42, 39.905],
        [116.41, 39.92],
      ],
      types: [6, 1],
      instruction: '穿过公园步道；经人行横道到达',
    },
  ]);
  assertNoSecretLeak(routes, [webKey]);
});

test('walk: empty paths returns [] and upstream errors throw', async () => {
  const amapEmpty = createAmap({
    key: 'walk-empty-key',
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return makeJsonResponse({ status: '1', info: 'OK', route: { paths: [] } });
    },
  });
  assert.deepEqual(await amapEmpty.walk({ from: [116.4, 39.9], to: [116.41, 39.91] }), []);

  const amapHttpErr = createAmap({
    key: 'walk-err-key',
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return makeJsonResponse('Bad Gateway', { status: 502 });
    },
  });
  await assert.rejects(
    () => amapHttpErr.walk({ from: [116.4, 39.9], to: [116.41, 39.91] }),
    (err) => err.code === 'AMAP_UPSTREAM_ERROR' && err.status === 502
  );
});

test('security: redirect rejected, timeout and AbortSignal enforced, and secrets never leaked', async () => {
  const webSecret = 'sk+web/secret=99&token!1';
  const mcpSecret = 'sk+mcp/secret=88&token!2';

  // 1. Redirect response blocked even if custom fetchImpl ignores redirect: 'error'
  const amapRedirect = createAmap({
    key: webSecret,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return makeJsonResponse('', { status: 302, redirected: true });
    },
  });
  await assert.rejects(
    () => amapRedirect.walk({ from: [116.4, 39.9], to: [116.41, 39.91] }),
    (err) => {
      assert.equal(err.code, 'AMAP_REDIRECT_BLOCKED');
      assertNoSecretLeak(err, [webSecret]);
      return true;
    }
  );

  // 2. Timeout works even if fetchImpl never settles
  const amapTimeout = createAmap({
    key: webSecret,
    timeoutMs: 30,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return new Promise(() => {});
    },
  });
  await assert.rejects(
    () => amapTimeout.search({ keyword: '公园', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_TIMEOUT');
      assertNoSecretLeak(err, [webSecret]);
      return true;
    }
  );

  // 3. External AbortSignal aborts in-flight request
  const ac = new AbortController();
  const amapAbort = createAmap({
    key: webSecret,
    timeoutMs: 5000,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => {
          reject(new Error(`Aborted request to ${url}`));
        });
      });
    },
  });
  const pendingWalk = amapAbort.walk({ from: [116.4, 39.9], to: [116.41, 39.91], signal: ac.signal });
  setTimeout(() => ac.abort(), 15);
  await assert.rejects(
    () => pendingWalk,
    (err) => {
      assert.equal(err.code, 'AMAP_ABORTED');
      assertNoSecretLeak(err, [webSecret]);
      return true;
    }
  );

  // 4. Raw network errors containing full URLs with raw/encoded secrets never leak
  const amapNetworkErrWeb = createAmap({
    key: webSecret,
    fetchImpl: async (url) => {
      throw new Error(`ECONNRESET fetching ${url} with raw ${webSecret}`);
    },
  });
  await assert.rejects(
    () => amapNetworkErrWeb.search({ keyword: '公园', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_NETWORK_ERROR');
      assertNoSecretLeak(err.message, [webSecret]);
      assertNoSecretLeak(err.stack, [webSecret]);
      assertNoSecretLeak(err, [webSecret]);
      return true;
    }
  );

  const amapNetworkErrMcp = createAmap({
    mcpKey: mcpSecret,
    fetchImpl: async (url) => {
      throw new Error(`TLS failure on ${url} raw=${mcpSecret}`);
    },
  });
  await assert.rejects(
    () => amapNetworkErrMcp.search({ keyword: '公园', center: [116.4, 39.9], radius: 500 }),
    (err) => {
      assert.equal(err.code, 'AMAP_NETWORK_ERROR');
      assertNoSecretLeak(err.message, [mcpSecret]);
      assertNoSecretLeak(err.stack, [mcpSecret]);
      assertNoSecretLeak(err, [mcpSecret]);
      return true;
    }
  );

  // 5. Upstream echoing secret into returned fields is redacted (search & walk)
  const amapEcho = createAmap({
    key: webSecret,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      const parsed = new URL(url);
      if (parsed.pathname === '/v5/direction/walking') {
        return makeJsonResponse({
          status: '1',
          info: 'OK',
          route: {
            paths: [
              {
                distance: '300',
                cost: { duration: '240' },
                steps: [
                  {
                    instruction: `沿路步行?key=${webSecret} raw=${webSecret}`,
                    polyline: '116.4,39.9;116.405,39.9',
                    navi: { walk_type: '0' },
                  },
                ],
              },
            ],
          },
        });
      }
      return makeJsonResponse({
        status: '1',
        info: 'OK',
        pois: [
          {
            id: 'E1',
            name: '咖啡店',
            location: '116.4,39.9',
            address: `朝阳路?key=${webSecret}`,
            type: `咖啡厅 ${webSecret}`,
          },
        ],
      });
    },
  });
  const echoResults = await amapEcho.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 });
  assert.equal(echoResults.length, 1);
  assertNoSecretLeak(echoResults, [webSecret]);

  const echoWalk = await amapEcho.walk({ from: [116.4, 39.9], to: [116.405, 39.9] });
  assert.equal(echoWalk.length, 1);
  assertNoSecretLeak(echoWalk, [webSecret]);

  // 6. Pre-aborted AbortSignal rejects immediately without invoking fetch
  let fetchCountOnPreAbort = 0;
  const amapPreAbort = createAmap({
    key: webSecret,
    fetchImpl: async () => {
      fetchCountOnPreAbort += 1;
      return makeJsonResponse({ status: '1', pois: [] });
    },
  });
  await assert.rejects(
    () =>
      amapPreAbort.search({
        keyword: '公园',
        center: [116.4, 39.9],
        radius: 500,
        signal: AbortSignal.abort(),
      }),
    (err) => err.code === 'AMAP_ABORTED'
  );
  assert.equal(fetchCountOnPreAbort, 0);
});

test('search (MCP SSE): text-only SSE fallback and open SSE stream stops upon matching id', async () => {
  const mcpKey = 'mcp-open-sse-key';
  let streamCancelled = false;

  const amap = createAmap({
    mcpKey,
    timeoutMs: 2000,
    fetchImpl: async (url, init) => {
      assertAllowedFetchCall(url, init);
      const body = JSON.parse(init.body);
      if (body.method === 'initialize') {
        // Text-only SSE response (no ReadableStream body)
        return {
          ok: true,
          status: 200,
          redirected: false,
          headers: new Headers({
            'content-type': 'text/event-stream',
            'mcp-session-id': 'open-sse-1',
          }),
          async text() {
            return `event: message\ndata: ${JSON.stringify({
              jsonrpc: '2.0',
              id: body.id,
              result: { protocolVersion: '2025-03-26' },
            })}\n\n`;
          },
        };
      }
      if (body.method === 'notifications/initialized') {
        return makeJsonResponse('', { status: 202 });
      }
      if (body.method === 'tools/list') {
        return makeJsonResponse({
          jsonrpc: '2.0',
          id: body.id,
          result: { tools: [{ name: 'maps_around_search' }] },
        });
      }
      if (body.method === 'tools/call') {
        // Keep-open SSE stream that does NOT close after sending matching response
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  jsonrpc: '2.0',
                  id: body.id,
                  result: {
                    content: {
                      type: 'text',
                      text: JSON.stringify([
                        { id: 'S1', name: '流式咖啡', location: '116.41,39.91', address: '东直门', category: '咖啡' },
                      ]),
                    },
                  },
                })}\n\n`
              )
            );
          },
          cancel() {
            streamCancelled = true;
          },
        });
        return {
          ok: true,
          status: 200,
          redirected: false,
          headers: new Headers({ 'content-type': 'text/event-stream' }),
          body: stream,
        };
      }
      throw new Error('Unexpected method');
    },
  });

  const results = await amap.search({ keyword: '咖啡', center: [116.41, 39.91], radius: 500 });
  assert.equal(streamCancelled, true);
  assert.deepEqual(results, [
    {
      id: 'S1',
      name: '流式咖啡',
      point: [116.41, 39.91],
      address: '东直门',
      category: '咖啡',
      source: 'mcp',
    },
  ]);
});

test('input and config validation: rejects missing keys and invalid coordinates/parameters', async () => {
  const noKeys = createAmap({
    fetchImpl: async () => {
      throw new Error('should not be called');
    },
  });

  await assert.rejects(
    () => noKeys.search({ keyword: '咖啡', center: [116.4, 39.9], radius: 500 }),
    (err) => err.code === 'AMAP_CONFIG_ERROR'
  );
  await assert.rejects(
    () => noKeys.walk({ from: [116.4, 39.9], to: [116.41, 39.91] }),
    (err) => err.code === 'AMAP_CONFIG_ERROR'
  );

  const withKey = createAmap({
    key: 'valid-key',
    fetchImpl: async () => {
      throw new Error('should not be called');
    },
  });

  await assert.rejects(
    () => withKey.search({ keyword: '   ', center: [116.4, 39.9], radius: 500 }),
    (err) => err.code === 'AMAP_INVALID_INPUT'
  );
  await assert.rejects(
    () => withKey.search({ keyword: '咖啡', center: [0, 0], radius: 500 }),
    (err) => err.code === 'AMAP_INVALID_INPUT'
  );
  await assert.rejects(
    () => withKey.search({ keyword: '咖啡', center: [116.4, 39.9], radius: -10 }),
    (err) => err.code === 'AMAP_INVALID_INPUT'
  );
  await assert.rejects(
    () => withKey.walk({ from: '116.4,39.9', to: [116.41, 39.91] }),
    (err) => err.code === 'AMAP_INVALID_INPUT'
  );
  await assert.rejects(
    () => withKey.walk({ from: [116.4, 39.9], to: [200, 39.91] }),
    (err) => err.code === 'AMAP_INVALID_INPUT'
  );
});
