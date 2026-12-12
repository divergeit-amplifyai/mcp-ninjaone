# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

Version 0.2.3 in package.json and every manifest.

### Added

- **Documentation site** at https://patrickking67.github.io/ninjaone-mcp/, built with Astro Starlight from `README.md`, `docs/` and the plugin README by `site/`, and deployed to GitHub Pages by `.github/workflows/pages.yml` (actions pinned by SHA, builds on pull requests, deploys from `main`). The `.mcpb` manifest's `documentation` link points at it.
- **Remote client guidance** in the README: `allowed_tools` for the OpenAI Responses API and xAI, and a pre-registered Entra client for Claude.ai and ChatGPT connectors, which cannot register themselves with Entra.
- **AWS deploy steps**, `docs/deploy-aws.md`: the lane (d) image on ECS Fargate behind an ALB. Manual steps, not a checked lane.

### Known gaps

- MCP protocol revision 2026-07-28 is not negotiated yet. The newest published TypeScript SDK (1.32.2, pinned here) supports up to 2025-11-25, which current clients still accept. Upgrade when an SDK release supports 2026-07-28.

### Breaking changes

The remote lanes now use the shared deployment kit (LANES.md). Transport settings carry the kit's `MCP_*` names and there are no aliases for the old ones. Stdio, `.mcpb` and plugin settings (`NINJAONE_*`) and every tool name are unchanged.

| Old | New |
|---|---|
| `NINJAONE_HTTP_AUTH` (default `none`) | `MCP_HTTP_AUTH` (required; unset refuses to start) |
| `NINJAONE_HTTP_HOST` | `MCP_HTTP_HOST` |
| `NINJAONE_HTTP_PORT`, and the `PORT` fallback | `MCP_HTTP_PORT` (no `PORT` fallback) |
| `NINJAONE_HTTP_PUBLIC_URL` | `MCP_PUBLIC_URL` |
| `NINJAONE_HTTP_BEARER_TOKENS` | `MCP_BEARER_TOKEN` (still comma separated while rotating) |
| `NINJAONE_HTTP_ENTRA_TENANT_ID` | `MCP_ENTRA_TENANT_ID` |
| `NINJAONE_HTTP_ENTRA_CLIENT_ID` | `MCP_ENTRA_CLIENT_ID` |
| `NINJAONE_HTTP_ENTRA_APP_ID_URI` | `MCP_ENTRA_APP_ID_URI` |
| `NINJAONE_HTTP_ENTRA_SCOPE` | `MCP_ENTRA_SCOPE` |
| `NINJAONE_HTTP_ENTRA_ROLE` | `MCP_ENTRA_ROLE` |
| `NINJAONE_HTTP_ALLOWED_ORIGINS` | `MCP_ALLOWED_ORIGINS` |
| azd `MCP_INBOUND_AUTH` | azd `MCP_HTTP_AUTH` |
| `--http` flag, `NINJAONE_TRANSPORT=http` | `node dist/http/main.js` (`npm run start:http`); the image runs it |
| `NINJAONE_HTTP_ENTRA_JWKS_URL` | removed |
| Cloudflare `CONTAINER_INSTANCES`, `CONTAINER_IDLE_MINUTES` | removed with the Containers front door |

Also:

- Entra mode accepts v2 access tokens only (`infra/scripts/entra-app.sh` sets `requestedAccessTokenVersion` 2); v1 `sts.windows.net` issuers are refused.
- `/healthz` answers `{status, server, version}`; `credentials_configured` moved to `ninjaone_status_server`.
- Azure: the NinjaOne client id is now a Key Vault secret too (`azd env set-secret NINJAONE_CLIENT_ID`), the app scales to zero by default (`MCP_MIN_REPLICAS=1` to keep one replica), and the first provision runs a placeholder image until `azd deploy`. Bicep parameter names follow the kit (`region`, `clientId`, `clientSecret`, `scopes`, `toolsets`, `mode`, `allowDestructive`, `allowedOrgIds`).
- Cloudflare: `deploy/cloudflare/` (a Worker and Durable Object in front of Cloudflare Containers) is replaced by a native Worker, `src/worker/index.ts`, configured by the root `wrangler.jsonc` with `staging` and `production` environments. Auth is Cloudflare Access (recommended) or a bearer token; Entra mode is Azure only.

