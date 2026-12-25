'use strict';

const AMAP_MCP_URL = 'https://mcp.amap.com/mcp';
const AMAP_WEB_AROUND_URL = 'https://restapi.amap.com/v5/place/around';
const AMAP_WEB_WALK_URL = 'https://restapi.amap.com/v5/direction/walking';

const ALLOWED_UPSTREAMS = new Set([
  AMAP_MCP_URL,
  AMAP_WEB_AROUND_URL,
  AMAP_WEB_WALK_URL,
]);

const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_SEARCH_RADIUS = 1000;
const MAX_SEARCH_RADIUS = 50000;
const MAX_SEARCH_RESULTS = 8;
const WEB_SEARCH_PAGE_SIZE = 12;
const WEB_ENRICH_PAGE_SIZE = 25;
const MCP_PROTOCOL_VERSION = '2025-03-26';

function isRateLimitSignal(info, infocode, status) {
  if (status === 429) {
    return true;
  }
  const code = String(infocode || '').trim();
  if (['10003', '10004', '10019', '10020', '10021', '10044'].includes(code)) {
    return true;
  }
  return /OVER_LIMIT|EXCEEDED|QPS|RATE.?LIMIT|TOO.?MANY|QUOTA/i.test(String(info || ''));
}

function createAmapError(code, message, extra) {
  const err = new Error(message);
  err.name = 'AmapError';
  err.code = code;
  if (code === 'AMAP_TIMEOUT') {
    err.statusCode = 504;
  }
  if (extra && typeof extra === 'object') {
    if (typeof extra.status === 'number') {
      err.status = extra.status;
    }
    if (typeof extra.statusCode === 'number') {
      err.statusCode = extra.statusCode;
    } else if (extra.status === 429) {
      err.statusCode = 429;
    }
    if (typeof extra.source === 'string') {
      err.source = extra.source;
    }
  }
  return err;
}

function normalizeSecret(value) {
  if (typeof value !== 'string') {
    return '';
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : '';
}

function redactSecretText(text, secrets, options) {
  if (text === null || text === undefined) {
    return '';
  }
  let output = String(text);
  output = output.replace(
    /([?&](?:key|mcpKey|api_?key|token)=)([^&\s'"#]+)/gi,
    '$1[REDACTED]'
  );
  output = output.replace(
    /((?:authorization|x-api-key)\s*[:=]\s*)([^\s,;]+)/gi,
    '$1[REDACTED]'
  );

  const minLen = options && typeof options.minSecretLength === 'number'
    ? options.minSecretLength
    : 1;

  const tokens = new Set();
  for (const raw of secrets) {
    if (!raw || raw.length < minLen) {
      continue;
    }
    tokens.add(raw);
    try {
      const encoded = encodeURIComponent(raw);
      if (encoded && encoded.length >= minLen) {
        tokens.add(encoded);
      }
    } catch {
      // Ignore malformed surrogate sequences.
    }
    try {
      const formEncoded = new URLSearchParams([['k', raw]]).toString().slice(2);
      if (formEncoded && formEncoded.length >= minLen) {
        tokens.add(formEncoded);
      }
    } catch {
      // Ignore malformed sequences.
    }
  }

  const ordered = Array.from(tokens).sort((a, b) => b.length - a.length);
  for (const token of ordered) {
    if (output.includes(token)) {
      output = output.split(token).join('[REDACTED]');
    }
  }

  return output;
}

function cleanText(value, secrets) {
  if (value === null || value === undefined) {
    return '';
  }
  let text = '';
  if (typeof value === 'string') {
    text = value.trim();
  } else if (Array.isArray(value)) {
    text = value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
      .join(' ');
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    text = String(value);
  }
  if (!text) {
    return '';
  }
  if (secrets && secrets.length > 0) {
    return redactSecretText(text, secrets, { minSecretLength: 4 });
  }
  return text;
}

function parseFiniteNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
      return null;
    }
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function validatePoint(lng, lat) {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return null;
  }
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
    return null;
  }
  if (lng === 0 && lat === 0) {
    return null;
  }
  return [lng, lat];
}

function parsePoint(raw) {
  if (Array.isArray(raw)) {
    if (raw.length !== 2) {
      return null;
    }
    const lng = parseFiniteNumber(raw[0]);
    const lat = parseFiniteNumber(raw[1]);
    if (lng === null || lat === null) {
      return null;
    }
    return validatePoint(lng, lat);
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return null;
    }
    const parts = trimmed.split(',');
    if (parts.length !== 2) {
      return null;
    }
    const lng = parseFiniteNumber(parts[0]);
    const lat = parseFiniteNumber(parts[1]);
    if (lng === null || lat === null) {
      return null;
    }
    return validatePoint(lng, lat);
  }

  if (raw && typeof raw === 'object') {
    const lngVal = raw.lng ?? raw.lon ?? raw.longitude;
    const latVal = raw.lat ?? raw.latitude;
    const lng = parseFiniteNumber(lngVal);
    const lat = parseFiniteNumber(latVal);
    if (lng === null || lat === null) {
      return null;
    }
    return validatePoint(lng, lat);
  }

  return null;
}

function isEmptyCoordValue(value) {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim().length === 0;
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return false;
}

function extractPoiPointStatus(raw) {
  if (!raw || typeof raw !== 'object') {
    return { state: 'invalid', point: null };
  }

  for (const field of ['location', 'point', 'coordinate', 'position', 'geo']) {
    if (Object.prototype.hasOwnProperty.call(raw, field) && !isEmptyCoordValue(raw[field])) {
      const point = parsePoint(raw[field]);
      return point ? { state: 'valid', point } : { state: 'invalid', point: null };
    }
  }

  const rawLng = raw.lng ?? raw.lon ?? raw.longitude;
  const rawLat = raw.lat ?? raw.latitude;
  const hasLng = !isEmptyCoordValue(rawLng);
  const hasLat = !isEmptyCoordValue(rawLat);
  if (hasLng || hasLat) {
    const lng = parseFiniteNumber(rawLng);
    const lat = parseFiniteNumber(rawLat);
    const point = lng !== null && lat !== null ? validatePoint(lng, lat) : null;
    return point ? { state: 'valid', point } : { state: 'invalid', point: null };
  }

  return { state: 'missing', point: null };
}

function formatCoord(value) {
  return String(Number(value.toFixed(6)));
}

