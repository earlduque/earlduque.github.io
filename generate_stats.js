const fs = require('fs');
const path = require('path');

// ============================================
// Pre-render the homepage stats
// ============================================
// The table in overall-stats.md is the source of truth. This writes the four
// headline totals and their per-platform breakdowns between the markers in
// index.html. Do not hand-edit that block: edit the table and re-run
// `node generate_stats.js`.

const statsPath = path.join(__dirname, 'overall-stats.md');
const indexPath = path.join(__dirname, 'index.html');
const START = '<!-- stats:start -->';
const END = '<!-- stats:end -->';

// `row` is matched against the start of the table's Metric column
const METRICS = [
  { id: 'views', label: 'views', row: 'Total Views' },
  { id: 'likes', label: 'likes', row: 'Total Likes' },
  { id: 'followers', label: 'followers', row: 'Followers' },
  { id: 'watch-hours', label: 'watch hours', row: 'Watch Time' },
];

// Matched against the start of each column heading
const PLATFORMS = [
  { name: 'Instagram', icon: 'fab fa-instagram' },
  { name: 'TikTok', icon: 'fab fa-tiktok' },
  { name: 'Facebook', icon: 'fab fa-facebook' },
  { name: 'YouTube', icon: 'fab fa-youtube' },
  { name: 'LinkedIn', icon: 'fab fa-linkedin' },
];

const fail = (message) => {
  console.error(`${message}\nindex.html was not changed.`);
  process.exit(1);
};

// "~682.0K hrs" -> 682000. Cells without a number ("—", "(shared account)")
// give null and are left out of the breakdown.
const parseCell = (cell) => {
  const match = cell.match(/(\d[\d,]*(?:\.\d+)?)\s*([KM])?/);
  if (!match) return null;
  const scale = { K: 1e3, M: 1e6 }[match[2]] || 1;
  return parseFloat(match[1].replace(/,/g, '')) * scale;
};

const formatTotal = (n) =>
  n >= 999500 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1e3)}K`;

const formatPart = (n) => {
  if (n >= 99950) return formatTotal(n);
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
};

const table = fs
  .readFileSync(statsPath, 'utf8')
  .split(/\r?\n/)
  .filter((line) => line.startsWith('|'))
  .map((line) =>
    line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.replace(/\*\*/g, '').trim())
  );
const headings = (table[0] || []).map((h) => h.replace(/^\[/, ''));

const findColumn = (name) => {
  const column = headings.findIndex((h) => h.startsWith(name));
  if (column === -1) fail(`No "${name}" column in overall-stats.md.`);
  return column;
};
const totalColumn = findColumn('Total');
const platforms = PLATFORMS.map((p) => ({ ...p, column: findColumn(p.name) }));

const metrics = METRICS.map((metric) => {
  const row = table.find((cells) => cells[0].startsWith(metric.row));
  if (!row) fail(`No "${metric.row}" row in overall-stats.md.`);

  const total = parseCell(row[totalColumn]);
  const parts = platforms
    .map((p) => ({ ...p, value: parseCell(row[p.column]) }))
    .filter((p) => p.value !== null)
    .sort((a, b) => b.value - a.value);

  const sum = parts.reduce((acc, p) => acc + p.value, 0);
  // The slack only covers rounding in the compact "682.0K" cells
  if (!total || Math.abs(sum - total) > total * 0.001) {
    fail(`"${metric.row}": platforms add up to ${sum}, but the total is ${total}.`);
  }
  return { ...metric, total, parts };
});

const renderButton = (m) => `          <button
            type="button"
            class="stat"
            aria-expanded="false"
            aria-controls="stats-${m.id}"
          >
            <span class="stat-value">${formatTotal(m.total)}</span>
            <span class="stat-label">${m.label}</span>
          </button>`;

const renderPart = (part, max) => `              <li class="breakdown-row">
                <i class="${part.icon}" aria-hidden="true"></i>
                <span class="breakdown-name">${part.name}</span>
                <span class="breakdown-track">
                  <span class="breakdown-bar" style="width:${((part.value / max) * 100).toFixed(1)}%"></span>
                </span>
                <span class="breakdown-value">${formatPart(part.value)}</span>
              </li>`;

const renderPanel = (m) => `            <ul class="breakdown" id="stats-${m.id}" aria-label="${m.label} by platform" hidden>
${m.parts.map((p) => renderPart(p, m.parts[0].value)).join('\n')}
            </ul>`;

const block = `        <div class="stats-banner">
${metrics.map(renderButton).join('\n')}
        </div>
        <div class="stats-panel">
          <div class="stats-panel-inner">
${metrics.map(renderPanel).join('\n')}
          </div>
        </div>`;

const html = fs.readFileSync(indexPath, 'utf8');
const start = html.indexOf(START);
const end = html.indexOf(END);
if (start === -1 || end < start) fail(`Missing ${START} / ${END} in index.html.`);

fs.writeFileSync(
  indexPath,
  `${html.slice(0, start + START.length)}\n${block}\n        ${html.slice(end)}`
);

metrics.forEach((m) =>
  console.log(
    `${formatTotal(m.total)} ${m.label}: ` +
      m.parts.map((p) => `${p.name} ${formatPart(p.value)}`).join(', ')
  )
);
