import fs from "node:fs";
import path from "node:path";

const OWNER = process.env.GITHUB_REPOSITORY_OWNER || "SanketRohilla";
const TOKEN = process.env.GITHUB_TOKEN;

if (!TOKEN) {
  console.error("Missing GITHUB_TOKEN environment variable.");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: "application/vnd.github+json",
  "User-Agent": `${OWNER}-profile-pulse`,
};

async function ghGraphQL(query, variables = {}) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    throw new Error(`GraphQL error: ${JSON.stringify(json.errors || res.statusText)}`);
  }
  return json.data;
}

async function ghREST(endpoint) {
  const res = await fetch(`https://api.github.com${endpoint}`, { headers });
  if (!res.ok) {
    throw new Error(`REST error ${res.status} on ${endpoint}`);
  }
  return res.json();
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function smoothPath(points) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = Number((p1.x + (p2.x - p0.x) / 6).toFixed(1));
    const cp1y = Number((p1.y + (p2.y - p0.y) / 6).toFixed(1));
    const cp2x = Number((p2.x - (p3.x - p1.x) / 6).toFixed(1));
    const cp2y = Number((p2.y - (p3.y - p1.y) / 6).toFixed(1));
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const LANG_COLORS = {
  C: "#64748b",
  "C++": "#ec4899",
  ASL: "#f59e0b",
  Python: "#3b82f6",
  JavaScript: "#eab308",
  TypeScript: "#6366f1",
  "Objective-C": "#38bdf8",
  Rust: "#f97316",
  Kotlin: "#a855f7",
  Shell: "#10b981",
};

async function main() {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          totalCommitContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                date
              }
            }
          }
        }
      }
    }
  `;

  const data = await ghGraphQL(query, { login: OWNER });
  const cal = data.user.contributionsCollection.contributionCalendar;
  const weeks = cal.weeks.slice(-52);

  const reposAll = await ghREST(`/users/${OWNER}/repos?per_page=100`);
  let totalStars = 0;
  const langCounts = new Map();
  for (const r of reposAll) {
    totalStars += r.stargazers_count || 0;
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
  }

  const topLangs = [...langCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topLangName = topLangs.length ? topLangs[0][0] : "Multi-Lang";
  const langTotal = Math.max(1, topLangs.reduce((s, [, c]) => s + c, 0));

  const weeklyTotals = weeks.map((w) =>
    w.contributionDays.reduce((acc, d) => acc + d.contributionCount, 0)
  );
  const maxWeek = Math.max(1, ...weeklyTotals);

  const waveLeft = 36;
  const waveRight = 844;
  const waveTop = 104;
  const waveBottom = 166;
  const stepX = weeks.length > 1 ? (waveRight - waveLeft) / (weeks.length - 1) : 15;

  const points = weeklyTotals.map((val, idx) => {
    const x = Number((waveLeft + idx * stepX).toFixed(1));
    const y = Number((waveBottom - (val / maxWeek) * (waveBottom - waveTop)).toFixed(1));
    return { x, y };
  });

  const linePath = smoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${waveBottom} L ${points[0].x} ${waveBottom} Z`;
  const lastPt = points[points.length - 1];

  const allDays = weeks.flatMap((w) => w.contributionDays);
  const maxDay = Math.max(1, ...allDays.map((d) => d.contributionCount));

  function cellFill(count) {
    if (count === 0) return "#18181b";
    const ratio = count / maxDay;
    if (ratio < 0.25) return "#1e1b4b";
    if (ratio < 0.5) return "#3730a3";
    if (ratio < 0.75) return "#6366f1";
    return "#22d3ee";
  }

  let heatmapRects = "";
  const cellSize = 10.2;
  const cellGap = 5.25;
  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const cx = (36 + wi * (cellSize + cellGap)).toFixed(1);
      const cy = (182 + di * (cellSize + cellGap)).toFixed(1);
      heatmapRects += `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="3" fill="${cellFill(d.contributionCount)}" />\n`;
    });
  });

  // Stacked language bar (x=36..844, y=295, h=5) + legend at y=316
  let langBar = "";
  let bx = 36;
  const gapTotal = Math.max(0, (topLangs.length - 1) * 3);
  const availW = 808 - gapTotal;
  topLangs.forEach(([lang, count], idx) => {
    const w = idx === topLangs.length - 1 ? Math.max(6, 844 - bx) : Math.max(6, Math.round((count / langTotal) * availW));
    const col = LANG_COLORS[lang] || "#38bdf8";
    langBar += `<rect x="${bx}" y="295" width="${w}" height="5" rx="2.5" fill="${col}" />`;
    bx += w + 3;
  });

  let langLegend = "";
  let lx = 36;
  for (const [lang, count] of topLangs) {
    const pct = Math.round((count / langTotal) * 100);
    const col = LANG_COLORS[lang] || "#38bdf8";
    const label = `${escapeXml(lang)} ${pct}%`;
    langLegend += `<circle cx="${lx + 4}" cy="316" r="3.5" fill="${col}" />`;
    langLegend += `<text x="${lx + 12}" y="319.5" class="mono" fill="#a1a1aa" font-size="10.5">${label}</text>`;
    lx += 18 + label.length * 6.8 + 14;
  }

  const nowUtc = new Date().toISOString().slice(0, 10);
  const totalContribs = cal.totalContributions;
  const activeDays = allDays.filter((d) => d.contributionCount > 0).length;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 340" width="880" height="340" role="img" aria-label="Activity Pulse — ${escapeXml(OWNER)}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#09090b" />
      <stop offset="100%" stop-color="#0d1117" />
    </linearGradient>
    <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.35" />
      <stop offset="65%" stop-color="#06b6d4" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#06b6d4" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#818cf8" />
      <stop offset="55%" stop-color="#22d3ee" />
      <stop offset="100%" stop-color="#34d399" />
    </linearGradient>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes live { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
      .liveDot { animation: live 2s ease-in-out infinite; }
    </style>
  </defs>

  <rect x="1.5" y="1.5" width="877" height="337" rx="16" fill="url(#bg)" stroke="#27272a" stroke-width="1.2" />

  <!-- Bento Stats Row -->
  <g transform="translate(36, 20)">
    <rect x="0" y="0" width="192" height="56" rx="11" fill="#12141c" stroke="#27272a" />
    <text x="16" y="21" class="mono" font-size="10" fill="#71717a">CONTRIBUTIONS (1Y)</text>
    <text x="16" y="45" class="sans" font-size="20" font-weight="700" fill="#f4f4f5">${totalContribs}</text>

    <rect x="205" y="0" width="192" height="56" rx="11" fill="#12141c" stroke="#27272a" />
    <text x="221" y="21" class="mono" font-size="10" fill="#71717a">PUBLIC REPOS</text>
    <text x="221" y="45" class="sans" font-size="20" font-weight="700" fill="#f4f4f5">${reposAll.length}</text>

    <rect x="410" y="0" width="192" height="56" rx="11" fill="#12141c" stroke="#27272a" />
    <text x="426" y="21" class="mono" font-size="10" fill="#71717a">ACTIVE DAYS</text>
    <text x="426" y="45" class="sans" font-size="20" font-weight="700" fill="#f4f4f5">${activeDays}</text>

    <rect x="615" y="0" width="193" height="56" rx="11" fill="#12141c" stroke="#27272a" />
    <text x="631" y="21" class="mono" font-size="10" fill="#71717a">STARS · TOP LANG</text>
    <text x="631" y="45" class="sans" font-size="18" font-weight="700" fill="#22d3ee">${totalStars} ★ · ${escapeXml(topLangName)}</text>
  </g>

  <!-- Smooth Activity Curve -->
  <text x="36" y="96" class="mono" font-size="10" fill="#71717a">52-WEEK MOMENTUM</text>
  <line x1="36" y1="166" x2="844" y2="166" stroke="#27272a" />
  <path d="${areaPath}" fill="url(#areaGrad)" />
  <path d="${linePath}" fill="none" stroke="url(#lineGrad)" stroke-width="2.4" stroke-linecap="round" />
  <circle class="liveDot" cx="${lastPt.x}" cy="${lastPt.y}" r="4" fill="#34d399" />

  <!-- Heatmap -->
  ${heatmapRects}

  <!-- Language Bar & Footer -->
  ${langBar}
  ${langLegend}
  <text x="844" y="319.5" text-anchor="end" class="mono" font-size="10" fill="#71717a">Synced ${nowUtc} UTC</text>
</svg>
`;

  const outPath = path.resolve(process.cwd(), "assets", "pulse.svg");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, svg, "utf8");
  console.log(`Generated ${outPath} (contribs=${totalContribs}, repos=${reposAll.length}, stars=${totalStars}, activeDays=${activeDays})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