function formatLocation(point) {
  return `${formatCoord(point[0])},${formatCoord(point[1])}`;
}

function resolveTimeoutMs(perCallTimeoutMs, defaultTimeoutMs) {
  const candidate = perCallTimeoutMs !== undefined ? perCallTimeoutMs : defaultTimeoutMs;
  if (typeof candidate !== 'number' || !Number.isFinite(candidate) || candidate <= 0) {
    throw createAmapError('AMAP_INVALID_INPUT', 'timeoutMs must be a positive finite number');
  }
  return candidate;
}

function createOperationController(externalSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;
  let abortedByCaller = false;
  let settled = false;
  let rejectAbort = null;

  const abortPromise = new Promise((_, reject) => {
    rejectAbort = reject;
  });
  // Prevent unhandled rejection when request completes normally.
  abortPromise.catch(() => {});

  function triggerAbort(isTimeout) {
    if (settled) {
      return;
    }
    settled = true;
    if (isTimeout) {
      timedOut = true;
    } else {
      abortedByCaller = true;
    }
    const err = isTimeout
      ? createAmapError('AMAP_TIMEOUT', `Amap request timed out after ${timeoutMs}ms`)
      : createAmapError('AMAP_ABORTED', 'Amap request aborted');
    if (!controller.signal.aborted) {
      controller.abort(err);
    }
    if (rejectAbort) {
      rejectAbort(err);
    }
  }

  let onExternalAbort = null;
  if (externalSignal) {
    if (typeof externalSignal !== 'object' || typeof externalSignal.aborted !== 'boolean') {
      throw createAmapError('AMAP_INVALID_INPUT', 'signal must be an AbortSignal');
    }
    if (externalSignal.aborted) {
      triggerAbort(false);
    } else if (typeof externalSignal.addEventListener === 'function') {
      onExternalAbort = () => triggerAbort(false);
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = settled ? null : setTimeout(() => triggerAbort(true), timeoutMs);

  function cleanup() {
    settled = true;
    if (timer !== null) {
      clearTimeout(timer);
    }
    if (externalSignal && onExternalAbort && typeof externalSignal.removeEventListener === 'function') {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  function race(promise) {
    if (controller.signal.aborted) {
      return abortPromise;
    }
    return Promise.race([promise, abortPromise]);
  }

  return {
    signal: controller.signal,
    isTimedOut: () => timedOut,
    isCallerAborted: () => abortedByCaller,
    race,
    cleanup,
  };
}

function getHeader(headers, name) {
  if (!headers) {
    return '';
  }
  if (typeof headers.get === 'function') {
    const val = headers.get(name);
    return typeof val === 'string' ? val : '';
  }
  const target = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === target) {
      const val = headers[key];
      return typeof val === 'string' ? val : String(val ?? '');
    }
  }
  return '';
}

function cancelResponseBody(res) {
  if (res && res.body && typeof res.body.cancel === 'function') {
    try {
      const p = res.body.cancel();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Ignore cancel errors.
    }
  }
}

function assertAllowedUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw createAmapError('AMAP_FORBIDDEN_UPSTREAM', 'Blocked invalid upstream URL');
  }
  const base = `${parsed.origin}${parsed.pathname}`;
  if (parsed.protocol !== 'https:' || !ALLOWED_UPSTREAMS.has(base)) {
    throw createAmapError('AMAP_FORBIDDEN_UPSTREAM', 'Blocked disallowed upstream endpoint');
  }
  return parsed.toString();
}

function parseInputTuplePoint(raw) {
  if (!Array.isArray(raw) || raw.length !== 2) {
    return null;
  }
  return parsePoint(raw);
}

function parseJsonRpcMessagesFromSseText(text) {
  const messages = [];
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  let eventName = '';
  let dataLines = [];

  function flushEvent() {
    const currentEvent = eventName.trim().toLowerCase();
    eventName = '';
    if (dataLines.length === 0) {
      return;
    }
    const payload = dataLines.join('\n').trim();
    dataLines = [];
    if (!payload || payload === '[DONE]') {
      return;
    }
    if (currentEvent && currentEvent !== 'message') {
      if (currentEvent === 'error') {
        throw new Error('SSE error event received');
      }
      return;
    }
    const parsed = JSON.parse(payload);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && typeof item === 'object') {
          messages.push(item);
        }
      }
    } else if (parsed && typeof parsed === 'object') {
      messages.push(parsed);
    }
  }

  for (const line of lines) {
    if (line === '') {
      flushEvent();
      continue;
    }
    if (line.startsWith(':')) {
      continue;
    }
    const colonIdx = line.indexOf(':');
    const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
    let value = colonIdx === -1 ? '' : line.slice(colonIdx + 1);
    if (value.startsWith(' ')) {
      value = value.slice(1);
    }
    if (field === 'event') {
      eventName = value;
    } else if (field === 'data') {
      dataLines.push(value);
    }
  }
  flushEvent();

  return messages;
}

function pickJsonRpcMessage(messages, expectedId) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return null;
  }
  if (expectedId !== undefined && expectedId !== null) {
    const exact = messages.find(
      (msg) =>
        msg &&
        typeof msg === 'object' &&
        msg.id === expectedId &&
        (Object.prototype.hasOwnProperty.call(msg, 'result') ||
          Object.prototype.hasOwnProperty.call(msg, 'error'))
    );
    if (exact) {
      return exact;
    }
  }
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (
      msg &&
      typeof msg === 'object' &&
      (Object.prototype.hasOwnProperty.call(msg, 'result') ||
        Object.prototype.hasOwnProperty.call(msg, 'error'))
    ) {
      return msg;
    }
  }
  return null;
}

