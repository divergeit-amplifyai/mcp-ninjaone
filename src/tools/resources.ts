/**
 * MCP resources: reference material an agent can read without a tool call.
 *
 *  - ninjaone://docs/llms.txt         NinjaOne public docs index (llms.txt, inlined at build time)
 *  - ninjaone://docs/device-filters   the df syntax, condensed
 *  - ninjaone://docs/platform-notes   platform rules behind the API: scripts, custom fields, lifecycle, docs, integrations
 *  - ninjaone://docs/api-tips         how the NinjaOne API behaves: auth, ids, paging, time, errors (docs/api-tips.md)
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { API_TIPS, LLMS_TXT, PLATFORM_NOTES } from '../generated/llms.js';

export const DEVICE_FILTERS = `# NinjaOne device filters (df)

Terms are joined with AND (also "and" or "&&"). There is no OR and no grouping.

- org / organization: = 1, != 1, in (1,2), nin (1,2)
- loc / location: = 1, in (1,2), nin (1,2)
- role: = 1, in (1,10), nin (1,10)
- id: = 1, in (1,2)
- class: = WINDOWS_SERVER, in (WINDOWS_SERVER,MAC_SERVER). Classes include WINDOWS_SERVER, WINDOWS_WORKSTATION, LINUX_SERVER, LINUX_WORKSTATION, MAC, MAC_SERVER, VMWARE_VM_HOST, VMWARE_VM_GUEST, HYPERV_VMM_HOST, HYPERV_VMM_GUEST, CLOUD_MONITOR_TARGET, ANDROID, APPLE_IOS and NMS_* types.
- status: = APPROVED, = PENDING
- online, offline (bare keywords)
- created: = 2026-01-01, before 2026-01-01, after 2026-01-01 (yyyyMMdd, yyyy-MM-dd or ISO-8601)
- group: = 5 (saved search id)

Examples:
- "org = 12 AND offline"
- "class = WINDOWS_SERVER AND status = APPROVED"
- "created after 2026-07-01 AND created before 2026-09-30"

When NINJAONE_ALLOWED_ORG_IDS is set this server appends "AND org in (...)" to every filter, which can only narrow it.

Source: https://app.ninjarmm.com/apidocs-beta/articles/devices/device-filters.md
`;

export function registerResources(server: McpServer): void {
  server.registerResource(
    'ninjaone_docs_index',
    'ninjaone://docs/llms.txt',
    { description: 'Index of NinjaOne public API and help documentation (llms.txt format).', mimeType: 'text/markdown' },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: LLMS_TXT }] }),
  );
  server.registerResource(
    'ninjaone_device_filters',
    'ninjaone://docs/device-filters',
    { description: 'NinjaOne device filter (df) syntax with examples.', mimeType: 'text/markdown' },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: DEVICE_FILTERS }] }),
  );
  server.registerResource(
    'ninjaone_api_tips',
    'ninjaone://docs/api-tips',
    {
      description: 'NinjaOne API reference tips: scopes, regions, ids, paging, query reports, time units, custom fields, activities, errors and pitfalls. Read before using the passthrough or when a result looks wrong.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: API_TIPS }] }),
  );
  server.registerResource(
    'ninjaone_platform_notes',
    'ninjaone://docs/platform-notes',
    {
      description:
        'NinjaOne platform rules behind the API: script limits, custom field inheritance and CLI, device lifecycle states, knowledge base archiving, integrations (antivirus, IT Glue, PSA, Intune, vulnerability imports) and what has no API.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: PLATFORM_NOTES }] }),
  );
}
