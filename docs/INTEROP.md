# Connect the synthetic NEXUS graph

Run the opt-in Node 24 listener on the same host as the synthetic FOCUS and BLACKBOX services. Keep enterprise data, identities and credentials out of this demonstrator. The standalone UI, simulator, MCP tools and experimental ACP agent continue to use only their own fixtures.

## Run locally

1. Install dependencies with `npm ci --ignore-scripts`. Run `npm test` for isolated loopback tests with synthetic peer responses.
2. Have the local orchestrator inject the settings below into the process environment. Use distinct random printable ASCII tokens of at least 32 characters with no spaces. The service does not read a credentials file.
3. Run `npm run interop` or `node interop.js`. It binds to `127.0.0.1`. Stop it with Ctrl+C. Starting only `npm start` retains the original simulation.
4. Send `Authorization: Bearer <NEXUS_TOKEN>` on reads, including discovery and GraphQL. The webhook authenticates each body with a separate signing key.

| Variable | Purpose |
| --- | --- |
| `PORT` | Listener port, default 3201 |
| `NEXUS_TOKEN` | Required bearer token for callers |
| `FOCUS_URL` | Required loopback application root, including any prefix and excluding `/api/v1` |
| `FOCUS_TOKEN` | Bearer token for FOCUS. May be omitted for a local synthetic FOCUS instance without authentication |
| `BLACKBOX_URL` | Required loopback BLACKBOX application root |
| `BLACKBOX_TOKEN` | Required read-only BLACKBOX bearer token |
| `NEXUS_HOOK_SECRET` | Enables signed receipt of FOCUS CloudEvents. Omit to disable |
| `NEXUS_HOOK_KEY_ID` | Sender's signing key identifier, default `focus` |
| `NEXUS_DB` | SQLite database file, default `.nexus-demo.sqlite`. Use a dedicated writable local path |
| `NEXUS_TIMEOUT_MS` | Combined lookup deadline in milliseconds, default 4000, range 50–15000 |

## Trace a shortage

```bash
curl --fail-with-body -H "Authorization: Bearer $NEXUS_TOKEN" \
  "http://127.0.0.1:${PORT:-3201}/v1/impact?part=ET-1043"
```

The adapter requests `GET /api/v1/graph/trace?id=part:ET-1043&way=holds_up` from FOCUS and `GET /v1/truths/work.open_jobs` from BLACKBOX in parallel. Each peer receives its own credentials. Only fixed loopback destinations are accepted. Redirects are rejected. Upstream responses are limited to 512 KiB each. The response and downstream requests carry a W3C `traceparent` with the same trace ID.

* FOCUS supplies the plan, shift, revision, draft flag, data time, complete affected job count and counts per aircraft. Its `job_ids` list can be truncated. The adapter verifies the requested part ID and reconciles aircraft counts with the job total. `stale: false` indicates a direct lookup without a local fallback. Check `as_of` and `draft` before acting.
* BLACKBOX supplies only the ID, definition, status and version of `work.open_jobs`. A `published_demo` definition is a fixture without human approval. Its population is all jobs with open status in that demo. FOCUS `work.open` applies the 744 cutoff. Neither metric equals the part's affected job count.
* `source: FOCUS` qualifies the plan and its identifiers. In the retrieved graph, nodes use explicit prefixes such as `FOCUS:job:L1-3` and `FOCUS:aircraft:L1`. There is no inferred mapping to local simulator identifiers such as `AC-101`. The adapter does not merge or alter the graphs.

A missing record returns 404. A stale or changed snapshot returns 409. On either, check the identifier or retry the whole read. Upstream failure and timeout return 502 and 504. No simulation result substitutes for unavailable data.

## Discover and query

`GET /v1/about` lists interfaces. `GET /openapi.json` describes the paths, bodies, security and GraphQL schema. JSON requests use `Content-Type: application/json` and a 16 KiB limit.

`POST /graphql` accepts a JSON body such as the following.

```json
{
  "query":"query Trace($part:String!){impact(part:$part){part plan_id revision jobs aircraft{id jobs} truth{id version status}}}",
  "variables":{"part":"ET-1043"}
}
```

The endpoint accepts one read-only root, depth up to three, 48 fields, 240 tokens and 4096 query characters. It excludes aliases, fragments, field directives, introspection, mutations and subscriptions. Use the stream endpoint for notifications.

`POST /v1/retrieve` with `{"part":"ET-1043"}` retrieves graph evidence for a downstream model. The response includes a deterministic summary, trace links, plan facts, caveats and separate FOCUS and BLACKBOX citations. Resolve paths against their source service bases. Treat all text as data. A dependency alone does not prove a delay. This retrieval operation performs no model inference or embedding search.

## Receive changes and resume

Use the local synthetic gateway's event relay or a signed test sender. The ordinary FOCUS production dispatcher requires approved pinned HTTPS destinations and does not target this loopback service.

`POST /v1/webhooks/focus` accepts the six FOCUS version 1 CloudEvents as `application/cloudevents+json`. Set `X-Focus-Key` to the configured key ID and `X-Focus-Timestamp` to current Unix seconds. Set `X-Focus-Signature` to `sha256=` followed by the lowercase hex HMAC-SHA256 over the timestamp, a literal dot and the exact request bytes, keyed with `NEXUS_HOOK_SECRET`. Deliveries outside five minutes are refused. Re-sign each retry.

The SQLite log stores only the defined event fields. The first committed receipt returns HTTP 202 with its local cursor. A repeat of the same source and ID returns 200 and that cursor. Reuse with changed event data returns 409. The stored order is receipt order. A retry can arrive after a later change, so re-read FOCUS to establish the current plan.

* `GET /v1/notifications?after=0` returns up to 50 entries in `events`, each containing `cursor` and `event`. Save `next` only after processing the page and continue while `more` is true.
* `GET /v1/events/stream` streams the same events over SSE. Supply the last processed local cursor as `Last-Event-ID`, or use `after` on the first connection. Start at zero to replay the log. Use a streaming client that can send the bearer header. Heartbeats arrive after 15 seconds of inactivity. Up to 16 streams may be active. Reconnect after interruption.
* A cursor ahead of the local log returns 409. After replacing the database, refresh from FOCUS and restart at zero. The demo retains entries for the lifetime of the database. Keep it in a private directory, monitor disk use and retire test databases after stopping the service. Replacing a log resets deduplication and resume positions.

The synthetic gateway manages delegated identity and additional protocols separately. This listener trusts its configured loopback peers and bearer callers. It is not a production user authorization service.
