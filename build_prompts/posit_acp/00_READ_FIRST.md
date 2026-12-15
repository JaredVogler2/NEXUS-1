# NEXUS / NEO — Posit Connect + universal ACP build series

**Revision:** 2026-12-14 | **Target:** greenfield internal manufacturing intelligence | **Host:** Posit Connect only

This is the replacement execution order for the earlier NEXUS greenfield build series. It preserves the manufacturing domain requirements but supersedes the earlier hosting, agent-orchestration and dynamic-query restrictions. Use this series as the single controlling build sequence. Start with synthetic data; the existing public NEXUS-1 repository (https://github.com/JaredVogler2/NEXUS-1) and demo (https://nexus-1-opal.vercel.app) are visual references only. Do not connect or transfer enterprise data to the public repository or demo. Do not deploy to Vercel, Tanzu, an external worker host, or an unapproved cloud. Existing approved databases and inference services may remain external dependencies of Posit, not alternative application-hosting platforms.

## Target architecture

```mermaid
flowchart TB
  U[Employee browser: NEXUS + NEO] --> W[Posit Connect: FastAPI + built React UI]
  W --> I[Connect viewer identity + NEXUS authorization]
  W --> A[ACP client and bounded runtime supervisor]
  A --> K[Kiro ACP: approved enterprise profile]
  A --> C[Codex ACP: approved configuration only]
  K --> M[Manufacturing MCP gateway / stdio bridge]
  C --> M
  M --> P[Authorization and query policy]
  P --> S[CANON: metric definitions + schema context]
  P --> Q[BRIDGE: read-only SQL broker]
  P --> G[Digital thread: graph traversal]
  P --> D[Domain analysis: WATTS LENS SPAR ECHO FOCUS RESERVE]
  Q --> DB[Approved manufacturing data views]
  D --> R[Versioned results + job ledger]
  G --> DB
  W --> R
  B[Posit scheduled scripts / bounded approved execution] --> R
  B --> D
```

Only the selected provider runs per session. ACP is the NEO client-to-agent protocol; MCP is the agent-to-tool protocol; REST is the shared service/interface boundary. The agent is not a database administrator or a general-purpose terminal for viewers. The web application, SQL/graph broker, MCP gateway and scheduled compute are Connect-hosted content or modules within it. Authentication to Connect, inference provider and manufacturing sources are distinct trust decisions.

## Intended releases

| Release | Prompts | Result |
|---|---|---|
| R0 | 01–03 | Runnable synthetic FastAPI app, capability report, authorization and persistence foundation |
| R1 | 04–09 | Both provider adapters, real ACP/MCP sessions where approved, exploratory SQL and official metrics, NEO chat with evidence |
| R2 | 10–12 | Digital thread, visualization and real-source mapping behind approval gates |
| R3 | 13–17 | Manufacturing domains, global FOCUS scheduling and economic inventory decisions |
| R4 | 18–20 | End-to-end security, performance, deployment and operational handoff |

## How to feed this to a coding agent

1. Create an internal GitLab project through your approved process. Add `01_MASTER_STEERING.md` to the repository and have the coding agent install it into the supported Kiro steering and Codex instructions locations; keep one reviewed source of truth and generate provider-specific files.
2. Feed one numbered prompt at a time. Start at 02. Each prompt is independently bounded, but builds on prior gate evidence. Commit each phase on a reviewed branch; never skip a failed gate just to show a demo. If a capability is blocked, mark it unavailable and progress only with independent synthetic work.
3. For each phase demand an implementation, tests, evidence, updated architecture decisions, an inventory of files changed, and a concise blocker/decision list. Do not ask an agent to assume production connectivity or authenticate as another employee.
4. Before using real sources or any non-approved inference provider, obtain explicit data-owner, security, AWS/OpenAI licensing/inference and platform approval applicable to the intended use. Kiro GovCloud access does not automatically approve custom ACP hosting, service credentials or autonomous features. A personal Codex subscription is not an enterprise data authorization.
5. Only authorized publishers release private Posit content. Build and test first. Deploy synthetic first. Never put secrets or real data in bundles, Git, screenshots, model prompts outside the approved boundary, or logs.

## Required business behavior

- 100 synthetic aircraft, exactly 1,000 jobs each; 65,000 shared baseline instances, 10,000 customer-variable instances and 25,000 unique rework jobs as a fleet total; varied aircraft configuration and production stage. Benchmark separately at roughly 150,000 active jobs; don't conflate active work with the full historical population.
- 1–5 distinct required part numbers per job, same applicable BOM for a shared job definition, quantities supported. One part number may be used at many installation occurrences on an aircraft, each with a stable instance number. Distinguish installation occurrence from a serialized or lot-tracked physical item and replacement transaction.
- A tangled precedence DAG with cross-workstream branches/convergence; shared resources cause cross-aircraft contention, but do not fabricate cross-aircraft physical precedence. Contracts specify actual delivery obligations, deadline and penalty function. FOCUS minimizes aggregate contractual late-delivery penalties under hard constraints, not utilization or job counts.
- ECHO forecasts replacement demand with part-, installation- and approved contextual covariates; known rework is not forecast twice. RESERVE selects economically justified inventory policy and intervention packages using FOCUS; purchasing cash limits are separate from incremental economic cost.
- NEO can generate new read-only analytical SQL in an explicitly governed exploratory mode. Official metrics use versioned authoritative definitions and query templates; no endpoint per question. The same approved snapshot, scope, metric and definition produces the same official calculation regardless of wording/provider. Novel unsupported logic is labeled exploratory or submitted for review.

## Current documentation baseline

Use the exact installed version and locally approved configuration. These are reference documents, not evidence that your server supports a capability. As of 2026-12-14:

- Posit FastAPI publishing and content-relative routes: https://docs.posit.co/connect/user/fastapi/
- Posit custom MCP server publishing (version/license dependent; distinct from Connect's own management MCP): https://docs.posit.co/connect/user/mcp-servers/
- Posit process lifecycle: https://docs.posit.co/connect/admin/process-management/
- Posit persistent storage: https://docs.posit.co/connect/user/structuring-content/
- Posit viewer/service integrations: https://docs.posit.co/connect/user/oauth-integrations/
- Posit access control: https://docs.posit.co/connect/admin/access-controls/
- Posit scheduled scripts: https://docs.posit.co/connect/user/scripts/
- Kiro ACP: https://kiro.dev/docs/cli/acp/ and https://kiro.dev/docs/acp/
- Kiro CLI flags: https://kiro.dev/docs/cli/reference/cli-commands/
- Kiro authentication: https://kiro.dev/docs/cli/authentication/
- AWS GovCloud feature differences: https://docs.aws.amazon.com/govcloud-us/latest/UserGuide/govcloud-kiro.html
- Codex ACP adapter (upstream ACP project): https://github.com/agentclientprotocol/codex-acp
- ACP protocol: https://agentclientprotocol.com/ ; v1 session setup https://agentclientprotocol.com/protocol/v1/session-setup ; v2 reference https://github.com/agentclientprotocol/agent-client-protocol/tree/main/docs/protocol/v2
- MCP specification: https://modelcontextprotocol.io/specification/

These prompts are development instructions, not a tested deployment or a grant of production access. Record what your server actually supports; do not guess.
