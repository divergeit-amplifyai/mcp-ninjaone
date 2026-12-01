---
name: remote-deploy
description: Choose and run a remote deployment of the NinjaOne MCP server - Azure Container Apps with Entra ID or a Cloudflare Worker with Cloudflare Access - including secrets, gates, per-caller RBAC roles and connecting clients. Use when the user wants the server hosted for a team, asks about Azure or Cloudflare deployment, remote MCP, Entra or Access sign-in, or who on a deployment may write.
---

# Remote deployment

The same server runs remotely over Streamable HTTP, stateless, with one endpoint `POST /mcp`. Read these before doing anything:

- `LANES.md`: the shared lane model and the settings every lane uses.
- `docs/deploy-azure.md`: lane (d), Azure Container Apps, Entra ID sign-in, Key Vault, `azd up`.
- `docs/deploy-cloudflare.md`: lane (e), a Cloudflare Worker behind Cloudflare Access, `wrangler` secrets.

## Choose a lane

| Need | Lane |
|---|---|
| The team signs in with Microsoft Entra ID, secrets in Key Vault, logs in Log Analytics | Azure |
| The team already uses Cloudflare Zero Trust, edge hosting, no container | Cloudflare (plan on Workers Paid: the docs measured 3 to 6 ms CPU per request) |
| Clients that cannot do OAuth | Either, with `MCP_HTTP_AUTH=bearer` and a token of 32+ characters |
| Claude Desktop | Neither; use the local `.mcpb` bundle (Entra has no dynamic client registration) |

Recommend one, say why in a line, and follow that doc step by step.

## Rules that hold in both lanes

- The caller's token only proves who may use the server. NinjaOne is always called with the deployment's own API client. Every caller acts as that one identity.
- Gates come from the deployment, never the request: `NINJAONE_MODE`, `NINJAONE_ALLOW_DESTRUCTIVE`, `NINJAONE_SCOPES`, `NINJAONE_ALLOWED_ORG_IDS`, `NINJAONE_TOOLSETS`. Committed defaults are read only with the `monitoring` scope.
- Without `MCP_HTTP_AUTH` the container exits and the Worker answers 503. It fails closed.
- Secrets never go in committed files or chat: `azd env set-secret` (Azure) or `npx wrangler secret put` (Cloudflare). Ask the user to run these themselves.
- Deploy workflows are manual and gated (`DEPLOY_AZURE_ENABLED`, `DEPLOY_CLOUDFLARE_ENABLED`) and end with a smoke test that an unauthenticated `POST /mcp` answers 401.

## Per-caller RBAC

A deployment can map caller roles to a tool tier. See "Per-caller RBAC" in each deploy doc.

- `MCP_RBAC_READ_ROLE`, `MCP_RBAC_WRITE_ROLE`, `MCP_RBAC_DESTRUCTIVE_ROLE` name the role or group for each tier.
- Azure: roles come from the Entra token's `roles` claim (app roles); group ids in `groups` also match. `infra/scripts/entra-app.sh` creates `NinjaOne.Read`, `NinjaOne.Write` and `NinjaOne.Destructive` and sets the variables. Assign them under Enterprise applications > Users and groups.
- Cloudflare: groups come from the Access token's `groups` or `custom.groups`. Access does not add groups by default; the identity provider needs a `groups` claim. Service tokens carry no groups.
- A caller gets the highest tier among the roles they hold. If `MCP_RBAC_READ_ROLE` is set, a caller with none of the mapped roles is refused with 403; if it is unset, such a caller gets read only.
- RBAC only narrows. A caller mapped to destructive still cannot write while the deployment has `NINJAONE_MODE=read` or `NINJAONE_ALLOW_DESTRUCTIVE=false`.
- It needs `MCP_HTTP_AUTH=entra` or `access`. With bearer or none, any `MCP_RBAC_*` setting is fatal (the container stops, the Worker answers 503). The three names must differ.
- `ninjaone_status_gate` reports the caller's tier as `caller_tier`. A refused write names the role to ask for.
- This feature is new. Check the deploy docs for the current behavior before relying on it.

## Connect a client

- Azure: `claude mcp add --transport http ninjaone https://<app>.<region>.azurecontainerapps.io/mcp`; VS Code finds sign-in from the protected resource metadata.
- Cloudflare: follow the client section of `docs/deploy-cloudflare.md` for Access login or a service token.

## Safety

Deploying, provisioning, rotating secrets and opening write gates change shared infrastructure. Each one needs the user's explicit go-ahead. Never print or echo a secret, token or Access assertion.