async function readSseStreamForRpc(res, expectedId, op) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let eventName = '';
  let dataLines = [];
  const collected = [];

  function dispatchBufferedEvent() {
    const currentEvent = eventName.trim().toLowerCase();
    eventName = '';
    if (dataLines.length === 0) {
      return null;
    }
    const payload = dataLines.join('\n').trim();
    dataLines = [];
    if (!payload || payload === '[DONE]') {
      return null;
    }
    if (currentEvent && currentEvent !== 'message') {
      if (currentEvent === 'error') {
        throw new Error('SSE error event received');
      }
      return null;
    }
    const parsed = JSON.parse(payload);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of items) {
      if (item && typeof item === 'object') {
        collected.push(item);
        if (
          expectedId !== undefined &&
          expectedId !== null &&
          item.id === expectedId &&
          (Object.prototype.hasOwnProperty.call(item, 'result') ||
            Object.prototype.hasOwnProperty.call(item, 'error'))
        ) {
          return item;
        }
      }
    }
    return null;
  }

  function processLines(finalFlush) {
    let working = buffer;
    let carryCr = '';
    if (!finalFlush && working.endsWith('\r')) {
      working = working.slice(0, -1);
      carryCr = '\r';
    }
    const normalized = working.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = normalized.split('\n');
    buffer = finalFlush ? '' : `${lines.pop()}${carryCr}`;
    for (const line of lines) {
      if (line === '') {
        const matched = dispatchBufferedEvent();
        if (matched) {
          return matched;
        }
        continue;
      }
      if (line.startsWith(':')) {
        continue;
      }
      const colonIdx = line.indexOf(':');
      const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
      let value = colonIdx === -1 ? '' : line.slice(colonIdx + 1);
      if (value.startsWith(' ')) {
        value = value.slice(1);
      }
      if (field === 'event') {
        eventName = value;
      } else if (field === 'data') {
        dataLines.push(value);
      }
    }
    if (finalFlush) {
      const matched = dispatchBufferedEvent();
      if (matched) {
        return matched;
      }
    }
    return null;
  }

  try {
    while (true) {
      const { value, done } = await op.race(reader.read());
      if (done) {
        buffer += decoder.decode();
        const matched = processLines(true);
        return matched || pickJsonRpcMessage(collected, expectedId);
      }
      buffer += decoder.decode(value, { stream: true });
      const matched = processLines(false);
      if (matched) {
        try {
          await reader.cancel();
        } catch {
          // Ignore stream cancel errors after receiving target response.
        }
        return matched;
      }
    }
  } catch (err) {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel cleanup errors.
    }
    throw err;
  }
}

async function readResponseText(res, op) {
  if (typeof res.text === 'function') {
    return op.race(res.text());
  }
  if (typeof res.json === 'function') {
    const data = await op.race(res.json());
    return JSON.stringify(data);
  }
  return '';
}

function selectAroundTool(tools) {
  if (!Array.isArray(tools)) return null;
  // Only the two verified protocol fixture shapes are accepted. Descriptions cannot grant a capability.
  return tools.find((t) => t?.name === 'maps_around_search')
    || tools.find((t) => t?.name === 'amap_poi_around')
    || null;
}

function schemaPrefersType(schema, targetTypes) {
  if (!schema || typeof schema !== 'object') {
    return false;
  }
  const t = schema.type;
  if (typeof t === 'string') {
    return targetTypes.includes(t);
  }
  if (Array.isArray(t)) {
    return targetTypes.some((typeName) => t.includes(typeName)) && !t.includes('string');
  }
  return false;
}

function buildAroundToolArguments(tool, keyword, center, radiusMeters) {
  const props =
    tool && tool.inputSchema && tool.inputSchema.properties && typeof tool.inputSchema.properties === 'object'
      ? tool.inputSchema.properties
      : null;

  const args = {};
  const locationText = formatLocation(center);

  const keywordAliases = ['keywords', 'keyword', 'query', 'q', 'text'];
  const keywordKey = props
    ? keywordAliases.find((k) => Object.prototype.hasOwnProperty.call(props, k)) || 'keywords'
    : 'keywords';
  args[keywordKey] = keyword;

  const locationAliases = ['location', 'center', 'origin', 'coordinates', 'lnglat'];
  const locationKey = props
    ? locationAliases.find((k) => Object.prototype.hasOwnProperty.call(props, k))
    : 'location';

  if (locationKey) {
    const locSchema = props ? props[locationKey] : null;
    if (schemaPrefersType(locSchema, ['array'])) {
      args[locationKey] = [Number(formatCoord(center[0])), Number(formatCoord(center[1]))];
    } else if (schemaPrefersType(locSchema, ['object'])) {
      args[locationKey] = {
        lng: Number(formatCoord(center[0])),
        lat: Number(formatCoord(center[1])),
      };
    } else {
      args[locationKey] = locationText;
    }
  } else if (props) {
    const lngKey = ['longitude', 'lng', 'lon'].find((k) => Object.prototype.hasOwnProperty.call(props, k));
    const latKey = ['latitude', 'lat'].find((k) => Object.prototype.hasOwnProperty.call(props, k));
    if (lngKey && latKey) {
      args[lngKey] = props[lngKey] && props[lngKey].type === 'string'
        ? formatCoord(center[0])
        : Number(formatCoord(center[0]));
      args[latKey] = props[latKey] && props[latKey].type === 'string'
        ? formatCoord(center[1])
        : Number(formatCoord(center[1]));
    } else {
      args.location = locationText;
    }
  }

  const radiusAliases = ['radius', 'distance', 'range'];
  const radiusKey = props
    ? radiusAliases.find((k) => Object.prototype.hasOwnProperty.call(props, k)) || 'radius'
    : 'radius';
  const radiusSchema = props ? props[radiusKey] : null;
  if (schemaPrefersType(radiusSchema, ['number', 'integer'])) {
    args[radiusKey] = radiusMeters;
  } else {
    args[radiusKey] = String(radiusMeters);
  }

  return args;
}

function tryParseJsonPayload(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: true, empty: true, value: null };
  }
  try {
    return { ok: true, empty: false, value: JSON.parse(trimmed) };
  } catch {
    // Support fenced JSON blocks if an MCP wrapper ever emits them.
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (fenced) {
      try {
        return { ok: true, empty: false, value: JSON.parse(fenced[1]) };
      } catch {
        return { ok: false, empty: false, value: null };
      }
    }
    return { ok: false, empty: false, value: null };
  }
}

