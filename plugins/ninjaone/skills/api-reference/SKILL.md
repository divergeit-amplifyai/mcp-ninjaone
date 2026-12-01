---
name: api-reference
description: Answer how the NinjaOne Public API works and reach operations no typed tool covers - read the API tips and device filter resources, map the question to a spec operation, then use the gated passthrough tools ninjaone_api_get or ninjaone_api_write. Use when the user asks how a NinjaOne API call, scope, filter, paging or time field works, or wants something the ninjaone_* tools do not do.
---

# NinjaOne API reference

## 1. Read the references first

- `ninjaone://docs/api-tips`: auth and scopes, regions, ids, paging, the `/v2/queries` reports, time units, custom fields, activities, error codes and pitfalls.
- `ninjaone://docs/platform-notes`: platform rules behind the API (script limits, custom field inheritance, device lifecycle, knowledge base, integrations) and features with no API at all.
- `ninjaone://docs/device-filters`: the `df` syntax.
- `ninjaone://docs/llms.txt`: links to NinjaOne's API reference and help articles.

Answer from these. If they do not cover it, say so rather than guessing.

## 2. Look for a typed tool

315 spec operations, 302 with typed tools. Prefer a typed tool: it pages, holds the organization boundary, shapes results, reads back, and dry-runs wide writes. Check the tool list for a matching verb and noun before going raw. Some toolsets are off by default (`policies`, `documentation`, `assets`, `custom_fields`, `users`, `billing`, `backup`, `admin`, `api`); `ninjaone_status_server` shows which are on. A hidden tool needs the operator to add its toolset to `NINJAONE_TOOLSETS`.

The 13 operations with no typed tool are multipart uploads (`uploadTempAttachments`, `uploadKnowledgeBaseArticles`, `createRelatedItem`, `updateScanGroup`) and UI configuration (custom tab order, display and rename; node role create, update and delete).

## 3. Use the passthrough

Needs the `api` toolset.

- `ninjaone_api_get` (read): any GET under `/v2/`. `path` is the path only, such as `/v2/custom-fields`; put parameters in `query`, such as `{"pageSize": 100, "df": "org = 12"}`. It does not page for you: follow the endpoint's own cursor.
- `ninjaone_api_write` (destructive tier): POST, PUT, PATCH or DELETE under `/v2/`. Needs `NINJAONE_MODE=write`, `NINJAONE_ALLOW_DESTRUCTIVE=true` and `confirm: true`. Nothing checks what it changes, and it is never retried.

Both refuse while `NINJAONE_ALLOWED_ORG_IDS` is set, refuse signed-URL and secure routes, and force `showSecureValues` off.

Before `ninjaone_api_write`: show the method, path and body, explain what it changes and that there is no read-back or undo, and get an explicit go-ahead. Read the record with `ninjaone_api_get` first when you can, and keep it as the before. Never use the passthrough to get around a refusal from a typed tool or a gate.
