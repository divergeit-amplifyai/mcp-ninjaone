// SVG visuals for the README, built from the same data as docs/TOOLS.md so the
// numbers in the pictures can never drift from the code. Called by
// scripts/gen-catalog.mjs, which writes them to docs/assets/ and checks them in CI.
//
// Brand colors are NinjaOne navy and green, taken from the icon in
// plugins/ninjaone/assets/icon.svg. Each chart has a light and a dark file;
// the README picks one with <picture> and prefers-color-scheme.

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export const THEMES = {
  light: {
    bg: '#FFFFFF',
    panel: '#F4F7F9',
    text: '#0B1F2E',
    muted: '#536472',
    line: '#D5DEE5',
    off: '#E4EAEE',
    read: '#053856',
    write: '#9C6700',
    destructive: '#B42318',
  },
  dark: {
    bg: '#0B1620',
    panel: '#112331',
    text: '#E8EEF2',
    muted: '#9AABB8',
    line: '#24384A',
    off: '#1A2C3B',
    read: '#04FF88',
    write: '#F2B544',
    destructive: '#F2806F',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function svg(width, height, title, desc, body, bg) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="t d">` +
    `<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>` +
    `<rect width="${width}" height="${height}" rx="12" fill="${bg}"/>` +
    body +
    '</svg>\n'
  );
}

const text = (x, y, s, { size = 14, fill, weight = 400, anchor = 'start', font = FONT } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;

/** The README banner: navy in both themes, so one file serves both. */
export function banner({ total, read, write, destructive }) {
  const W = 880;
  const H = 220;
  const body =
    `<rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="#053856"/>` +
    `<path d="M${W - 260} 0H${W - 16}a16 16 0 0 1 16 16V${H - 16}a16 16 0 0 1-16 16H${W - 420}Z" fill="#0A4A70"/>` +
    `<g transform="translate(48 50) scale(0.5)"><rect width="240" height="240" rx="22" fill="#0B2F47"/><path fill="#04FF88" d="M66 75 94.5 60.5H95V174H66ZM95 84C100 71 113 63 131 63 157 63 173 79 173 106V174H144V113C144 98 134 89.5 121 89.5 107 89.5 95 99 95 118Z"/></g>` +
    text(196, 96, 'NinjaOne MCP server', { size: 38, fill: '#FFFFFF', weight: 700 }) +
    text(198, 132, 'Every NinjaOne API call. None by accident.', { size: 20, fill: '#04FF88', weight: 600 }) +
    text(198, 172, `${total} tools  |  ${read} read  |  ${write} write  |  ${destructive} destructive  |  read only by default`, {
      size: 15,
      fill: '#B9CCDA',
      font: MONO,
    });
  return svg(W, H, 'NinjaOne MCP server', `${total} tools for the NinjaOne Public API v2, read only by default.`, body, '#053856');
}

/** Stacked bars: tools per toolset, split by kind. */
export function toolsetChart(rows, toolsets, defaults, theme) {
  const c = THEMES[theme];
  const names = Object.keys(toolsets).filter((n) => rows.some((r) => r.toolset === n));
  const data = names.map((name) => {
    const group = rows.filter((r) => r.toolset === name);
    return {
      name,
      isDefault: defaults.includes(name),
      read: group.filter((r) => r.kind === 'read').length,
      write: group.filter((r) => r.kind === 'write').length,
      destructive: group.filter((r) => r.kind === 'destructive').length,
    };
  });
  const max = Math.max(...data.map((d) => d.read + d.write + d.destructive));
  const W = 880;
  const left = 170;
  const right = 56;
  const top = 76;
  const rowH = 26;
  const barW = W - left - right;
  const H = top + data.length * rowH + 40;
  const scale = barW / max;

  let body = text(28, 38, 'Tools by toolset', { size: 18, fill: c.text, weight: 700 });
  let lx = W - 28;
  for (const [kind, label] of [
    ['destructive', 'destructive'],
    ['write', 'write'],
    ['read', 'read'],
  ]) {
    const w = label.length * 7.6 + 22;
    lx -= w;
    body += `<rect x="${lx}" y="27" width="12" height="12" rx="3" fill="${c[kind]}"/>` + text(lx + 18, 38, label, { size: 13, fill: c.muted });
  }
  body += text(28, 60, 'Bold toolsets are listed by default. NINJAONE_TOOLSETS changes the list, never the gates.', { size: 12.5, fill: c.muted });

  data.forEach((d, i) => {
    const y = top + i * rowH;
    if (i % 2 === 0) body += `<rect x="16" y="${y - 3}" width="${W - 32}" height="${rowH}" rx="6" fill="${c.panel}"/>`;
    body += text(28, y + 15, d.name, { size: 13.5, fill: d.isDefault ? c.text : c.muted, weight: d.isDefault ? 700 : 400, font: MONO });
    let x = left;
    for (const kind of ['read', 'write', 'destructive']) {
      const w = d[kind] * scale;
      if (w > 0) body += `<rect x="${x.toFixed(1)}" y="${y + 3}" width="${Math.max(w - 1, 1).toFixed(1)}" height="14" rx="3" fill="${c[kind]}"/>`;
      x += w;
    }
    body += text(x + 8, y + 15, d.read + d.write + d.destructive, { size: 12.5, fill: c.muted });
  });
  const total = rows.length;
  body += text(28, H - 14, `${total} tools across ${data.length} toolsets. Generated from the built server by scripts/gen-catalog.mjs.`, {
    size: 12,
    fill: c.muted,
  });
  return svg(W, H, 'Tools by toolset', data.map((d) => `${d.name}: ${d.read} read, ${d.write} write, ${d.destructive} destructive`).join('; '), body, c.bg);
}

/** The two write gates: what each tier needs before it runs. */
export function gatesDiagram(counts, theme) {
  const c = THEMES[theme];
  const W = 880;
  const H = 250;
  const left = 200;
  const g1 = 420;
  const g2 = 660;
  const end = W - 32;
  const tiers = [
    { kind: 'read', label: 'read', n: counts.read, from: left, note: 'always runs' },
    { kind: 'write', label: 'write', n: counts.write, from: g1, note: 'runs with confirm: true' },
    { kind: 'destructive', label: 'destructive', n: counts.destructive, from: g2, note: 'runs with confirm: true' },
  ];
  let body = text(28, 38, 'Two gates for anything that changes a device', { size: 18, fill: c.text, weight: 700 });
  for (const [x, label] of [
    [g1, 'NINJAONE_MODE=write'],
    [g2, 'NINJAONE_ALLOW_DESTRUCTIVE=true'],
  ]) {
    body += `<line x1="${x}" y1="66" x2="${x}" y2="${H - 40}" stroke="${c.text}" stroke-width="2" stroke-dasharray="4 4"/>`;
    body += text(x, 62, label, { size: 12.5, fill: c.text, weight: 600, anchor: 'middle', font: MONO });
  }
  tiers.forEach((t, i) => {
    const y = 92 + i * 46;
    body += text(28, y + 17, t.label, { size: 15, fill: c.text, weight: 700 });
    body += text(128, y + 17, `${t.n} tools`, { size: 13, fill: c.muted });
    if (t.from > left) {
      body += `<rect x="${left}" y="${y + 4}" width="${t.from - left - 6}" height="18" rx="4" fill="${c.off}"/>`;
      body += text(left + 10, y + 17, 'refused, nothing sent', { size: 12, fill: c.muted });
    }
    body += `<rect x="${t.from + 6}" y="${y + 4}" width="${end - t.from - 6}" height="18" rx="4" fill="${c[t.kind]}"/>`;
    body += text(t.from + 16, y + 17, t.note, { size: 12, fill: theme === 'dark' && t.kind === 'read' ? '#053856' : theme === 'light' && t.kind === 'read' ? '#FFFFFF' : c.bg, weight: 600 });
  });
  body += text(28, H - 14, 'Gates bind these tools only. A NinjaOne API client with just the monitoring scope makes every write impossible.', {
    size: 12,
    fill: c.muted,
  });
  return svg(
    W,
    H,
    'Two write gates',
    `${counts.read} read tools always run. ${counts.write} write tools need NINJAONE_MODE=write. ${counts.destructive} destructive tools also need NINJAONE_ALLOW_DESTRUCTIVE=true. Every change takes confirm: true.`,
    body,
    c.bg,
  );
}

