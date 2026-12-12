<p align="center">
  <img src="docs/assets/banner.svg" alt="NinjaOne MCP server: every NinjaOne API call, none by accident. 317 tools, read only by default." width="880">
</p>

<p align="center">
  <a href="https://github.com/patrickking67/ninjaone-mcp/actions/workflows/ci.yml"><img src="https://github.com/patrickking67/ninjaone-mcp/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/patrickking67/ninjaone-mcp/releases/latest"><img src="https://img.shields.io/github/v/release/patrickking67/ninjaone-mcp?color=053856&label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-053856" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/node-22%2B-053856" alt="Node 22 or later">
  <img src="https://img.shields.io/badge/MCP-stdio%20%7C%20HTTP-04FF88?labelColor=053856" alt="MCP over stdio and HTTP">
</p>

<p align="center">
  <a href="https://patrickking67.github.io/ninjaone-mcp/">Docs site</a> ·
  <a href="#install">Install</a> ·
  <a href="docs/TOOLS.md">Tool catalog</a> ·
  <a href="docs/README.md">Documentation</a> ·
  <a href="docs/deploy-azure.md">Azure</a> ·
  <a href="docs/deploy-cloudflare.md">Cloudflare</a> ·
  <a href="docs/deploy-aws.md">AWS</a> ·
  <a href="plugins/ninjaone/README.md">Plugin</a>
</p>

