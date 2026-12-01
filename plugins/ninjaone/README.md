# NinjaOne plugin

The NinjaOne plugin connects Claude Code and Codex to the NinjaOne RMM Public API v2. It bundles the [ninja-one-mcp](https://github.com/divergeitamplifyai/ninja-one-mcp) server as one self-contained file, so there is nothing else to install. It also ships these skills:

- `ninjaone`: how to work with the tools.
- `ninjaone-setup`: connecting and troubleshooting.
- `fleet-triage`: the daily check across clients.
- `patch-review`: patch compliance and failures.
- `device-investigation`: one device end to end.
- `device-lifecycle`: stage, track, retire and decommission devices.
- `script-runbook`: scripts, reboots, services and patch installs, run once and confirmed from activities.
- `alert-hygiene`: stale and noisy alerts, with resets only on your go-ahead.
- `client-review`: the monthly report for one client.
- `custom-fields-docs`: reading and updating custom fields and documents; secure values are never requested.
- `ticketing-workflow`: ticket search, triage, notes and updates.
- `remote-deploy`: hosting the server on Azure or Cloudflare, with per-caller roles.
- `api-reference`: how the API works, and the gated passthrough for anything without a tool.

It is read-only by default. Writes need write mode, and destructive actions need a second switch. Every change takes `confirm: true`.

## Install

Claude Code:

```bash
/plugin marketplace add divergeitamplifyai/ninja-one-mcp
/plugin install ninjaone@ninja-one-mcp
```

Claude Code asks for the client id, client secret, region, mode and toolsets. The secret goes to your system keychain.

Codex:

```bash
codex plugin marketplace add divergeitamplifyai/ninja-one-mcp
```

Then install NinjaOne from the plugin directory. Codex does not prompt for settings, so put the credentials in `~/.config/ninja-one-mcp/.env`:

```bash
mkdir -p ~/.config/ninja-one-mcp && printf 'NINJAONE_CLIENT_ID=...\nNINJAONE_CLIENT_SECRET=...\nNINJAONE_REGION=us\n' > ~/.config/ninja-one-mcp/.env && chmod 600 ~/.config/ninja-one-mcp/.env
```

Then ask: "Use NinjaOne to show fleet health across every client."

## Before you start

Create an API client in NinjaOne under Administration > Apps > API:

- Platform: API Services (machine-to-machine).
- Grant: Client Credentials.
- Scopes: grant only what you need. `monitoring` reads, `management` makes changes, `control` runs scripts and remote actions.

The full setup guide and configuration reference are in the [repository README](https://github.com/divergeitamplifyai/ninja-one-mcp#readme), and every tool is in [docs/TOOLS.md](https://github.com/divergeitamplifyai/ninja-one-mcp/blob/main/docs/TOOLS.md).

Independent open-source project by Patrick King, MIT licensed. Not affiliated with or endorsed by NinjaOne.
