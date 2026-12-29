// Synthetic, loopback-only consumer. Deliberately independent of the simulation server.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { check, Problem, requestPart, specification } from './interop/contracts.js';
import { graphql, loadImpact, retrieve, sdl } from './interop/impact.js';
import { cursor, Notifications, same, verify } from './interop/events.js';

function peer(base, token) {
  let url;
  try { url = new URL(base); } catch { throw new Error('Missing or invalid loopback peer URL'); }
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Use a loopback base URL without credentials, query or fragment');
  }
  if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
  return { url: url.href.replace(/\/+$/, ''), token };
}

function configure(env) {
  const keys = [env.NEXUS_TOKEN, env.BLACKBOX_TOKEN];
  if (env.FOCUS_TOKEN) keys.push(env.FOCUS_TOKEN);
  if (env.NEXUS_HOOK_SECRET !== undefined) keys.push(env.NEXUS_HOOK_SECRET);
  if (keys.some(value => !value || !/^[!-~]{32,4096}$/.test(value)) || new Set(keys).size !== keys.length) {
    throw new Error('Configure distinct random service tokens of at least 32 printable characters');
  }
  const timeout = Number(env.NEXUS_TIMEOUT_MS ?? 4000);
  if (!Number.isInteger(timeout) || timeout < 50 || timeout > 15000) throw new Error('Invalid NEXUS_TIMEOUT_MS');
  if (env.NEXUS_HOOK_KEY_ID !== undefined && !/^[A-Za-z0-9_-]{1,40}$/.test(env.NEXUS_HOOK_KEY_ID)) {
    throw new Error('Invalid NEXUS_HOOK_KEY_ID');
  }
  return {
    focus: peer(env.FOCUS_URL, env.FOCUS_TOKEN),
    blackbox: peer(env.BLACKBOX_URL, env.BLACKBOX_TOKEN),
    timeout, token: env.NEXUS_TOKEN, secret: env.NEXUS_HOOK_SECRET, key: env.NEXUS_HOOK_KEY_ID || 'focus',
  };
}

function trace(header) {
  const match = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(header);
  const valid = match && !/^0+$/.test(match[1]) && !/^0+$/.test(match[2]);
  const id = valid ? match[1] : randomBytes(16).toString('hex');
  return `00-${id}-${randomBytes(8).toString('hex')}-${valid ? match[3] : '00'}`;
}

function json(res, result, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

async function read(req, config, signed = false) {
  const media = req.headers['content-type']?.split(';')[0].trim();
  if (media !== (signed ? 'application/cloudevents+json' : 'application/json')) {
    throw new Problem(415, 'invalid_media_type');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) throw new Problem(413, 'body_too_large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks);
  if (signed) verify(config, req.headers, raw);
  try { return JSON.parse(raw); } catch { throw new Problem(400, 'invalid_json'); }
}

export function createInterop(env) {
  const config = configure(env);
  const spec = specification(sdl);
  const events = new Notifications(env.NEXUS_DB || '.nexus-demo.sqlite');
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    const traceparent = trace(req.headers.traceparent);
    res.setHeader('traceparent', traceparent);
    res.setHeader('Cache-Control', 'private, no-store, no-transform');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const stop = new AbortController();
    res.on('close', () => stop.abort());
    const lookup = part => loadImpact(config, part, traceparent, stop.signal);
    let route;
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      route = req.method + ' ' + url.pathname;
      if (route === 'POST /v1/webhooks/focus') {
        const ack = events.receive(await read(req, config, true));
        return json(res, ack, ack.duplicate ? 200 : 202);
      }
      if (!same(req.headers.authorization, 'Bearer ' + config.token)) {
        res.setHeader('WWW-Authenticate', 'Bearer');
        throw new Problem(401, 'unauthorized');
      }
      const q = url.searchParams;
      if (q.size !== new Set(q.keys()).size) throw new Problem(400, 'duplicate_parameter');
      switch (route) {
        case 'GET /v1/about':
          return json(res, {
            name: 'NEXUS', version: '1.0.0', synthetic: true, simulator: false,
            interfaces: { impact: '/v1/impact', retrieval: '/v1/retrieve', graphql: '/graphql',
              notifications: '/v1/notifications', events: '/v1/events/stream', openapi: '/openapi.json',
              webhook: config.secret ? '/v1/webhooks/focus' : null },
          });
        case 'GET /openapi.json':
          return json(res, spec);
        case 'GET /v1/impact':
          return json(res, await lookup(check(requestPart, Object.fromEntries(q)).part));
        case 'POST /v1/retrieve':
          return json(res, retrieve(await lookup(check(requestPart, await read(req, config)).part)));
        case 'POST /graphql':
          return json(res, await graphql(await read(req, config), lookup));
        case 'GET /v1/notifications':
          return json(res, events.replay(cursor(q.get('after') ?? '0')));
        case 'GET /v1/events/stream':
          return events.stream(res, cursor(req.headers['last-event-id'] ?? q.get('after') ?? '0'));
        default:
          throw new Problem(404, 'not_found');
      }
    } catch (error) {
      if (res.headersSent || res.destroyed) return res.destroy();
      const failure = error instanceof Problem ? error : new Problem(500, 'internal_error');
      const payload = route === 'POST /graphql' ? { errors: [{ message: failure.message }] } : {};
      json(res, { ...payload, error: failure.message }, failure.status);
    }
  });
  server.maxConnections = 64;
  server.once('close', () => events.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3201);
  const server = createInterop(process.env);
  server.listen(port, '127.0.0.1', () => console.log(`NEXUS ready at http://127.0.0.1:${server.address().port}`));
  for (const name of ['SIGTERM', 'SIGINT']) process.once(name, () => {
    server.close();
    server.closeAllConnections();
  });
}
