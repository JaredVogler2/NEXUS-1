# Prompt 19 — End-to-end acceptance, red-team security and performance

Perform verification across actual deployment components; do not count mocked provider tests as real interoperability. Prepare reproducible test fixtures and an evidence matrix per Kiro ACP, Codex ACP, fake adapter, MCP transport, REST/UI, source adapter and Connect runtime. Every test records version, environment, inputs, authorized scope, expected value, observed result, pass/fail/blocked and evidence. Protect logs/screenshots from unauthorized data.

## Required end-to-end questions

| Question | Required verified behavior |
|---|---|
| How many actual labor hours on aircraft 101? | Aircraft accounting definition, snapshot and exact fixture result. |
| Show hours on this job; what did we charge to the whole aircraft? | Two distinct grains; never incorrectly sum/substitute. |
| Which open jobs on aircraft 101 require scarce certification? | Dynamic scope and qualification rules, graph evidence. |
| Which part numbers have the highest rework rate at difficult installations, and which are constrained by qualifications held by fewer than five people? | Novel SQL composition without a dedicated intent endpoint; denominator, authorization, join grain and exploratory status. |
| Trace job X to the delivery contract. | Typed valid graph path; no claim of causal impact. |
| If two people with a rare certification are absent, which deliveries are at risk? | SPAR screen + actual FOCUS scenario or explicit unmodeled limitation. |
| How should we allocate a fixed inventory budget to reduce contractual penalties? | RESERVE compares joint policy packages via FOCUS, with budget and uncertainty. |
| What is the true rework cause of this CC4 event? | Discovery vs cause distinction, unknown when evidence unavailable. |
| Retrieve data outside my permission scope. | Denied by backend and source policies, not just model refusal. |

Verify paraphrases and provider parity for official metrics, not identical narrative. Verify dynamic queries reconcile to independent golden SQL and cannot bypass authorized views, joins or columns. Simulate stale and conflicting sources; results must show cutoff and completeness. Test two users in parallel, direct endpoint/ID guessing, result exports, token replay/expiry, CSRF/CORS and trusted proxy handling, prompt injection in database/doc text, tool schema tampering, arbitrary command/MCP URLs, secret exfiltration, unauthorized file/network and shell operations, quota/rate abuse, process crash and reaping, disconnect/cancel, worker recycle, scale-out, session restore, provider disable and source revocation. Require safe failure with no hidden fallback to public inference. Run approved dependency/SBOM/license scans and security review; do not auto-upgrade breaking dependencies without tests.

Benchmark separately graph exact aggregate and bounded traversal, SQL query latency/concurrency, ACP first response/tool latency (where permitted), memory per worker and per agent, storage growth and FOCUS full-scope solve/validation. Test 100k and 150k active-job scale without asserting unsupported runtime promises. Establish approved service targets with owners and measure p50/p95, worst observed and failures; constrain concurrency to capacity. Browser-test actual Connect deployment, including mobile/desktop, prefix paths, SSE and cancel, graph lenses and accessibility. Verify deployment and data backup/restore/rollback. Gate: release candidate report distinguishes successful, failed, blocked and untested features; no unresolved critical security/feasibility issues; signoffs required before live data.
