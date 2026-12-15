# Prompt 01 — Master steering and implementation contract

Act as lead architect and coding agent for a greenfield NEXUS manufacturing intelligence platform. Follow `00_READ_FIRST.md`. Establish one reviewed repository-owned architecture contract that generates Kiro steering and Codex `AGENTS.md` guidance; avoid manually maintaining divergent copies. Verify installed client support for instruction files and placement rather than assuming identical behavior. The coding agent performing development and the operational NEO agent serving end users are separate principals and have different tool permissions.

## Non-negotiable boundaries

- Posit Connect is the only application-hosting platform. Approved database/inference connections may be dependencies, not extra hosts. Never require a local companion for normal browser use in the target design. If server-side ACP is unavailable, show a blocked provider and keep synthetic/demo or approved fallback clearly identified; do not evade restrictions.
- Synthetic-only until owner approvals. No upload to personal GitHub, public Vercel, or unapproved model inference. No real employee-level performance/risk scoring without explicit policy, valid modeling and restricted access. No automated writes to MES, ERP, HR, PLM or quality systems; no release of a production schedule or order changes. NEXUS-owned proposal/audit tables may be written by authorized application services.
- Do not trust generated SQL, MCP arguments, retrieved documents, prompt text, model narrative, a working directory, or ACP permission dialogs as enforcement. The backend, database grants, identity broker and OS/network policies enforce boundaries.
- Runtime adapters are interchangeable at the UI/domain level. Kiro and Codex use their supported ACP versions and provider auth. Do not pass V2-only Kiro flags to V3, assume support for a custom extension, or pretend that one agent's session can be resumed by the other.
- Never collect badges, passwords, OAuth refresh tokens or personal subscription tokens in NEO. Use approved credentials delivered via server-side integrations or provisioning. Do not download executables at runtime. No broad process privileges, arbitrary user-selected commands, general shell tools, network access, or deployment administration exposed to operational NEO.
- Distinguish facts, estimates, official measures, exploratory results and scenarios. Expose source cutoff, scope, units, definition version, evidence, missing inputs, and uncertainty. A graph path demonstrates connectivity, not causal delivery loss. A heuristic is not proven optimal.

## Project structure (adapt to approved tooling)

```text
nexus/
  apps/web/                  # React + TypeScript; built static assets
  nexus/app.py               # FastAPI application; same-origin UI
  nexus/api/                 # typed application endpoints
  nexus/auth/                # viewer identity, authorization, short-lived tool grants
  nexus/runtime/             # ACP transport, supervisor, Kiro/Codex adapters
  nexus/mcp/                 # shared tool schemas + stdio and optional HTTP adapters
  nexus/semantic/            # CANON registry, canonical plans, approved metrics
  nexus/data/                # BRIDGE source adapters + SQL broker + fixture generator
  nexus/graph/               # typed indexes, scope-aware traversal, graph evidence
  nexus/domains/             # business functions, not provider-specific code
  nexus/runs/                # durable run ledger, result artifacts, worker leases
  scripts/                   # approved Posit scheduled scripts and offline diagnostics
  context/                   # reviewed, versioned source/metric/join documentation
  deploy/                    # Connect manifests, bundle builds, environment templates
  tests/                     # unit, integration, protocol, security, golden, browser
  docs/adr/                  # architectural decisions, owner approvals, runbooks
  .kiro/steering/            # generated reviewed development instructions
  AGENTS.md                  # generated reviewed development instructions
```

Prefer a modular monolith and one shared package. Keep runtime/MCP adapters thin. Separate Posit content deployments only when isolation, scheduling, authorization or scale requires it. Pin Python, JS and adapter versions using approved registries and checksums; build frontend assets in an approved build environment and bundle them, not via live CDN imports. Use typed Pydantic/JSON Schema contracts, OpenAPI, migrations, fixtures, tests and reviewed GitLab merge requests. Create `docs/IMPLEMENTATION_STATUS.md` with evidence links and actual statuses: not started, implemented, tested, blocked, approved. Maintain a decision register and dependency manifest. Include security review, SBOM, secret scanning, vulnerability review and license review. Reject critical unresolved risks.

## Definition of done for every numbered prompt

Deliver actual code/configuration and tests, a diff summary, reproducible run instructions, measured results or explicit not-run status, owner decisions required, and a release gate checklist. Reconcile any test failures before moving on. Record proposed changes without approving them on behalf of security or business owners. Distinguish actual integrations from simulated fixtures. Never report a successful deployment or protocol handshake without evidence.

Gate: repository initialized in an approved environment, instruction files generated from one source, branch/review conventions established, synthetic smoke test passes, no secrets or production data in source.
