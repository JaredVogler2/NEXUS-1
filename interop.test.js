import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createInterop } from './interop.js';
import { Notifications } from './interop/events.js';

const config = {
  NEXUS_TOKEN: 'n'.repeat(32), BLACKBOX_TOKEN: 'b'.repeat(32), FOCUS_TOKEN: 'f'.repeat(32),
  NEXUS_HOOK_SECRET: 's'.repeat(32), NEXUS_DB: ':memory:',
  FOCUS_URL: 'http://127.0.0.1:1234', BLACKBOX_URL: 'http://127.0.0.1:5678',
};
const plan = { plan_id: 'demo-plan', shift_id: 'shift-1', revision: 2,
  as_of: '2026-06-21T08:00-04:00', draft: false };
const impact = { data: { id: 'part:ET-1043', way: 'holds_up', jobs: 2, blocked: 1,
  aircraft: [{ id: 'aircraft:L1', label: 'Line 0001', jobs: 2 }],
  list: [{ id: 'job:L1-3', note: 'strip this' }], truncated: true }, meta: plan };
const truth = { id: 'work.open_jobs', status: 'published_demo',
  definition: 'Count jobs with status open.', version: '1.0.0', measure: 'strip this' };
const change = { specversion: '1.0', source: 'urn:uuid:5e313db0-c421-52b3-a97f-01af51ddefcb',
  id: 'demo-1', type: 'focus.fgi.blocked.v1', time: '2026-06-21T00:00:00+00:00',
  subject: 'job:L1-0', datacontenttype: 'application/json',
  data: { ...plan, site: 'DEMO', aircraft: 'L1', job_key: 'L1-0', team: 'T1', note: 'strip this' } };
const headers = { authorization: 'Bearer ' + config.NEXUS_TOKEN };
const traceparent = '00-' + '1'.repeat(32) + '-' + '2'.repeat(16) + '-01';
const post = body => ({ method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function listen(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  });
  return 'http://127.0.0.1:' + server.address().port;
}

async function peers(t, extra = {}) {
  const calls = [];
  const reply = { focus: structuredClone(impact), blackbox: structuredClone(truth) };
  const url = await listen(t, createServer((req, res) => {
    calls.push({ path: req.url, headers: req.headers });
    const source = req.url.startsWith('/mock/api/') ? 'focus' : 'blackbox';
    if (reply[source] === null) return;
    if (reply[source] === 'redirect') {
      res.writeHead(302, { location: '/unexpected' });
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reply[source]));
  }));
  const base = await listen(t, createInterop({ ...config, FOCUS_URL: url + '/mock/', BLACKBOX_URL: url, ...extra }));
  return { base, calls, reply };
}

test('fail closed on missing credentials or non-local peers', () => {
  for (const change of [{ NEXUS_TOKEN: '' }, { BLACKBOX_TOKEN: config.FOCUS_TOKEN },
    { FOCUS_URL: 'https://example.test' }, { NEXUS_HOOK_SECRET: 'short' }]) {
    assert.throws(() => createInterop({ ...config, ...change }));
  }
});

test('discovery, caller identity, live source paths and isolated credentials', async t => {
  const { base, calls } = await peers(t);
  assert.equal((await fetch(base + '/v1/about')).status, 401);
  assert.equal((await fetch(base + '/v1/impact?part=ET-1043', { headers: { authorization: 'Bearer wrong' } })).status, 401);
  assert.equal((await fetch(base + '/v1/impact?part=../secrets', { headers })).status, 400);
  const spec = await (await fetch(base + '/openapi.json', { headers })).json();
  assert.equal(spec.openapi, '3.1.0');
  assert.ok(spec.paths['/v1/retrieve'].post.responses['200']);
  assert.equal(calls.length, 0);
  const response = await fetch(base + '/v1/impact?part=ET-1043', { headers: { ...headers, traceparent } });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.part, impact.data.id);
  assert.equal(data.jobs, 2);
  assert.equal(data.revision, plan.revision);
  assert.equal(data.truth.id, truth.id);
  assert.deepEqual(data.job_ids, ['job:L1-3']);
  assert.equal(data.truncated, true);
  assert.ok(!JSON.stringify(data).includes('strip this'));
  assert.equal(calls.length, 2);
  for (const { path, headers } of calls) {
    const focus = path.startsWith('/mock/');
    assert.equal(path, focus ? '/mock/api/v1/graph/trace?id=part%3AET-1043&way=holds_up' : '/v1/truths/work.open_jobs');
    assert.equal(headers.authorization, 'Bearer ' + (focus ? config.FOCUS_TOKEN : config.BLACKBOX_TOKEN));
    assert.equal(headers.traceparent, response.headers.get('traceparent'));
    assert.equal(headers.traceparent.split('-')[1], traceparent.split('-')[1]);
    assert.notEqual(headers.traceparent, traceparent);
  }
});