function extractRawPoisFromStructuredPayload(payload, secrets) {
  if (payload === null || payload === undefined) {
    return [];
  }
  if (Array.isArray(payload)) {
    return payload;
  }
  if (typeof payload !== 'object') {
    throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP around search returned invalid payload', {
      source: 'mcp',
    });
  }

  if (
    Object.prototype.hasOwnProperty.call(payload, 'status') &&
    String(payload.status) !== '1' &&
    String(payload.status).toLowerCase() !== 'ok' &&
    payload.status !== true
  ) {
    const info = redactSecretText(payload.info || payload.message || 'Upstream status error', secrets);
    const infocode = payload.infocode ? ` (${redactSecretText(payload.infocode, secrets)})` : '';
    const extra = { source: 'mcp' };
    if (isRateLimitSignal(payload.info || payload.message, payload.infocode)) {
      extra.statusCode = 429;
    }
    throw createAmapError('AMAP_UPSTREAM_ERROR', `MCP around search upstream error: ${info}${infocode}`, extra);
  }

  if (payload.error) {
    const detail =
      typeof payload.error === 'string'
        ? payload.error
        : payload.error.message || payload.error.info || 'Upstream error';
    const extra = { source: 'mcp' };
    if (isRateLimitSignal(detail, payload.error.infocode || payload.error.code)) {
      extra.statusCode = 429;
    }
    throw createAmapError(
      'AMAP_UPSTREAM_ERROR',
      `MCP around search upstream error: ${redactSecretText(detail, secrets)}`,
      extra
    );
  }

  if (payload.errcode !== undefined && Number(payload.errcode) !== 0) {
    const detail = redactSecretText(payload.errmsg || payload.message || 'Upstream error', secrets);
    const extra = { source: 'mcp' };
    if (isRateLimitSignal(payload.errmsg || payload.message, payload.errcode)) {
      extra.statusCode = 429;
    }
    throw createAmapError('AMAP_UPSTREAM_ERROR', `MCP around search upstream error: ${detail}`, extra);
  }

  const candidateLists = [
    payload.pois,
    payload.results,
    payload.items,
    payload.list,
    payload.data && payload.data.pois,
    payload.data && payload.data.results,
    payload.data && payload.data.items,
    payload.data && payload.data.list,
    Array.isArray(payload.data) ? payload.data : null,
    payload.result && payload.result.pois,
    payload.result && payload.result.results,
    Array.isArray(payload.result) ? payload.result : null,
  ];

  for (const list of candidateLists) {
    if (Array.isArray(list)) {
      return list;
    }
  }

  if (
    payload.pois === null ||
    payload.pois === '' ||
    (payload.pois === undefined &&
      (Number(payload.count) === 0 ||
        Object.keys(payload).length === 0 ||
        String(payload.status) === '1'))
  ) {
    return [];
  }

  if (payload.name && (payload.id || payload.location || payload.address)) {
    return [payload];
  }

  throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP around search returned unrecognized payload shape', {
    source: 'mcp',
  });
}

function extractPoisFromMcpCallResult(result, secrets) {
  if (!result || typeof result !== 'object') {
    throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP tools/call returned empty result', {
      source: 'mcp',
    });
  }

  if (result.isError === true) {
    const textParts = Array.isArray(result.content)
      ? result.content
          .map((item) => (item && typeof item.text === 'string' ? item.text : ''))
          .filter(Boolean)
      : [];
    const detail = redactSecretText(textParts.join(' ') || 'Tool execution failed', secrets);
    const extra = { source: 'mcp' };
    if (isRateLimitSignal(detail)) {
      extra.statusCode = 429;
    }
    throw createAmapError('AMAP_UPSTREAM_ERROR', `MCP tool error: ${detail}`, extra);
  }

  if (result.structuredContent !== undefined && result.structuredContent !== null) {
    return extractRawPoisFromStructuredPayload(result.structuredContent, secrets);
  }

  const contentList = Array.isArray(result.content)
    ? result.content
    : result.content && typeof result.content === 'object'
      ? [result.content]
      : null;

  if (!contentList) {
    if (Array.isArray(result.pois)) {
      return result.pois;
    }
    throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP tools/call response missing content', {
      source: 'mcp',
    });
  }

  if (contentList.length === 0) {
    return [];
  }

  const pois = [];
  let parsedAny = false;

  for (const item of contentList) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    if (typeof item.text !== 'string') {
      continue;
    }

    const parsed = tryParseJsonPayload(item.text);
    if (parsed.ok) {
      parsedAny = true;
      if (!parsed.empty) {
        const extracted = extractRawPoisFromStructuredPayload(parsed.value, secrets);
        pois.push(...extracted);
      }
      continue;
    }

    const trimmed = item.text.trim();
    if (/^(?:未找到|没有找到|无相关|无结果|no\s+results?|empty)/i.test(trimmed)) {
      parsedAny = true;
      continue;
    }

    throw createAmapError(
      'AMAP_UPSTREAM_ERROR',
      `MCP around search returned non-JSON error/text response: ${redactSecretText(trimmed.slice(0, 160), secrets)}`,
      { source: 'mcp' }
    );
  }

  if (!parsedAny) {
    throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP tools/call content had no parseable text payload', {
      source: 'mcp',
    });
  }

  return pois;
}

function normalizeCandidatePoi(raw, source, secrets) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const name = cleanText(raw.name ?? raw.title, secrets);
  if (!name) {
    return null;
  }

  const id = cleanText(raw.id ?? raw.poi_id ?? raw.poiid, secrets);
  const address = cleanText(raw.address ?? raw.addr, secrets);
  const explicitCategory =
    cleanText(raw.category, secrets) ||
    cleanText(raw.type, secrets) ||
    cleanText(raw.business && raw.business.keytag, secrets);
  const typecode = cleanText(raw.typecode, secrets);
  const category = explicitCategory || typecode;
  const pointStatus = extractPoiPointStatus(raw);

  return {
    id,
    name,
    address,
    category,
    hasDescriptiveCategory: Boolean(explicitCategory),
    pointStatus,
    source,
  };
}

function finalizePoi(candidate) {
  if (!candidate || candidate.pointStatus.state !== 'valid' || !candidate.pointStatus.point) {
    return null;
  }
  const [lng, lat] = candidate.pointStatus.point;
  const id = candidate.id || `poi:${formatCoord(lng)},${formatCoord(lat)}:${candidate.name}`;
  return {
    id,
    name: candidate.name,
    point: [lng, lat],
    address: candidate.address,
    category: candidate.category,
    source: candidate.source,
  };
}

