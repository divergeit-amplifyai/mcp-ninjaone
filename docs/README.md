# Documentation

Start with the [README](../README.md) for install, configuration and the safety model. Everything else is here.

## Use it

| Document | Read it when |
|---|---|
| [TOOLS.md](TOOLS.md) | You want every tool, its toolset and its kind. Generated from the built server. |
| [api-tips.md](api-tips.md) | A result looks wrong, or you need the API's rules: scopes, regions, ids, paging, time units, errors. Agents read it as `ninjaone://docs/api-tips`. |
| [platform-notes.md](platform-notes.md) | You need the NinjaOne platform rules behind the API: script limits, custom field inheritance, device lifecycle, knowledge base, integrations. Agents read it as `ninjaone://docs/platform-notes`. |
| [Plugin README](../plugins/ninjaone/README.md) | You use Claude Code or Codex and want the skills. |

## Host it

| Document | Read it when |
|---|---|
| [deploy-azure.md](deploy-azure.md) | You run a shared endpoint on Azure Container Apps with Entra ID sign-in and app roles. |
| [deploy-cloudflare.md](deploy-cloudflare.md) | You run a shared endpoint on Cloudflare Workers behind Cloudflare Access. |
| [deploy-aws.md](deploy-aws.md) | You run a shared endpoint on AWS ECS Fargate from the same container image. Manual steps, not a checked lane. |
| [LANES.md](../LANES.md) | You want the rules every lane follows: settings, refusals, workflows. |

## Build on it

| Document | Read it when |
|---|---|
| [DESIGN.md](DESIGN.md) | You change a tool or the engine and want to know why it works the way it does. |
| [api-coverage.md](api-coverage.md) | You want to see which tool covers each operation in the NinjaOne spec. Generated. |
| [AGENTS.md](../AGENTS.md) | You are an AI agent, or you instruct one, working in this repository. |
| [STANDARD.md](../STANDARD.md), [CHECKLIST.md](../CHECKLIST.md) | You review a change against the server standard. |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | You open a pull request. |
| [CHANGELOG.md](../CHANGELOG.md) | You want to know what changed between releases. |

## Policies

[SECURITY.md](../SECURITY.md) for reporting vulnerabilities, [ACCESSIBILITY.md](../ACCESSIBILITY.md) for barriers and what has been checked, and [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md).

## Generated assets

`npm run gen` rebuilds these from the code, and `npm run check` fails when one is stale:

- `TOOLS.md`, `api-coverage.md`
- `assets/banner.svg`, `assets/toolsets-{light,dark}.svg`, `assets/gates-{light,dark}.svg` (from [scripts/visuals.mjs](../scripts/visuals.mjs))
- the plugin bundle in `plugins/ninjaone/server/`

The icon, `plugins/ninjaone/assets/icon.svg`, is the source for the PNG icons and the server's `serverInfo.icons`; a unit test keeps them in step.
