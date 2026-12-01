/**
 * The server icon, advertised in serverInfo.icons on every lane (stdio, Desktop
 * bundle, plugin, Azure and Cloudflare). A data URI, so no client fetches it
 * from the network. Keep it byte-identical to plugins/ninjaone/assets/icon.svg;
 * test/unit.test.mjs checks.
 */
export const SERVER_ICONS = [
  {
    src: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNDAgMjQwIiB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiI+PHJlY3Qgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHJ4PSIyMiIgZmlsbD0iIzA1Mzg1NiIvPjxwYXRoIGZpbGw9IiMwNEZGODgiIGQ9Ik02NiA3NSA5NC41IDYwLjVIOTVWMTc0SDY2Wk05NSA4NEMxMDAgNzEgMTEzIDYzIDEzMSA2MyAxNTcgNjMgMTczIDc5IDE3MyAxMDZWMTc0SDE0NFYxMTNDMTQ0IDk4IDEzNCA4OS41IDEyMSA4OS41IDEwNyA4OS41IDk1IDk5IDk1IDExOFoiLz48L3N2Zz4K',
    mimeType: 'image/svg+xml',
    sizes: ['any'],
  },
];
