import { z } from 'zod/v4';

export class Problem extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

export function check(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new Problem(400, 'invalid_input');
  return result.data;
}

const id = z.string().min(1).max(256);
const integer = z.number().int().nonnegative();
const time = z.iso.datetime({ offset: true });
const part = z.string().regex(/^(?:part:)?[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/);
const plan = z.object({
  plan_id: id, shift_id: id, revision: z.number().int().positive(), draft: z.boolean(), as_of: time,
});
const aircraft = z.object({
  id: id.startsWith('aircraft:'), label: z.string().max(512), jobs: integer,
});
export const requestPart = z.strictObject({ part });
export const focusResponse = z.object({
  meta: plan.extend({ stale: z.boolean().optional() }),
  data: z.object({
    id: id.startsWith('part:'), way: z.literal('holds_up'), jobs: integer, blocked: integer,
    aircraft: z.array(aircraft).max(500),
    list: z.array(z.object({ id: id.startsWith('job:') })).max(300), truncated: z.boolean(),
  }),
});
export const truth = z.object({
  id: z.literal('work.open_jobs'), version: id, definition: z.string().min(1).max(4000),
  status: z.enum(['published_demo', 'published']),
});
const citation = z.object({ source: z.enum(['FOCUS', 'BLACKBOX']), id, path: z.string(), version: id });
export const impact = plan.extend({
  source: z.literal('FOCUS'), part: id, stale: z.literal(false), jobs: integer, blocked: integer,
  job_ids: z.array(id), aircraft: z.array(aircraft), truncated: z.boolean(), truth,
  citations: z.array(citation),
});
export const retrieval = z.object({
  answer: z.string(), evidence: impact, citations: z.array(citation),
  graph: z.object({
    root: id, edges: z.array(z.object({ from: id, relation: z.string(), to: id })),
  }),
  caveats: z.array(z.string()),
});
export const cloudEvent = z.object({
  specversion: z.literal('1.0'), source: id.url(), id,
  type: z.string().regex(/^focus\.fgi\.(plan|blocked|cleared|done|dropped|reason)\.v1$/),
  subject: id, time, datacontenttype: z.literal('application/json'),
  data: plan.extend({
    site: id, aircraft: id.nullable(), job_key: id.nullable(), team: id.nullable(),
  }),
});
export const operation = z.strictObject({
  query: z.string().min(1).max(4096),
  variables: z.strictObject({ part }).nullish(),
  operationName: z.string().max(100).nullish(),
});

export function specification(sdl) {
  const schema = shape => z.toJSONSchema(shape);
  const json = (shape, description = 'Successful response') => ({
    description, content: { 'application/json': { schema: schema(shape) } },
  });
  const body = (shape, type = 'application/json') => ({
    required: true, content: { [type]: { schema: schema(shape) } },
  });
  const generic = z.record(z.string(), z.unknown());
  const ack = z.object({ cursor: integer, duplicate: z.boolean() });
  const after = { name: 'after', in: 'query', schema: schema(integer) };
  const err = json(z.object({ error: z.string() }), 'Invalid input, unauthorized, upstream failure or timeout');
  const paths = {
    '/v1/about': { get: { responses: { 200: json(generic) } } },
    '/openapi.json': { get: { responses: { 200: json(generic) } } },
    '/v1/impact': { get: {
      parameters: [{ name: 'part', in: 'query', required: true, schema: schema(part) }],
      responses: { 200: json(impact) },
    } },
    '/v1/retrieve': { post: { requestBody: body(requestPart), responses: { 200: json(retrieval) } } },
    '/graphql': { post: {
      description: 'One read-only impact query. See x-graphql-schema.',
      'x-graphql-schema': sdl, requestBody: body(operation), responses: { 200: json(generic) },
    } },
    '/v1/webhooks/focus': { post: {
      security: [{ signature: [] }],
      parameters: ['X-Focus-Key', 'X-Focus-Timestamp'].map(name => ({
        name, in: 'header', required: true, schema: { type: 'string' },
      })),
      requestBody: body(cloudEvent, 'application/cloudevents+json'),
      responses: { 202: json(ack, 'Stored'), 200: json(ack, 'Already stored') },
    } },
    '/v1/notifications': { get: {
      parameters: [after],
      responses: { 200: json(z.object({
        events: z.array(z.object({ cursor: integer, event: cloudEvent })), next: integer, more: z.boolean(),
      })) },
    } },
    '/v1/events/stream': { get: {
      parameters: [after, { name: 'Last-Event-ID', in: 'header', schema: schema(integer) }],
      responses: { 200: { description: 'Replay and live notifications with local cursor IDs',
        content: { 'text/event-stream': { schema: { type: 'string' } } } } },
    } },
  };
  for (const route of Object.values(paths)) Object.values(route)[0].responses.default = err;
  return {
    openapi: '3.1.0', info: { title: 'NEXUS synthetic interop', version: '1.0.0' },
    security: [{ bearer: [] }], paths,
    components: { securitySchemes: {
      bearer: { type: 'http', scheme: 'bearer' },
      signature: { type: 'apiKey', in: 'header', name: 'X-Focus-Signature',
        description: 'sha256= followed by HMAC-SHA256 hex over timestamp, dot and raw body.' },
    } },
  };
}