function normalizeMatchKey(text) {
  return String(text || '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function enrichCandidatesWithWebPois(candidates, webPois) {
  const byId = new Map();
  const byNameAddress = new Map();
  const byName = new Map();

  for (const poi of webPois) {
    if (poi.id && !byId.has(poi.id)) {
      byId.set(poi.id, poi);
    }
    const nameKey = normalizeMatchKey(poi.name);
    const addrKey = normalizeMatchKey(poi.address);
    if (nameKey && addrKey) {
      const composite = `${nameKey}|${addrKey}`;
      if (!byNameAddress.has(composite)) {
        byNameAddress.set(composite, poi);
      }
    }
    if (nameKey) {
      if (!byName.has(nameKey)) {
        byName.set(nameKey, poi);
      } else {
        // Mark ambiguous name so we don't attach a wrong coordinate.
        byName.set(nameKey, null);
      }
    }
  }

  for (const candidate of candidates) {
    if (candidate.pointStatus.state !== 'missing') {
      continue;
    }
    let matched = null;
    if (candidate.id && byId.has(candidate.id)) {
      matched = byId.get(candidate.id);
    }
    if (!matched) {
      const nameKey = normalizeMatchKey(candidate.name);
      const addrKey = normalizeMatchKey(candidate.address);
      if (nameKey && addrKey) {
        matched = byNameAddress.get(`${nameKey}|${addrKey}`) || null;
      }
      if (!matched && nameKey) {
        matched = byName.get(nameKey) || null;
      }
    }
    if (matched) {
      candidate.pointStatus = { state: 'valid', point: [matched.point[0], matched.point[1]] };
      if (!candidate.id && matched.id) {
        candidate.id = matched.id;
      }
      if (!candidate.address && matched.address) {
        candidate.address = matched.address;
      }
      if (!candidate.hasDescriptiveCategory && matched.category) {
        candidate.category = matched.category;
        candidate.hasDescriptiveCategory = true;
      }
    }
  }
}

function finalizeSearchResults(candidates) {
  const results = [];
  const seenIds = new Set();

  for (const candidate of candidates) {
    const item = finalizePoi(candidate);
    if (!item) {
      continue;
    }
    if (seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);
    results.push(item);
    if (results.length >= MAX_SEARCH_RESULTS) {
      break;
    }
  }

  return results;
}

function parsePolylinePoints(polylineStr) {
  if (typeof polylineStr !== 'string') {
    return { valid: true, points: [] };
  }
  const trimmed = polylineStr.trim();
  if (!trimmed) {
    return { valid: true, points: [] };
  }
  const points = [];
  const segments = trimmed.split(';');
  for (const seg of segments) {
    if (!seg.trim()) {
      continue;
    }
    const point = parsePoint(seg);
    if (!point) {
      return { valid: false, points: [] };
    }
    const prev = points.length > 0 ? points[points.length - 1] : null;
    if (!prev || prev[0] !== point[0] || prev[1] !== point[1]) {
      points.push(point);
    }
  }
  return { valid: true, points };
}

function extractWalkTypesFromStep(step) {
  const results = [];
  if (!step || typeof step !== 'object') {
    return results;
  }

  function addRawType(rawVal) {
    const num = parseFiniteNumber(rawVal);
    if (num !== null && Number.isInteger(num) && num >= 0) {
      results.push(num);
    }
  }

  if (Array.isArray(step.navi)) {
    for (const entry of step.navi) {
      if (entry && typeof entry === 'object') {
        addRawType(entry.walk_type);
      }
    }
  } else if (step.navi && typeof step.navi === 'object') {
    addRawType(step.navi.walk_type);
  }

  if (results.length === 0 && Object.prototype.hasOwnProperty.call(step, 'walk_type')) {
    addRawType(step.walk_type);
  }

  return results;
}

function parsePositiveNumberField(raw) {
  const num = parseFiniteNumber(raw);
  return num !== null && num > 0 ? num : null;
}

function normalizeWalkPath(path, secrets) {
  if (!path || typeof path !== 'object') {
    return null;
  }

  const steps = Array.isArray(path.steps) ? path.steps : [];

  let meters = null;
  if (path.distance !== undefined && path.distance !== null && path.distance !== '') {
    meters = parsePositiveNumberField(path.distance);
  } else if (steps.length > 0) {
    let sum = 0;
    let count = 0;
    for (const step of steps) {
      if (!step || typeof step !== 'object') {
        continue;
      }
      const d = parseFiniteNumber(step.step_distance ?? step.distance);
      if (d !== null && d >= 0) {
        sum += d;
        count += 1;
      }
    }
    if (count > 0 && sum > 0) {
      meters = sum;
    }
  }

  if (meters === null) {
    return null;
  }

  let seconds = null;
  const costDuration = path.cost && typeof path.cost === 'object' ? path.cost.duration : undefined;
  if (costDuration !== undefined && costDuration !== null && costDuration !== '') {
    seconds = parsePositiveNumberField(costDuration);
  } else if (path.duration !== undefined && path.duration !== null && path.duration !== '') {
    seconds = parsePositiveNumberField(path.duration);
  } else if (steps.length > 0) {
    let sum = 0;
    let count = 0;
    for (const step of steps) {
      if (!step || typeof step !== 'object') {
        continue;
      }
      const stepDuration =
        step.cost && typeof step.cost === 'object' ? step.cost.duration : step.duration;
      const d = parseFiniteNumber(stepDuration);
      if (d !== null && d >= 0) {
        sum += d;
        count += 1;
      }
    }
    if (count > 0 && sum > 0) {
      seconds = sum;
    }
  }

  if (seconds === null) {
    return null;
  }

  const line = [];
  const types = [];
  const seenTypes = new Set();
  const instructions = [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') {
      continue;
    }
    const parsedPolyline = parsePolylinePoints(step.polyline);
    if (!parsedPolyline.valid) {
      return null;
    }
    for (const point of parsedPolyline.points) {
      const prev = line.length > 0 ? line[line.length - 1] : null;
      if (!prev || prev[0] !== point[0] || prev[1] !== point[1]) {
        line.push(point);
      }
    }

    const stepTypes = extractWalkTypesFromStep(step);
    for (const walkType of stepTypes) {
      if (!seenTypes.has(walkType)) {
        seenTypes.add(walkType);
        types.push(walkType);
      }
    }

    const stepInstruction = cleanText(step.instruction, secrets);
    if (stepInstruction && instructions[instructions.length - 1] !== stepInstruction) {
      instructions.push(stepInstruction);
    }
  }

  if (line.length < 2 && typeof path.polyline === 'string') {
    const fallbackPolyline = parsePolylinePoints(path.polyline);
    if (!fallbackPolyline.valid) {
      return null;
    }
    for (const point of fallbackPolyline.points) {
      const prev = line.length > 0 ? line[line.length - 1] : null;
      if (!prev || prev[0] !== point[0] || prev[1] !== point[1]) {
        line.push(point);
      }
    }
  }

  if (line.length < 2) {
    return null;
  }

  const instruction =
    instructions.length > 0 ? instructions.join('；') : cleanText(path.instruction, secrets);

  return {
    meters,
    seconds,
    line,
    types,
    instruction,
  };
}

