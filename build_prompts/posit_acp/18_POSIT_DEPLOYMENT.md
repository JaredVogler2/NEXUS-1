# Prompt 18 — Package, publish and operate NEXUS exclusively on Posit Connect

Create reproducible deployment bundles for approved private Posit content. Target one primary FastAPI content item `NEXUS` (built frontend + API + ACP supervisor + shared services); optional `NEXUS-MCP` custom private MCP content if supported; scheduled `NEXUS-REFRESH` and `NEXUS-COMPUTE` Python/Quarto scripts if approved. Use the same pinned domain package in each. Only split deployments for actual lifecycle/security/scale reasons. Do not require Vercel, Tanzu, Docker/Kubernetes or an external worker host. Do not use the built-in Connect content management MCP as the operational database MCP.

## Build and publish

Create an approved local/CI build workflow: install pinned frontend dependencies from approved registry, compile frontend with correct relative base paths, build Python package and locked requirements, run tests/scans, assemble bundle including only reviewed code/static assets/manifest (no secrets or sensitive records). Verify entrypoints, content-relative static/API routes, declared dependencies and supported Python version. Use Posit Publisher or installed supported Posit CLI. Illustrative CLI commands after an authorized user has configured the named Connect server and verified syntax for installed version:

```sh
# Example placeholders only; do not execute against unapproved targets.
posit connect deploy fastapi -n <saved-connect-server> --entrypoint app:app ./deploy/bundles/nexus
posit connect deploy fastapi -n <saved-connect-server> --entrypoint server:app ./deploy/bundles/nexus-mcp
# For supported Quarto-rendered scripts with declared requirements:
posit connect deploy quarto ./deploy/bundles/nexus-refresh
posit connect deploy quarto ./deploy/bundles/nexus-compute
```

Confirm the CLI flags against the installed version and local publishing conventions. Use stable private content IDs/URLs for redeploys rather than creating duplicates; do not hardcode host-root `/api` paths. Configure specific approved viewer groups, content owners, deployment credentials via Connect integration/environment controls, allowed DB hosts, provider allowlist, TLS and revocation. Never grant public or all-users access merely for convenience. Provision ACP executables separately via administrator-approved installation; never ship a secret-laden CLI home directory in a bundle. Do not assume publisher is permitted to change runtime or system limits. Record admin-controlled content settings, secrets references (names only), CPU/RAM/process/time/idle limits and integration GUID mappings as permitted. Avoid exposing provider credentials via parent environment inheritance; minimize all child permissions.

## Operations

Configure allowed scheduled script cadence through Connect. Scheduled content must use authorized service identity, not impersonate a viewer. Queue claims enforce stored request authorization policy and revalidation; never elevate scope after handoff. Distinguish batch data refresh, forecast recalculation and queued solver runs. Account for multiple Connect workers, idle shutdown/redeploy, provider auth refresh, result persistence and lease recovery. No reliance on process-local session state surviving redeploy. Record telemetry: run latency, graph counts, query denials, auth/agent errors, queue age, memory, spend/credit attribution where supported, freshness and audit gaps. Redact sensitive prompts, SQL values, credentials and employee records; retain only approved metadata/evidence under retention policy. Provide rollback for application bundle and compatible DB migrations, kill switch per provider/tool, data-source revocation and operational runbook.

Gate: synthetic release accessible only to approved viewers; both providers tested in deployed environment where authorized; private custom MCP or stdio fallback verified; prefix/stream/cancel/restart/scale-out tests pass; scheduled scripts proven or blocked explicitly; no public access, no sensitive data in bundles. Production release requires separate owner/security signoff.
