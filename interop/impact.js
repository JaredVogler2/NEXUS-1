import { buildSchema, execute, parse, validate } from 'graphql';
import { check, focusResponse, operation, Problem, requestPart, truth } from './contracts.js';

export const sdl = `
type Query { impact(part: String!): Impact! }
type Impact {
  source: String! part: ID! plan_id: ID! revision: Int! shift_id: ID!
  draft: Boolean! as_of: String! stale: Boolean!
  jobs: Int! blocked: Int! aircraft: [Aircraft!]! job_ids: [ID!]! truncated: Boolean!
  truth: Truth! citations: [Citation!]!
}
type Aircraft { id: ID! label: String! jobs: Int! }
type Truth { id: ID! version: String! status: String! definition: String! }
type Citation { source: String! id: ID! version: String! path: String! }
`;
const schema = buildSchema(sdl);

export function canonicalPart(raw) {
  const { part } = check(requestPart, { part: raw });
  return part.startsWith('part:') ? part : 'part:' + part;
}

// Bounded, read-only fan-out. Never downgrade a failed live call to the local simulator.
async function read(service, path, shape, traceparent, signal) {
  const headers = { accept: 'application/json', traceparent };
  if (service.token) headers.authorization = 'Bearer ' + service.token;
  const response = await fetch(service.url + path, { headers, signal, redirect: 'error' });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    await response.body?.cancel();
    if (response.status === 409) throw new Problem(409, 'snapshot_changed');
    if (response.status === 404) throw new Problem(404, 'upstream_not_found');
    throw new Problem(502, 'upstream_rejected');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 512 * 1024) throw new Problem(502, 'upstream_too_large');
    chunks.push(chunk);
  }
  const parsed = shape.safeParse(JSON.parse(Buffer.concat(chunks)));
  if (!parsed.success) throw new Problem(502, 'invalid_upstream_data');
  return parsed.data;
}

export async function loadImpact(config, raw, traceparent, signal) {
  const part = canonicalPart(raw);
  const focusPath = '/api/v1/graph/trace?id=' + encodeURIComponent(part) + '&way=holds_up';
  const truthPath = '/v1/truths/work.open_jobs';
  const abort = new AbortController();
  const timeout = AbortSignal.timeout(config.timeout);
  const combined = AbortSignal.any([signal, abort.signal, timeout]);
  try {
    const [{ data, meta }, definition] = await Promise.all([
      read(config.focus, focusPath, focusResponse, traceparent, combined),
      read(config.blackbox, truthPath, truth, traceparent, combined),
    ]);
    if (meta.stale) throw new Problem(409, 'snapshot_changed');
    const ids = data.list.map(row => row.id);
    if (data.id !== part || data.jobs < ids.length || data.blocked > data.jobs ||
        data.truncated !== (data.jobs > ids.length) || new Set(ids).size !== ids.length ||
        new Set(data.aircraft.map(row => row.id)).size !== data.aircraft.length ||
        data.aircraft.reduce((sum, row) => sum + row.jobs, 0) !== data.jobs) {
      throw new Problem(502, 'inconsistent_upstream_data');
    }
    return {
      ...meta, part, source: 'FOCUS', jobs: data.jobs, blocked: data.blocked,
      aircraft: data.aircraft, job_ids: ids, truncated: data.truncated,
      truth: definition, stale: false,
      citations: [
        { source: 'FOCUS', id: part, path: focusPath, version: meta.plan_id + '/' + meta.revision },
        { source: 'BLACKBOX', id: definition.id, path: truthPath, version: definition.version },
      ],
    };
  } catch (error) {
    if (timeout.aborted) throw new Problem(504, 'upstream_timeout');
    if (error instanceof Problem) throw error;
    throw new Problem(502, 'upstream_unavailable');
  } finally {
    abort.abort();
  }
}

// A bounded, source-qualified graph for a downstream model. A trace can include
// indirect dependencies. Its aggregate aircraft counts do not identify individual jobs.
export function retrieve(evidence) {
  const root = 'FOCUS:' + evidence.part;
  const edges = [
    ...evidence.job_ids.map(id => ({ from: root, relation: 'holds_up', to: 'FOCUS:' + id })),
    ...evidence.aircraft.map(row => ({ from: root, relation: 'affects', to: 'FOCUS:' + row.id })),
  ];
  const caveats = [
    'Dependencies include indirect effects. They do not predict a delay.',
    'BLACKBOX work.open_jobs has a separate definition from FOCUS work.open and this impact count.',
  ];
  if (evidence.draft) caveats.push('The plan is a draft.');
  if (evidence.truncated) caveats.push('The job ID list is incomplete. The total includes all matching jobs.');
  if (evidence.truth.status === 'published_demo') caveats.push('The BLACKBOX definition is a demo, without human approval.');
  return {
    answer: `FOCUS revision ${evidence.revision} counts ${evidence.jobs} jobs affected by ${evidence.part} across ${evidence.aircraft.length} aircraft.`,
    evidence, citations: evidence.citations, graph: { root, edges }, caveats,
  };
}

export async function graphql(body, lookup) {
  const { query, variables, operationName } = check(operation, body);
  let document;
  try {
    document = parse(query, { maxTokens: 240 });
  } catch {
    throw new Problem(400, 'invalid_graphql');
  }
  const [op] = document.definitions;
  if (document.definitions.length !== 1 || op.kind !== 'OperationDefinition' || op.operation !== 'query' ||
      op.selectionSet.selections.length !== 1) throw new Problem(400, 'single_query_required');
  let count = 0;
  function bound(set, depth = 1) {
    for (const field of set.selections) {
      if (++count > 48 || depth > 3 || field.kind !== 'Field' || field.name.value.startsWith('__') ||
          field.alias || field.directives.length) throw new Problem(400, 'query_limit');
      if (field.selectionSet) bound(field.selectionSet, depth + 1);
    }
  }
  bound(op.selectionSet);
  if (validate(schema, document, undefined, { maxErrors: 2 }).length) throw new Problem(400, 'invalid_graphql');
  const result = await execute({
    schema, document, variableValues: variables, operationName, rootValue: { impact: ({ part }) => lookup(part) },
  });
  if (result.errors) {
    const error = result.errors[0].originalError;
    throw error instanceof Problem ? error : new Problem(400, 'invalid_graphql');
  }
  return result;
}
