# Prompt 02 — Posit Connect feasibility and execution probe

Build a minimal private FastAPI application and diagnostics package to prove what is possible on the actual Connect server before implementing the full NEO system. Obtain platform approval for probes. Use only fixed administrator-approved diagnostics; do not scan networks, dump environment variables, or execute model-generated commands. Diagnostic output must redact paths, secrets, user IDs and internal endpoints appropriately. Do not elevate privileges or install system software.

## Capability matrix

Measure and record the Connect version/edition, entitlement for custom MCP content, Python versions, build/dependency network and approved package mirrors, whether a prebuilt frontend can be served, allowed executable paths and hashes, Node.js availability if the adapter needs it, process creation, process group termination, sandbox/network policy, current-user execution or alternative isolation, CPU/RAM/process/file limits, idle reaping and scale-out, proxy streaming/timeout limits, content-relative URL behavior, private content sharing, approved persistent storage, scheduled script/Quarto support, DB driver/connectivity for explicitly approved hosts, and provider inference route and authentication feasibility. Ask administrators for unknown settings rather than inventing values.

Test separately: (A) fixed harmless subprocess stdin/stdout/stderr round-trip and cleanup; (B) fixed synthetic ACP stub initialization and prompt/cancel; (C) approved Kiro executable version and real initialization; (D) approved Codex ACP executable version and real initialization; (E) MCP initialize/list/call for a synthetic ping; (F) two authenticated browser sessions and reconnect; (G) private API and app URL prefix; (H) persistent run record surviving restart/redeploy. Real provider login/session/prompt only after approval. Verify authentication separately from process launch. A stub test does not establish provider compatibility.

## Decision rules

- If approved Kiro/Codex subprocess execution, per-user isolation, authorization and inference all work: use a bounded server-side supervisor.
- If Posit custom Streamable HTTP MCP hosting is unavailable, use an approved stdio MCP bridge inside the agent process boundary, calling the same shared policy-enforced service. Do not use Connect's built-in content-management MCP as the manufacturing MCP.
- If the CLI is unavailable or unsupported, the affected ACP provider is `blocked`. Keep the synthetic fake adapter for automated testing; optionally add a separately approved model-API fallback with an explicit label (not ACP). Never substitute an external host without approval.
- If long runs cannot reliably execute interactively, use supported Posit scheduled scripts with a durable queue; document cadence and result latency. If scripts cannot meet runtime/resource requirements, flag FOCUS scale as blocked rather than hide the issue.

Deliver `deploy/preflight/`, a restricted diagnostics UI and `docs/CONNECT_CAPABILITIES.md` including feature, detected version, test evidence, approval status, fallback and owner. Record exactly which auth modes and protocol versions are verified. Use placeholder connection names in committed examples. Gate: synthetic smoke deployment can be opened by an authorized viewer; unsupported features fail explicitly; actual admin review of provider permissions is separate.