An MCP server that gives AI agents safe, complete access to the NinjaOne RMM Public API v2. It is read only by default, with two gates for anything that changes a device. The same documentation, searchable, is at [patrickking67.github.io/ninjaone-mcp](https://patrickking67.github.io/ninjaone-mcp/).

## What it does

For MSPs and IT teams that run many client organizations in NinjaOne. All 315 operations in NinjaOne's Public API v2 are reachable: 302 through typed tools and 13 multipart or UI-config endpoints through a gated raw passthrough, and a CI check maps every spec operation to its tool. Agents triage the fleet, profile devices, report on patches and alerts, work tickets and documentation, and, once you open the gates, make changes with dry runs and read-back. It never requests secure custom field values, never infers an organization, and never replays an action.

Ask things like:

> Which clients have the most offline servers right now?
>
> Give me a full profile of device 1042: disks, patches, alerts.
>
> Summarize failed OS patches for Example Org this week, grouped by KB.
>
> Put HOST-1042 in maintenance tonight from 22:00 to 02:00, then reboot it. *(needs write mode, then both gates)*

## Install

Every lane runs the same server and reads the same settings (see [Configuration](#configuration)). You need a NinjaOne API client first: see [Create the API client](#create-the-api-client).

### Local (stdio)

Requires Node 22 or later. Any MCP client that runs stdio servers can start it straight from GitHub:

```json
{
  "mcpServers": {
    "ninjaone": {
      "command": "npx",
      "args": ["-y", "github:patrickking67/ninjaone-mcp"],
      "env": {
        "NINJAONE_CLIENT_ID": "<from your secret manager>",
        "NINJAONE_CLIENT_SECRET": "<from your secret manager>",
        "NINJAONE_REGION": "us",
        "NINJAONE_MODE": "read"
      }
    }
  }
}
```

Or from a checkout: `npm ci && npm run build`, then `"command": "node", "args": ["/absolute/path/to/ninja-one-mcp/dist/index.js"]`.

<details>
<summary><b>Codex</b></summary>

```bash
codex mcp add ninjaone --env NINJAONE_CLIENT_ID=your-id --env NINJAONE_CLIENT_SECRET=your-secret --env NINJAONE_REGION=us -- npx -y github:patrickking67/ninjaone-mcp
```

Or install the plugin, then put the credentials in the [credentials file](#credentials-file):

```bash
codex plugin marketplace add patrickking67/ninjaone-mcp
```
</details>

<details>
<summary><b>Cursor</b></summary>

[Add to Cursor](https://cursor.com/en/install-mcp?name=ninjaone&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImdpdGh1YjpkaXZlcmdlaXRhbXBsaWZ5YWkvbmluamEtb25lLW1jcCJdLCJlbnYiOnsiTklOSkFPTkVfQ0xJRU5UX0lEIjoieW91ci1pZCIsIk5JTkpBT05FX0NMSUVOVF9TRUNSRVQiOiJ5b3VyLXNlY3JldCIsIk5JTkpBT05FX1JFR0lPTiI6InVzIiwiTklOSkFPTkVfVE9PTFNFVFMiOiJjb3JlLGRldmljZXMsYWxlcnRzIn19), then replace the placeholders, or put the JSON above in `.cursor/mcp.json` with `"NINJAONE_TOOLSETS": "core,devices,alerts"`. Cursor works best with a small toolset.
</details>

<details>
<summary><b>VS Code with GitHub Copilot</b></summary>

[Install in VS Code](https://vscode.dev/redirect/mcp/install?name=ninjaone&config=%7B%22name%22%3A%22ninjaone%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22github%3Apatrickking67%2Fninjaone-mcp%22%5D%2C%22env%22%3A%7B%22NINJAONE_CLIENT_ID%22%3A%22%24%7Binput%3Aninjaone_client_id%7D%22%2C%22NINJAONE_CLIENT_SECRET%22%3A%22%24%7Binput%3Aninjaone_client_secret%7D%22%2C%22NINJAONE_REGION%22%3A%22us%22%7D%2C%22inputs%22%3A%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22ninjaone_client_id%22%2C%22description%22%3A%22NinjaOne%20client%20id%22%7D%2C%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22ninjaone_client_secret%22%2C%22description%22%3A%22NinjaOne%20client%20secret%22%2C%22password%22%3Atrue%7D%5D%7D), or add `.vscode/mcp.json`. VS Code prompts for the secret and stores it securely:

```json
{
  "inputs": [
    { "type": "promptString", "id": "ninjaone_client_id", "description": "NinjaOne client id" },
    { "type": "promptString", "id": "ninjaone_client_secret", "description": "NinjaOne client secret", "password": true }
  ],
  "servers": {
    "ninjaone": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "github:patrickking67/ninjaone-mcp"],
      "env": {
        "NINJAONE_CLIENT_ID": "${input:ninjaone_client_id}",
        "NINJAONE_CLIENT_SECRET": "${input:ninjaone_client_secret}",
        "NINJAONE_REGION": "us"
      }
    }
  }
}
```

Copilot sends at most 128 tools per request. The default toolsets list 110.
</details>

### Claude Desktop (.mcpb)

Download `ninja-one-mcp.mcpb` from the [latest release](https://github.com/patrickking67/ninjaone-mcp/releases/latest) and open it. Fill in the fields under Settings > Extensions. The client secret is stored by Claude Desktop, not in a file, and never shown to the model. Mode defaults to `read`, and Allow destructive actions is an off switch. The bundle carries the same 13 skills as the plugins: the server serves them through `ninjaone_list_skills`, `ninjaone_get_skill` and `skill://ninjaone/<name>/SKILL.md`, because the `.mcpb` format has no skills field.

### Claude Code plugin

```bash
claude plugin marketplace add patrickking67/ninjaone-mcp
claude plugin install ninjaone@ninjaone-mcp
```

Claude Code asks for the client id, secret, region, mode and toolsets, and keeps the secret in your system keychain. The same plugin works in Codex. It adds 13 skills; see [Skills](#skills). To add only the server:

```bash
claude mcp add ninjaone -e NINJAONE_CLIENT_ID=your-id -e NINJAONE_CLIENT_SECRET=your-secret -e NINJAONE_REGION=us -- npx -y github:patrickking67/ninjaone-mcp
```

### Create the API client

In NinjaOne, go to **Administration > Apps > API > Client App IDs > Add**:

- **Application platform**: API Services (machine-to-machine)
- **Allowed grant types**: Client Credentials
- **Scopes**: `monitoring` to read, `management` to make changes, `control` to run scripts and remote actions. Grant only what you need. The server asks for `monitoring` unless `NINJAONE_SCOPES` says more.

The client lives in one regional instance, the one you sign in to: `us` (app.ninjarmm.com), `us2`, `eu`, `ca` or `oc`. Then ask your agent to run `ninjaone_test_connection`.

## Configuration

Every variable, from [.env.example](.env.example). With nothing set the server still starts; `ninjaone_status_server` says what is missing. Typos fail closed.

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `NINJAONE_CLIENT_ID` | yes | | API client id. |
| `NINJAONE_CLIENT_SECRET` | yes | | API client secret. Never logged or returned. |
| `NINJAONE_REGION` | yes, unless `NINJAONE_BASE_URL` | | `us`, `us2`, `eu`, `ca` or `oc`. No default: a wrong guess sends the credential to the wrong instance. |
| `NINJAONE_BASE_URL` | no | | Instance origin. Overrides the region. https only. |
| `NINJAONE_SCOPES` | no | `monitoring` | OAuth scopes to request: `monitoring`, `management`, `control`. |
| `NINJAONE_ORG_ID` | no | | Default organization when a call omits `org`. The argument always wins. |
| `NINJAONE_ALLOWED_ORG_IDS` | no | | Hard boundary: comma-separated organization ids. |
| `NINJAONE_MODE` | no | `read` | `write` enables the write tier. |
| `NINJAONE_ALLOW_DESTRUCTIVE` | no | `false` | `true` also enables the destructive tier. Needs write mode. |
| `NINJAONE_WRITE_ALLOWLIST` | no | | Comma-separated write tool names. Every other write refuses. |
| `NINJAONE_TOOLSETS` | no | `default` | Which toolsets to list (see [Tools](#tools)). |
| `NINJAONE_MAX_CONCURRENCY` | no | `4` | Fan-out cap for cross-organization reads, 1 to 16. |
| `NINJAONE_ENV_FILE` | no | `~/.config/ninja-one-mcp/.env` | Credentials file path, or `none`. stdio only. |

Remote hosting adds the `MCP_*` transport settings in [LANES.md](LANES.md#3-environment-variables).

### Credentials file

Some hosts start MCP servers with a filtered environment. For those, put `KEY=VALUE` lines in `~/.config/ninja-one-mcp/.env`:

```bash
mkdir -p ~/.config/ninja-one-mcp
printf 'NINJAONE_CLIENT_ID=...\nNINJAONE_CLIENT_SECRET=...\nNINJAONE_REGION=us\n' > ~/.config/ninja-one-mcp/.env
chmod 600 ~/.config/ninja-one-mcp/.env
```

Only `NINJAONE_*` keys are read, the environment always wins over the file, and the file is ignored if other users can read it.

### 1Password

On macOS the stdio lanes (the `.mcpb`, the Claude Code and Codex plugins, `npx`) can take the credentials from a 1Password Environment, so the client ID and secret never sit in a host setting or a file. When `NINJAONE_CLIENT_ID` and `NINJAONE_CLIENT_SECRET` are both empty and the private file `~/Library/Application Support/Patrick King MCP/sources.json` has a `ninjaone` entry, the server runs `op run` for that entry's Environment in a short-lived child process and keeps only `NINJAONE_CLIENT_ID`, `NINJAONE_CLIENT_SECRET` and `NINJAONE_REGION`. A setting that is filled in always wins.

- The file and its folder must be private to you (chmod 600 and 700), or the step is skipped.
- The entry's `required` list names the fields that must come back, for example `["NINJAONE_CLIENT_ID", "NINJAONE_CLIENT_SECRET", "NINJAONE_REGION"]`.
- Values stay in process memory: never on disk, in a log or in a tool result. `ninjaone_status_server` reports which keys came from 1Password, never their values, and any problem.
- Set `NINJAONE_1PASSWORD=off` to skip it.

Order per key: host settings, then 1Password, then the credentials file.

## Safety model

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/gates-dark.svg">
  <img src="docs/assets/gates-light.svg" alt="Read tools always run. Write tools need NINJAONE_MODE=write. Destructive tools also need NINJAONE_ALLOW_DESTRUCTIVE=true. Every change takes confirm: true." width="880">
</picture>

- **Read only by default.** Write tools are listed but refuse until `NINJAONE_MODE=write`. The destructive tier (deletes, reboots, scripts, patch installs, full replacements, secret-bearing downloads and raw writes) also needs `NINJAONE_ALLOW_DESTRUCTIVE=true`. A refused tool names the setting and sends nothing.
- **Every write takes `confirm: true`**, on the call itself. Writes that touch many records return the exact request until `dry_run: false`, and writes read back and return `before` and `after`.
- **No guessed tenants.** Organization tools take `org` (an id or a unique part of the name); ambiguous names are refused with the candidates. `NINJAONE_ALLOWED_ORG_IDS` is a hard boundary: device filters are narrowed, device ids and rows are checked, and tools that cannot be scoped refuse, including the raw passthrough.
- **No credential in the transcript.** Credentials come from the environment, travel in a form body and a bearer header, never a query string, and are redacted from results, errors and logs. Secure custom field values are never requested; signed URLs come only from destructive-tier `download_*` tools with `reveal: true`.
- **Actions are never replayed.** Scripts, reboots, patch installs and service control are never retried, not even on 429. Every error ends with a `Next step:` line.
- **The real boundary is the credential.** The gates bind this server only; grant the API client only the scopes it needs. `monitoring` alone makes every write impossible.

`mutations.json` records each tool's blast radius and rollback.

## Tools

317 tools: 153 read, 3 interactive views, 105 write, 56 destructive. The default toolsets list 110 (80 read and views, 19 write, 11 destructive). Every tool, with its kind, is in [docs/TOOLS.md](docs/TOOLS.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/toolsets-dark.svg">
  <img src="docs/assets/toolsets-light.svg" alt="Bar chart of tools per toolset, split into read, write and destructive. The same per-kind counts are in the toolset table in docs/TOOLS.md." width="880">
</picture>

The chart's read, write and destructive counts for each toolset are in the [toolset table in docs/TOOLS.md](docs/TOOLS.md).

### Diagnostics (3)

| Tool | Kind | Does |
|---|---|---|
| `ninjaone_status_server` | read | Configuration and missing settings, no API call. |
| `ninjaone_status_gate` | read | Gate state and the settings that change it. |
| `ninjaone_test_connection` | read | One token request and one cheap authenticated call. |

### Toolsets (317)

`NINJAONE_TOOLSETS` picks what is listed: `all`, `default`, or a list such as `default,billing`. Toolsets only decide listing; annotations and gates never change with them.

| Toolset | Tools | Covers |
|---|---:|---|
| `core` | 16 | Diagnostics, skills, organizations, locations, find, fleet health. Always on. |
| `devices` | 27 | Device lists, search, profile, hardware, software, services, custom field values. |
| `alerts` | 7 | Alerts, activities, jobs. |
| `reports` | 23 | Fleet-wide `/v2/queries` reports: inventory, patches, antivirus, health, custom fields. |
| `actions` | 20 | Reboot, scripts, services, patch scan and apply, maintenance, approval. |
| `ticketing` | 14 | Tickets, boards, forms, comments, ticket contacts. |
| `views` | 3 | Interactive MCP Apps views: fleet, device, alerts. |
| `policies` | 16 | Policies, conditions, device roles, groups, script library, scheduled tasks. |
| `documentation` | 57 | Documents, templates, checklists, knowledge base. |
| `assets` | 40 | Asset tags, software licenses, relationships, related items, unmanaged devices. |
| `custom_fields` | 11 | Custom field definitions and global values. |
| `users` | 24 | Contacts, end users, technicians, roles. |
| `billing` | 31 | Accounts, agreements, invoices, products, ticket products. |
| `backup` | 8 | Backup jobs and usage, integrity checks, vulnerability scan groups. |
| `admin` | 18 | Webhook, notification channels, custom tabs, node roles, installers. |
| `api` | 2 | `ninjaone_api_get` (read) and `ninjaone_api_write` (destructive). |

The first seven are the default.

### Highlights

| Tool | Kind | Does |
|---|---|---|
| `ninjaone_report_fleet_health` | read | Every client in one call: devices, offline, health, pending and failed patches, alerts, AV threats. A failing client gets its own error row. |
| `ninjaone_get_device_profile` | read | Device record, last user, volumes, disks, CPUs, NICs, alerts and patch counts in one call. |
| `ninjaone_view_fleet`, `ninjaone_view_device`, `ninjaone_view_alerts` | read (view) | Interactive views where the host renders MCP Apps; JSON elsewhere. The Reset button calls the same gated tool the model would. |
| `ninjaone_reset_alert` | write | Reset one alert. |
| `ninjaone_api_write` | destructive | Raw POST, PUT, PATCH or DELETE for endpoints without a typed tool. |

### Resources and prompts

| Resource | What the agent reads |
|---|---|
| `ninjaone://docs/api-tips` | How the API behaves: scopes, regions, ids, paging, query reports, time units, errors, pitfalls. Source: [docs/api-tips.md](docs/api-tips.md). |
| `ninjaone://docs/platform-notes` | Platform rules behind the API: script limits, custom field inheritance, device lifecycle, knowledge base, integrations, and what has no API. Source: [docs/platform-notes.md](docs/platform-notes.md). |
| `ninjaone://docs/device-filters` | The `df` device filter syntax. |
| `ninjaone://docs/llms.txt` | Index of NinjaOne's public API and help documentation. |

All four are built into the server, so they work on every lane, including Cloudflare. Prompts: `fleet_triage`, `patch_review`, `device_triage`, `setup_check`.

### Skills

The [NinjaOne plugin](plugins/ninjaone/README.md) for Claude Code and Codex adds skills that encode the safe way to do common jobs. The server serves the same skills on every lane, `.mcpb` and remote included: `ninjaone_list_skills` lists them, `ninjaone_get_skill` returns one, and each is a resource at `skill://ninjaone/<name>/SKILL.md`. The source is `plugins/ninjaone/skills/<name>/SKILL.md`; `npm run gen` inlines it into the server.

| Skill | For |
|---|---|
| `ninjaone` | How to work with the tools: orient, scope, change safely. |
| `ninjaone-setup` | Connecting and troubleshooting the API client. |
| `fleet-triage` | The daily check across every client. |
| `patch-review` | Patch compliance and failures. |
| `device-investigation` | One device end to end. |
| `device-lifecycle` | Stage, track, retire and decommission devices. |
| `script-runbook` | Scripts, reboots, services and patch installs, run once and confirmed. |
| `alert-hygiene` | Stale and noisy alerts. |
| `client-review` | The monthly report for one client. |
| `custom-fields-docs` | Custom fields and documents. |
| `ticketing-workflow` | Ticket search, triage, notes and updates. |
| `remote-deploy` | Hosting on Azure or Cloudflare with per-caller roles. |
| `api-reference` | How the API works, and the passthrough for anything without a tool. |

## Remote hosting

The same server runs as a shared remote MCP endpoint, read only by default:

- **Azure Container Apps**, Entra ID sign-in, NinjaOne client id and secret in Key Vault: [docs/deploy-azure.md](docs/deploy-azure.md).
- **Cloudflare Workers**, Cloudflare Access or a bearer token: [docs/deploy-cloudflare.md](docs/deploy-cloudflare.md).
- **AWS ECS Fargate**, the same container image behind an ALB, secrets in Secrets Manager (manual steps): [docs/deploy-aws.md](docs/deploy-aws.md).

Every caller acts as the deployment's one NinjaOne API client, so use a `monitoring`-only client and `NINJAONE_ALLOWED_ORG_IDS` where you can.

**Per-caller roles.** Set `MCP_RBAC_READ_ROLE`, `MCP_RBAC_WRITE_ROLE` and `MCP_RBAC_DESTRUCTIVE_ROLE` to map Entra app roles (Azure) or Access groups (Cloudflare) to a tier. A caller's role can only narrow the deployment's gates, never widen them, and `ninjaone_status_gate` reports the caller's tier. `infra/scripts/entra-app.sh` creates the `NinjaOne.Read`, `NinjaOne.Write` and `NinjaOne.Destructive` app roles for you.

**API clients (OpenAI Responses, xAI).** Both call a remote MCP server from their own cloud, so they need a public HTTPS endpoint and a bearer token (`MCP_HTTP_AUTH=bearer`). Pass `allowed_tools` with the read tools you need: it keeps the tool list out of the model's context and stops a write from being offered at all. xAI has no per-call approval, so `allowed_tools` and the server's own gates are the controls there. The gates still apply whatever the client sends.

```json
{
  "type": "mcp",
  "server_label": "ninjaone",
  "server_url": "https://<your-host>/mcp",
  "authorization": "<bearer token from your secret manager>",
  "allowed_tools": ["ninjaone_list_organizations", "ninjaone_get_device_profile", "ninjaone_list_alerts"]
}
```

**Claude.ai and ChatGPT connectors** register themselves over OAuth (Client ID Metadata Documents, or dynamic client registration). Microsoft Entra ID supports neither, so give those clients an app registration made for them: add the callback URL the connector setup shows you as a redirect URI on an Entra app, and enter that app's client id in the connector's advanced settings. Claude Code takes the same client with `claude mcp add --client-id`. For Claude Desktop, the local `.mcpb` bundle is simpler.

Both deploy workflows are manual and off until `DEPLOY_AZURE_ENABLED` or `DEPLOY_CLOUDFLARE_ENABLED` is set. Lane rules: [LANES.md](LANES.md).

## Development

```bash
npm ci
npm run check          # typecheck, generated-file drift, tests, conformance, coverage, catalog, bundle, lane checks
npm run gen            # regenerate the docs index, body docs, views runtime, catalog, coverage and plugin bundle
npm run start:http     # local Streamable HTTP on 127.0.0.1:8080 (set MCP_HTTP_AUTH)
npm run pack:mcpb      # build/ninja-one-mcp.mcpb
```

Tests use `node:test` against loopback mocks only. The NinjaOne mock reproduces the API's dangerous behaviors, such as a policy PUT that replaces everything and a POST that fails after it may have applied, so a tool that would cause damage fails a test, not a tenant. Each tool is declared once as a route and goes through one engine (gate, scope, request, `before`, dry run, send, `after`, shape); [docs/DESIGN.md](docs/DESIGN.md) explains the decisions.

The banner, toolset chart and gates diagram in this README are generated from the built server by `npm run gen` ([scripts/visuals.mjs](scripts/visuals.mjs)), and `npm run check` fails if they drift.

Standard and review checklist: [STANDARD.md](STANDARD.md), [CHECKLIST.md](CHECKLIST.md). Agent instructions: [AGENTS.md](AGENTS.md). Contributing: [CONTRIBUTING.md](CONTRIBUTING.md). Accessibility: [ACCESSIBILITY.md](ACCESSIBILITY.md). All documentation: [docs/README.md](docs/README.md).

## Security

Report vulnerabilities privately through GitHub's [private vulnerability reporting](https://github.com/patrickking67/ninjaone-mcp/security/advisories/new), as described in [SECURITY.md](SECURITY.md). Never include credentials, tenant ids or client data in an issue.

## License

[MIT](LICENSE), 2026 Patrick King.

The NinjaOne name and the "n" mark used in the icon and banner belong to their owner and are used here only to identify the product this server connects to.

NinjaOne also runs its own hosted MCP server ([Katana AI](https://www.ninjaone.com/docs/ticketing/katana-ai-getting-started-with-the-model-context-protocol/)). This project is independent and open source. It is not affiliated with or endorsed by NinjaOne. NinjaOne is a trademark of its owner.
