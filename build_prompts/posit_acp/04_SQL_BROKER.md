# Prompt 04 — BRIDGE: governed dynamic SQL and generic database tools

Build a query broker that allows NEO to ask novel manufacturing questions by generating SQL at runtime. Do not create an endpoint for every intent. Do not provide the agent a raw database connection, credentials, a general shell, or unrestricted Python with database access. Implement a controlled analytical surface on approved read-only views or snapshots, with independent backend enforcement.

## Generic tool contracts

Expose these as typed internal functions and subsequently MCP tools. Exact names may be adjusted once, then versioned.

| Tool | Input | Output |
|---|---|---|
| `discover_sources` | concept, limit | authorized source IDs, dialect, freshness and purpose |
| `search_schema` | terms, source IDs, limit | approved table/view and column metadata, grain, join hints |
| `describe_table` | source ID, view ID | allowed fields, keys, sensitivity, units, validated joins |
| `search_context` | question/terms | CANON entries, rule IDs, versions and examples |
| `validate_query` | source ID, SQL, parameters, snapshot | validated normalized plan or denial, grain warnings |
| `query_warehouse` | source ID, SQL, bound parameters, snapshot, max rows | bounded typed rows or result ID, execution metadata, redacted evidence |
| `get_approved_metric` | metric ID, scope, filters, grouping, snapshot | authoritative value(s), units, definition version, evidence |

Schemas are allowlisted; source IDs resolve to server-side connection pools. Model may discover only authorized metadata. Bind user/session scope server-side. For multi-source queries, fetch independently under each policy and use approved join keys in a bounded service; prefer an approved canonical projection. Never assume a cross-database SQL join is valid. Never run arbitrary code supplied by the model.

## Enforcement requirements

- Use a dialect-aware AST parser and explicit allowlist of safe statement/node types, tables/views, columns, functions and joins; fail closed for unsupported dialect features. Accept only one read query with allowed CTEs/subqueries. Block DDL/DML, SELECT INTO, dynamic execution, external/federated reads, procedures, file access, side-effect functions, unbounded recursive queries and multiple statements. Do not rely on `startsWith('SELECT')` or a regex. Reject ambiguous authorization, missing schema mappings and unknown functions. Prevent parser bypass using comments, nested constructs, encodings, quoted identifiers, UNION, aliases and CTE shadowing.
- Database-enforced least privilege with read-only accounts and restricted views/row policy as applicable. Parse-layer policy is defense in depth, not a sandbox. Do not give the broker a source owner credential. Deny arbitrary target hosts, connection strings and result destinations. Constrain joins to reviewed paths/cardinalities; reject sensitive columns and metadata outside allowed scope. Use parameters for values, validated identifier allowlists, timeouts, cancellation, row/byte limits, cost budgets, concurrency/rate limits and a bounded result retrieval API. Avoid silent truncation when the user asked for an exact aggregate: aggregate server-side or report incomplete.
- Preserve source dialect, snapshot/cutoff, validated SQL or controlled query reference, input params (redacted), row count, duration, definition IDs, policy version, user scope, warnings and result hash. Log access separately from model narrative. Never return raw credentials, internal host strings or unrestricted query logs to viewers.
- Prevent join fan-out by enforcing grain and known key uniqueness; validate units and date semantics; distinguish counts, sums, rates and denominators. If a metric has an approved definition, route it through `get_approved_metric` rather than letting the agent redefine it. Exploratory queries use approved sources and joins but are labeled exploratory; unsupported logic is a gap.

Test safe new joins/aggregations, unauthorized scope/columns, multi-statement and function bypasses, injection, expired credentials, query timeouts, concurrent users, duplicate records, snapshot mismatch, cancellation and result paging. Demonstrate a novel question about rework installations and scarce certifications without adding an endpoint. Gate: results match independent fixture SQL, all negative tests fail closed, authorized data steward approves policy before real DB use.