### Added

- **1Password source (stdio, macOS):** when the client ID and secret are empty, the server reads the `ninjaone` entry of `~/Library/Application Support/Patrick King MCP/sources.json` and runs `op run` for its Environment in a short-lived child, keeping only `NINJAONE_CLIENT_ID`, `NINJAONE_CLIENT_SECRET` and `NINJAONE_REGION` in memory. Host settings win; the credentials file comes after. `ninjaone_status_server` reports which keys came from 1Password and any problem. `NINJAONE_1PASSWORD=off` skips it. Tests and conformance run with it off.

- **Skills on every lane:** `ninjaone_list_skills` and `ninjaone_get_skill` (read, core toolset) and `skill://ninjaone/<name>/SKILL.md` resources serve the 13 plugin skills from the server, so the `.mcpb` and the remote lanes carry them. `scripts/gen-docs.mjs` inlines `plugins/ninjaone/skills/*/SKILL.md` into `src/generated/llms.ts` and refuses a skill whose name does not match its folder or whose description is empty or over 1024 characters. `test/skills.test.mjs` checks the front matter, that the served text matches the files, and that a skill names only registered tools.
- The `.mcpb` packs `skills/` beside `server/`, and `pack:mcpb` runs `mcpb validate` (CLI 2.1.2, through npx) on the staged manifest before zipping.

- **Remote lanes from the kit:** `src/remote/` (settings, jose-based Entra, Access and bearer auth, one web-standard `/mcp` handler), `src/http/` and `src/worker/`, with the refusal tests for both runtimes. Query strings on `/mcp`, non-loopback `Host` headers on a loopback listener, and any method but `POST` and `OPTIONS` are refused.
- **Deploy workflows:** manual, environment-gated `deploy-azure.yml` (OpenID Connect) and `deploy-cloudflare.yml`, off until `DEPLOY_AZURE_ENABLED` or `DEPLOY_CLOUDFLARE_ENABLED` is `true`, each ending with a smoke test.
- `npm run check:remote` (lane checks) is part of `npm run check`.
- The plugin and the `.mcpb` carry `mutations.json` beside the bundled server.
- **Per-caller RBAC on the remote lanes:** `MCP_RBAC_READ_ROLE`, `MCP_RBAC_WRITE_ROLE` and `MCP_RBAC_DESTRUCTIVE_ROLE` map Entra app roles or Cloudflare Access groups to a tier. A caller never exceeds the deployment's gates; `ninjaone_status_gate` reports `caller_tier`. `infra/scripts/entra-app.sh` creates the `NinjaOne.Read`, `NinjaOne.Write` and `NinjaOne.Destructive` app roles, and Bicep and both deploy workflows pass the settings through.
- **API reference tips:** `docs/api-tips.md`, served as `ninjaone://docs/api-tips` on every lane.
- **Plugin skills:** device investigation, script runbook, alert hygiene, client review, custom fields and documents, ticketing, remote deploy and API reference, for Claude Code and Codex.
- **Platform notes:** `docs/platform-notes.md`, served as `ninjaone://docs/platform-notes`: script limits, custom field inheritance and CLI, device lifecycle, knowledge base, integrations, and what has no API. A `device-lifecycle` skill, and the script, custom field and client review skills use these rules.
- `ACCESSIBILITY.md`.
- **Generated README visuals:** a NinjaOne-branded banner, a tools-by-toolset chart and a gates diagram, in light and dark, built from the server by `npm run gen` and drift-checked. `docs/README.md` indexes all documentation.
- **Server icon on every lane:** `serverInfo.icons` carries the NinjaOne mark as an SVG data URI, so stdio, the `.mcpb`, the plugin, Azure and Cloudflare all advertise the same icon with no network fetch. The plugin, `.mcpb`, site favicon, header mark and social card use the same mark.

### Changed