test('GraphQL and retrieval agree with the same plan, without names or inventions', async t => {
  const { base, calls } = await peers(t, { FOCUS_TOKEN: undefined });
  const query = 'query Trace($part:String!){ impact(part:$part){ part jobs aircraft{id} truth{id version} revision } }';
  const gql = await (await fetch(base + '/graphql', post({ query, variables: { part: 'part:ET-1043' } }))).json();
  const found = await (await fetch(base + '/v1/retrieve', post({ part: 'ET-1043' }))).json();
  assert.equal(calls.find(c => c.path.includes('trace')).headers.authorization, undefined);
  assert.equal(gql.data.impact.revision, found.evidence.revision);
  assert.equal(gql.data.impact.jobs, found.evidence.jobs);
  assert.equal(found.graph.root, 'FOCUS:part:ET-1043');
  assert.ok(found.graph.edges.some(e => e.to === 'FOCUS:aircraft:L1'));
  assert.deepEqual(found.citations.map(x => x.source), ['FOCUS', 'BLACKBOX']);
  assert.ok(found.caveats.some(x => x.includes('incomplete')));
  for (const query of ['mutation { apply }', '{ __schema { types {name} } }',
    '{ impact(part:"a"){secret} }', '{a: impact(part:"a"){jobs} b: impact(part:"b"){jobs}}',
    'query { ...Loop } fragment Loop on Query { ...Loop }']) {
    assert.equal((await fetch(base + '/graphql', post({ query }))).status, 400);
  }
  assert.equal(calls.length, 4);
});

test('downstream errors, conflicts and deadlines fail without fallback', async t => {
  const { base, reply, calls } = await peers(t, { NEXUS_TIMEOUT_MS: '500' });
  const read = () => fetch(base + '/v1/impact?part=ET-1043', { headers });
  reply.blackbox.status = 'draft';
  assert.equal((await read()).status, 502);
  reply.blackbox.status = 'published';
  reply.focus.meta.stale = true;
  assert.equal((await read()).status, 409);
  reply.focus.meta.stale = false;
  reply.focus.data.id = 'part:OTHER';
  assert.equal((await read()).status, 502);
  reply.focus = 'redirect';
  assert.equal((await read()).status, 502);
  assert.ok(!calls.some(c => c.path === '/unexpected'));
  reply.focus = null;
  assert.equal((await read()).status, 504);
});

function sign(event, timestamp = String(Math.floor(Date.now() / 1000))) {
  const body = JSON.stringify(event);
  const signature = createHmac('sha256', config.NEXUS_HOOK_SECRET).update(timestamp + '.' + body).digest('hex');
  return { method: 'POST', body, headers: { 'Content-Type': 'application/cloudevents+json',
    'X-Focus-Key': 'focus', 'X-Focus-Timestamp': timestamp, 'X-Focus-Signature': 'sha256=' + signature } };
}

test('signed events deduplicate under concurrency, preserve order and resume via SSE', async t => {
  const { base } = await peers(t);
  const hook = init => fetch(base + '/v1/webhooks/focus', init);
  assert.equal((await hook({ ...sign(change), body: JSON.stringify({ ...change, id: 'wrong' }) })).status, 401);
  assert.equal((await hook(sign(change, '1000000000'))).status, 401);
  assert.equal((await hook(sign({ ...change, subject: 'job:other' }))).status, 400);
  const replies = await Promise.all(Array.from({ length: 6 }, () => hook(sign(change))));
  assert.equal(replies.filter(r => r.status === 202).length, 1);
  assert.equal(replies.filter(r => r.status === 200).length, 5);
  assert.equal((await hook(sign({ ...change, type: 'focus.fgi.done.v1' }))).status, 409);
  assert.equal((await hook(sign({ ...change, id: 'demo-2' }))).status, 202);
  const replay = await (await fetch(base + '/v1/notifications?after=0', { headers })).json();
  assert.deepEqual(replay.events.map(x => x.cursor), [1, 2]);
  assert.ok(!JSON.stringify(replay).includes('strip this'));
  assert.equal((await fetch(base + '/v1/notifications?after=3', { headers })).status, 409);
  const stream = await fetch(base + '/v1/events/stream', { headers: { ...headers, 'Last-Event-ID': '1' },
    signal: AbortSignal.timeout(3000) });
  let text = '';
  for await (const chunk of stream.body) {
    text += Buffer.from(chunk).toString();
    if (text.includes('demo-2')) break;
  }
  assert.match(text, /id: 2/);
  assert.doesNotMatch(text, /demo-1/);
});

test('SQLite receipts survive restart and paginate', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'nexus-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'events.sqlite');
  const before = new Notifications(file);
  try {
    for (let n = 0; n < 51; n++) before.receive({ ...change, id: String(n) });
  } finally { before.close(); }
  const after = new Notifications(file);
  try {
    assert.deepEqual(after.receive({ ...change, id: '0' }), { cursor: 1, duplicate: true });
    const first = after.replay(0);
    assert.ok(first.more);
    assert.equal(after.replay(first.next).events[0].cursor, 51);
    assert.equal(after.receive({ ...change, id: '0', source: 'urn:example:other' }).cursor, 52);
  } finally { after.close(); }
});