function createAmap(options = {}) {
  if (options === null || typeof options !== 'object') {
    throw createAmapError('AMAP_INVALID_INPUT', 'createAmap options must be an object');
  }

  const key = normalizeSecret(options.key);
  const mcpKey = normalizeSecret(options.mcpKey);
  const fetchImpl = options.fetchImpl === undefined ? globalThis.fetch : options.fetchImpl;
  const defaultTimeoutMs =
    options.timeoutMs === undefined ? DEFAULT_TIMEOUT_MS : resolveTimeoutMs(options.timeoutMs, DEFAULT_TIMEOUT_MS);

  if (typeof fetchImpl !== 'function') {
    throw createAmapError('AMAP_CONFIG_ERROR', 'fetchImpl must be a function');
  }

  const secrets = [];
  if (key) {
    secrets.push(key);
  }
  if (mcpKey) {
    secrets.push(mcpKey);
  }

  let mcpSession = null;
  let mcpInitPromise = null;
  let rpcIdCounter = 0;

  function nextRpcId() {
    rpcIdCounter += 1;
    return rpcIdCounter;
  }

  function sanitizeThrownError(err, fallbackCode, fallbackMessage, source) {
    if (err && err.name === 'AmapError') {
      return err;
    }
    const rawMsg = err && typeof err.message === 'string' ? err.message : String(err || '');
    const cleaned = redactSecretText(rawMsg, secrets);
    const message = cleaned ? `${fallbackMessage}: ${cleaned}` : fallbackMessage;
    return createAmapError(fallbackCode, message, { source });
  }

  async function guardedFetch(rawUrl, init, op, source) {
    const safeUrl = assertAllowedUrl(rawUrl);
    if (op.signal.aborted) {
      if (op.isTimedOut()) {
        throw createAmapError('AMAP_TIMEOUT', 'Amap request timed out', { source });
      }
      throw createAmapError('AMAP_ABORTED', 'Amap request aborted', { source });
    }
    const fetchInit = Object.assign({}, init, {
      redirect: 'error',
      signal: op.signal,
    });

    let res;
    try {
      res = await op.race(Promise.resolve().then(() => fetchImpl(safeUrl, fetchInit)));
    } catch (err) {
      if (op.isTimedOut()) {
        throw createAmapError('AMAP_TIMEOUT', 'Amap request timed out', { source });
      }
      if (op.isCallerAborted()) {
        throw createAmapError('AMAP_ABORTED', 'Amap request aborted', { source });
      }
      throw sanitizeThrownError(err, 'AMAP_NETWORK_ERROR', 'Amap upstream request failed', source);
    }

    if (!res || typeof res !== 'object') {
      throw createAmapError('AMAP_UPSTREAM_ERROR', 'Amap upstream returned invalid response object', {
        source,
      });
    }

    const status = typeof res.status === 'number' ? res.status : res.ok ? 200 : 500;
    if (res.redirected === true || (status >= 300 && status < 400)) {
      cancelResponseBody(res);
      throw createAmapError('AMAP_REDIRECT_BLOCKED', 'Amap upstream redirect rejected', {
        status,
        source,
      });
    }

    return res;
  }

  async function callWebJson(url, op, operationName) {
    const res = await guardedFetch(
      url,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      },
      op,
      'web'
    );

    const status = typeof res.status === 'number' ? res.status : res.ok ? 200 : 500;
    if (!res.ok) {
      cancelResponseBody(res);
      throw createAmapError(
        'AMAP_UPSTREAM_ERROR',
        `Amap Web ${operationName} failed with HTTP ${status}`,
        { status, source: 'web' }
      );
    }

    let rawText;
    try {
      rawText = await readResponseText(res, op);
    } catch (err) {
      if (op.isTimedOut()) {
        throw createAmapError('AMAP_TIMEOUT', `Amap Web ${operationName} timed out`, {
          source: 'web',
        });
      }
      if (op.isCallerAborted()) {
        throw createAmapError('AMAP_ABORTED', `Amap Web ${operationName} aborted`, {
          source: 'web',
        });
      }
      throw sanitizeThrownError(
        err,
        'AMAP_UPSTREAM_ERROR',
        `Failed to read Amap Web ${operationName} response`,
        'web'
      );
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw createAmapError(
        'AMAP_UPSTREAM_ERROR',
        `Amap Web ${operationName} returned invalid JSON`,
        { source: 'web' }
      );
    }

    if (!data || typeof data !== 'object') {
      throw createAmapError(
        'AMAP_UPSTREAM_ERROR',
        `Amap Web ${operationName} returned unexpected response`,
        { source: 'web' }
      );
    }

    if (String(data.status) !== '1') {
      const info = redactSecretText(data.info || 'Unknown upstream error', secrets);
      const infocode = data.infocode ? ` (${redactSecretText(data.infocode, secrets)})` : '';
      const extra = { source: 'web' };
      if (isRateLimitSignal(data.info, data.infocode)) {
        extra.statusCode = 429;
      }
      throw createAmapError(
        'AMAP_UPSTREAM_ERROR',
        `Amap Web ${operationName} error: ${info}${infocode}`,
        extra
      );
    }

    return data;
  }

  async function fetchWebAround({ keyword, center, radiusMeters, pageSize, op }) {
    if (!key) {
      throw createAmapError('AMAP_CONFIG_ERROR', 'Amap Web key is required for around search', {
        source: 'web',
      });
    }

    const url = new URL(AMAP_WEB_AROUND_URL);
    url.searchParams.set('key', key);
    url.searchParams.set('keywords', keyword);
    url.searchParams.set('location', formatLocation(center));
    url.searchParams.set('radius', String(radiusMeters));
    url.searchParams.set('page_size', String(pageSize));
    url.searchParams.set('show_fields', 'business');

    const data = await callWebJson(url.toString(), op, 'around search');

    if (data.pois === undefined || data.pois === null) {
      return [];
    }
    if (!Array.isArray(data.pois)) {
      throw createAmapError('AMAP_UPSTREAM_ERROR', 'Amap Web around search returned invalid pois list', {
        source: 'web',
      });
    }

    const candidates = [];
    for (const rawPoi of data.pois) {
      const candidate = normalizeCandidatePoi(rawPoi, 'web', secrets);
      if (candidate) {
        candidates.push(candidate);
      }
    }
    return candidates;
  }

  async function sendMcpRpc(body, sessionState, op, isNotification) {
    const url = new URL(AMAP_MCP_URL);
    url.searchParams.set('key', mcpKey);

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    };
    if (sessionState && sessionState.sessionId) {
      headers['Mcp-Session-Id'] = sessionState.sessionId;
    }
    if (sessionState && sessionState.protocolVersion) {
      headers['MCP-Protocol-Version'] = sessionState.protocolVersion;
    }

    const res = await guardedFetch(
      url.toString(),
      {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      },
      op,
      'mcp'
    );

    const returnedSessionId = getHeader(res.headers, 'mcp-session-id').trim();
    if (sessionState && returnedSessionId) {
      sessionState.sessionId = returnedSessionId;
    }

    const status = typeof res.status === 'number' ? res.status : res.ok ? 200 : 500;
    if (isNotification) {
      cancelResponseBody(res);
      if (res.ok || status === 202 || status === 204 || status === 400 || status === 404 || status === 405) {
        return { status, message: null };
      }
      throw createAmapError('AMAP_UPSTREAM_ERROR', `MCP notification failed with HTTP ${status}`, {
        status,
        source: 'mcp',
      });
    }

    if (!res.ok) {
      cancelResponseBody(res);
      throw createAmapError('AMAP_UPSTREAM_ERROR', `MCP request failed with HTTP ${status}`, {
        status,
        source: 'mcp',
      });
    }

    const contentType = getHeader(res.headers, 'content-type').toLowerCase();
    const isSse = contentType.includes('text/event-stream');

    let rpcMessage = null;
    try {
      if (isSse && res.body && typeof res.body.getReader === 'function') {
        rpcMessage = await readSseStreamForRpc(res, body.id, op);
      } else {
        const rawText = await readResponseText(res, op);
        const trimmed = rawText.trim();
        if (!trimmed) {
          throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP server returned empty response body', {
            source: 'mcp',
          });
        }
        if (isSse || /^(?:event:|data:|:)/m.test(trimmed)) {
          const messages = parseJsonRpcMessagesFromSseText(rawText);
          rpcMessage = pickJsonRpcMessage(messages, body.id);
        } else {
          const parsed = JSON.parse(trimmed);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          rpcMessage = pickJsonRpcMessage(list, body.id);
        }
      }
    } catch (err) {
      if (op.isTimedOut()) {
        throw createAmapError('AMAP_TIMEOUT', 'MCP request timed out', { source: 'mcp' });
      }
      if (op.isCallerAborted()) {
        throw createAmapError('AMAP_ABORTED', 'MCP request aborted', { source: 'mcp' });
      }
      if (err && err.name === 'AmapError') {
        throw err;
      }
      throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP server returned malformed JSON/SSE payload', {
        source: 'mcp',
      });
    }

    if (!rpcMessage || typeof rpcMessage !== 'object') {
      throw createAmapError('AMAP_UPSTREAM_ERROR', 'MCP server returned no JSON-RPC response message', {
        source: 'mcp',
      });
    }

    if (rpcMessage.error) {
      const errDetail =
        typeof rpcMessage.error === 'string'
          ? rpcMessage.error
          : rpcMessage.error.message || 'JSON-RPC error';
      const errCode =
        typeof rpcMessage.error === 'object' && rpcMessage.error.code !== undefined
          ? ` (${rpcMessage.error.code})`
          : '';
      const extra = { source: 'mcp' };
      if (isRateLimitSignal(errDetail, typeof rpcMessage.error === 'object' ? rpcMessage.error.code : '')) {
        extra.statusCode = 429;
      }
      throw createAmapError(
        'AMAP_UPSTREAM_ERROR',
        `MCP JSON-RPC error: ${redactSecretText(errDetail, secrets)}${errCode}`,
        extra
      );
    }

    return { status, message: rpcMessage };
  }

  async function initializeMcpSession(op) {
    const state = {
      sessionId: '',
      protocolVersion: '',
      aroundTool: null,
    };

    const initResp = await sendMcpRpc(
      {
        jsonrpc: '2.0',
        id: nextRpcId(),
        method: 'initialize',
        params: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: {
            name: 'monkee-amap-adapter',
            version: '1.0.0',
          },
        },
      },
      state,
      op,
      false
    );

    const negotiatedVersion =
      initResp.message &&
      initResp.message.result &&
      typeof initResp.message.result.protocolVersion === 'string'
        ? initResp.message.result.protocolVersion.trim()
        : '';
    if (negotiatedVersion) {
      state.protocolVersion = negotiatedVersion;
    }

    await sendMcpRpc(
      {
        jsonrpc: '2.0',
        method: 'notifications/initialized',
      },
      state,
      op,
      true
    );

    const listResp = await sendMcpRpc(
      {
        jsonrpc: '2.0',
        id: nextRpcId(),
        method: 'tools/list',
        params: {},
      },
      state,
      op,
      false
    );

    const tools =
      listResp.message && listResp.message.result && Array.isArray(listResp.message.result.tools)
        ? listResp.message.result.tools
        : [];
    const aroundTool = selectAroundTool(tools);
    if (!aroundTool) {
      throw createAmapError(
        'AMAP_MCP_TOOL_NOT_FOUND',
        'MCP server did not expose a supported around-search tool',
        { source: 'mcp' }
      );
    }

    state.aroundTool = aroundTool;
    mcpSession = state;
    return state;
  }

  async function acquireMcpSession(op) {
    if (mcpSession) {
      return { session: mcpSession, reused: true };
    }
    if (!mcpInitPromise) {
      const initOp = createOperationController(null, defaultTimeoutMs);
      mcpInitPromise = initializeMcpSession(initOp).finally(() => {
        initOp.cleanup();
        mcpInitPromise = null;
      });
      mcpInitPromise.catch(() => {});
    }
    const session = await op.race(mcpInitPromise);
    return { session, reused: false };
  }

  async function searchViaMcp({ keyword, center, radiusMeters, op }) {
    let { session, reused: reusedSession } = await acquireMcpSession(op);

    async function invokeAroundTool(activeSession) {
      const toolArgs = buildAroundToolArguments(
        activeSession.aroundTool,
        keyword,
        center,
        radiusMeters
      );
      const callResp = await sendMcpRpc(
        {
          jsonrpc: '2.0',
          id: nextRpcId(),
          method: 'tools/call',
          params: {
            name: activeSession.aroundTool.name,
            arguments: toolArgs,
          },
        },
        activeSession,
        op,
        false
      );
      return callResp.message.result;
    }

    let callResult;
    try {
      callResult = await invokeAroundTool(session);
    } catch (err) {
      if (reusedSession && err && err.name === 'AmapError' && err.status === 404) {
        if (mcpSession === session) {
          mcpSession = null;
        }
        ({ session } = await acquireMcpSession(op));
        callResult = await invokeAroundTool(session);
      } else {
        throw err;
      }
    }

    const rawPois = extractPoisFromMcpCallResult(callResult, secrets);
    const candidates = [];
    for (const rawPoi of rawPois) {
      const candidate = normalizeCandidatePoi(rawPoi, 'mcp', secrets);
      if (candidate) {
        candidates.push(candidate);
      }
    }

    let validBeforeMissing = 0;
    let hasMissingNeeded = false;
    for (const candidate of candidates) {
      if (candidate.pointStatus.state === 'valid') {
        validBeforeMissing += 1;
        if (validBeforeMissing >= MAX_SEARCH_RESULTS) {
          break;
        }
      } else if (candidate.pointStatus.state === 'missing') {
        hasMissingNeeded = true;
      }
    }

    if (hasMissingNeeded && key) {
      try {
        const webCandidates = await fetchWebAround({
          keyword,
          center,
          radiusMeters,
          pageSize: WEB_ENRICH_PAGE_SIZE,
          op,
        });
        const validWebPois = [];
        for (const webCandidate of webCandidates) {
          const item = finalizePoi(webCandidate);
          if (item) {
            validWebPois.push(item);
          }
        }
        enrichCandidatesWithWebPois(candidates, validWebPois);
      } catch (err) {
        if (op.isTimedOut() || op.isCallerAborted()) {
          throw err;
        }
        if (validBeforeMissing === 0) {
          throw err;
        }
      }
    }

    return finalizeSearchResults(candidates);
  }

  async function search(params = {}) {
    if (!params || typeof params !== 'object') {
      throw createAmapError('AMAP_INVALID_INPUT', 'search requires an options object');
    }

    const keyword = typeof params.keyword === 'string' ? params.keyword.trim() : '';
    if (!keyword) {
      throw createAmapError('AMAP_INVALID_INPUT', 'search requires a non-empty keyword');
    }

    const center = parseInputTuplePoint(params.center);
    if (!center) {
      throw createAmapError('AMAP_INVALID_INPUT', 'search requires a valid center [lng, lat]');
    }

    let radiusMeters = DEFAULT_SEARCH_RADIUS;
    if (params.radius !== undefined && params.radius !== null) {
      const parsedRadius = parseFiniteNumber(params.radius);
      if (parsedRadius === null || parsedRadius <= 0) {
        throw createAmapError('AMAP_INVALID_INPUT', 'search radius must be a positive number');
      }
      radiusMeters = Math.min(MAX_SEARCH_RADIUS, Math.max(1, Math.round(parsedRadius)));
    }

    const timeoutMs = resolveTimeoutMs(params.timeoutMs, defaultTimeoutMs);
    const op = createOperationController(params.signal, timeoutMs);

    try {
      if (mcpKey) {
        return await searchViaMcp({ keyword, center, radiusMeters, op });
      }
      const webCandidates = await fetchWebAround({
        keyword,
        center,
        radiusMeters,
        pageSize: WEB_SEARCH_PAGE_SIZE,
        op,
      });
      return finalizeSearchResults(webCandidates);
    } finally {
      op.cleanup();
    }
  }

  async function walk(params = {}) {
    if (!params || typeof params !== 'object') {
      throw createAmapError('AMAP_INVALID_INPUT', 'walk requires an options object');
    }

    if (!key) {
      throw createAmapError('AMAP_CONFIG_ERROR', 'Amap Web key is required for walk', {
        source: 'web',
      });
    }

    const from = parseInputTuplePoint(params.from);
    if (!from) {
      throw createAmapError('AMAP_INVALID_INPUT', 'walk requires a valid from [lng, lat]');
    }

    const to = parseInputTuplePoint(params.to);
    if (!to) {
      throw createAmapError('AMAP_INVALID_INPUT', 'walk requires a valid to [lng, lat]');
    }

    const timeoutMs = resolveTimeoutMs(params.timeoutMs, defaultTimeoutMs);
    const op = createOperationController(params.signal, timeoutMs);

    try {
      const url = new URL(AMAP_WEB_WALK_URL);
      url.searchParams.set('key', key);
      url.searchParams.set('origin', formatLocation(from));
      url.searchParams.set('destination', formatLocation(to));
      url.searchParams.set('alternative_route', '3');
      url.searchParams.set('show_fields', 'cost,navi,polyline');

      const data = await callWebJson(url.toString(), op, 'walking direction');
      const rawPaths = data.route && data.route.paths;
      if (rawPaths === undefined || rawPaths === null) {
        return [];
      }
      if (!Array.isArray(rawPaths)) {
        throw createAmapError(
          'AMAP_UPSTREAM_ERROR',
          'Amap Web walking direction returned invalid paths list',
          { source: 'web' }
        );
      }

      const routes = [];
      const seenRouteLines = new Set();

      for (const rawPath of rawPaths) {
        const route = normalizeWalkPath(rawPath, secrets);
        if (!route) {
          continue;
        }
        const signature = route.line
          .map(([lng, lat]) => `${formatCoord(lng)},${formatCoord(lat)}`)
          .join(';');
        if (seenRouteLines.has(signature)) {
          continue;
        }
        seenRouteLines.add(signature);
        routes.push(route);
      }

      return routes;
    } finally {
      op.cleanup();
    }
  }

  return { search, walk };
}

module.exports = { createAmap };