- The repository moved to `patrickking67/ninjaone-mcp`. Links, the container image name, both marketplace names (`ninjaone-mcp`, so the plugin installs as `ninjaone@ninjaone-mcp`) and the manifests follow it. The npm package, bin and `~/.config/ninja-one-mcp/.env` path are unchanged.
- Tool titles are sentence case with no vendor name ("Reboot device", not "Reboot Device"); acronyms and product terms keep their casing. Tool names are unchanged. STANDARD.md N3 says so and `check-conformance.mjs` enforces it.
- The `.mcpb`, Claude and Codex plugin descriptions describe the server in plain paragraphs (what it connects to, who it is for, the work it helps with, safety and setup) instead of listing tools, with the same wording in every manifest.
- `.mcpb`: Client ID, Client secret and Region are optional, so empty settings fall back to 1Password.
- `package.json` repository, homepage and bugs point at `patrickking67/ninjaone-mcp`.
- `.mcpb`: Allow destructive actions is a boolean switch instead of a "true"/"false" string. Claude Desktop passes it to the server as the same string.

- `ninjaone_set_device_maintenance` now documents `start` and `end` as ISO-8601 or epoch milliseconds, as the spec says (it said epoch seconds).
- Site focus rings use the NinjaOne navy and green; the Codex plugin brand color is NinjaOne navy.

- The repository moved to `divergeitamplifyai/ninja-one-mcp`. Links, the website address and the default image (`ghcr.io/divergeitamplifyai/ninja-one-mcp`) follow it.
- Views use the shared `THEME_CSS` (host variables first, no network fonts).
- `llms.txt` is inlined at build time, so the docs resource works on every lane.
- `@modelcontextprotocol/ext-apps` 2.0.4 for the view runtime; `jose` 6.2.17 and `wrangler` 4.160.0 added.
- STANDARD.md 1.1, CHECKLIST.md, LANES.md and README.template.md from the standards kit; the README follows the template with exact tool counts.
- `.azure/`, `.dev.vars` and `wrangler.local.jsonc` are ignored.

### Removed

- **The GitHub Pages website** and its workflow. The README is the home page; `homepage` in the plugin, marketplace and `.mcpb` manifests now points at it.

## [0.1.0] - 2026-11-23

First release.

### Added

- **Coverage:** all 315 operations in the NinjaOne Public API v2 (spec 2.0.9-draft), with 302 typed tools and 13 operations reachable through the gated passthrough. `docs/api-coverage.md` maps each one.
- **Tools:** 315 in all, in 16 toolsets. The default set lists 108.
- **Safety:**
  - Read-only by default, with two gates (`NINJAONE_MODE`, `NINJAONE_ALLOW_DESTRUCTIVE`), `confirm: true` on every change, and an optional write allowlist.
  - Dry runs for wide writes, and `before`/`after` read-back on writes.
  - Organization boundary (`NINJAONE_ALLOWED_ORG_IDS`) with `df` narrowing, device checks and row re-checks.
  - Secrets: secure values are never requested, signed URLs only behind both gates and `reveal: true`, and redaction everywhere.
- **Auth:** OAuth 2.0 client credentials for every NinjaOne region, with token caching and single-flight refresh.
- **Workflows:** `ninjaone_report_fleet_health`, `ninjaone_get_device_profile`, `ninjaone_list_board_tickets`, `ninjaone_add_ticket_comment`.
- **Views:** interactive MCP Apps views for the fleet, a device, and alerts.
- **Resources:** NinjaOne's public docs index (`llms.txt`) and the device filter guide.
- **Plugin:** the NinjaOne plugin for Claude Code and Codex, with a bundled server and four skills.
- **Claude Desktop:** a `.mcpb` bundle.
- **Configuration:** an optional credentials file for hosts that filter the environment.
- **Tests:**
  - A conformance suite with 5,184 checks.
  - 47 tests against a loopback NinjaOne mock that reproduces the API's dangerous behaviors, including the HTTP transport and Entra token validation.
  - CI drift checks on every generated file.
- **Website:** at https://divergeitamplifyai.github.io/ninja-one-mcp/.
- **Remote transport:** Streamable HTTP (`--http`), stateless, with Microsoft Entra ID or shared-token auth, RFC 9728 protected resource metadata, Origin checks and `/healthz`.
- **Azure Container Apps deployment:** Bicep, azd, Key Vault, managed identity, a distroless image published to GHCR, an Entra app registration script, and docs/AZURE.md.
- **Prompts:** fleet triage, patch review, device triage and connection check.
- **Ticketing:** `ninjaone_add_ticket_comment` posts internal notes only. `ninjaone_send_ticket_reply` sends public replies and sits in the destructive tier.
