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

const LANG_COLORS = {
  C: "#555555",
  "C++": "#f34b7d",
  ASL: "#f59e0b",
  Python: "#3572A5",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  "Objective-C": "#438eff",
  Shell: "#89e051",
  Makefile: "#427819",
};

async function main() {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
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
        repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
          totalCount
          nodes {
            name
            stargazerCount
            primaryLanguage {
              name
              color
            }
          }
        }
      }
    }
  `;

  const data = await ghGraphQL(query, { login: OWNER });
  const user = data.user;
  const cal = user.contributionsCollection.contributionCalendar;
  const weeks = cal.weeks.slice(-52);

  // Also grab total public repos (including forks) + latest OrangeFox tag
  const reposAll = await ghREST(`/users/${OWNER}/repos?per_page=100`);
  let totalStars = 0;
  const langCounts = new Map();
  for (const r of reposAll) {
    totalStars += r.stargazers_count || 0;
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
  }

  let latestTag = "6.18.67";
  try {
    const rel = await ghREST(`/repos/${OWNER}/orangefox_device_xiaomi_tapas_618/releases/latest`);
    if (rel && rel.tag_name) latestTag = rel.tag_name;
  } catch {
    // keep default
  }

  // Weekly totals for oscilloscope waveform
  const weeklyTotals = weeks.map((w) =>
    w.contributionDays.reduce((acc, d) => acc + d.contributionCount, 0)
  );
  const maxWeek = Math.max(1, ...weeklyTotals);

  // Compute waveform path across x=[42..838], y=[105..165]
  const waveLeft = 42;
  const waveRight = 838;
  const waveTop = 104;
  const waveBottom = 166;
  const stepX = weeks.length > 1 ? (waveRight - waveLeft) / (weeks.length - 1) : 15;

  const points = weeklyTotals.map((val, idx) => {
    const x = waveLeft + idx * stepX;
    const norm = val / maxWeek;
    const y = waveBottom - norm * (waveBottom - waveTop);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), val };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${waveBottom} L ${points[0].x} ${waveBottom} Z`;
  const lastPt = points[points.length - 1];

  // Heatmap matrix below waveform: 52 cols x 7 rows, x=[42..838], y=[182..252]
  const cellSize = 10;
  const cellGap = 5.2;
  const hmX0 = 42;
  const hmY0 = 182;

  const allDays = weeks.flatMap((w) => w.contributionDays);
  const maxDay = Math.max(1, ...allDays.map((d) => d.contributionCount));

  function cellFill(count) {
    if (count === 0) return "#141b24";
    const ratio = count / maxDay;
    if (ratio < 0.25) return "#0e4429";
    if (ratio < 0.5) return "#006d32";
    if (ratio < 0.75) return "#26a641";
    return "#39d353";
  }

  let heatmapRects = "";
  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const cx = (hmX0 + wi * (cellSize + cellGap)).toFixed(1);
      const cy = (hmY0 + di * (cellSize + cellGap)).toFixed(1);
      const fill = cellFill(d.contributionCount);
      heatmapRects += `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="2.2" fill="${fill}" />\n`;
    });
  });

  // Top languages strip
  const topLangs = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const langTotal = Math.max(1, topLangs.reduce((s, [, c]) => s + c, 0));

  let langChips = "";
  let lx = 42;
  for (const [lang, count] of topLangs) {
    const pct = Math.round((count / langTotal) * 100);
    const col = LANG_COLORS[lang] || "#38bdf8";
    langChips += `<circle cx="${lx}" cy="296" r="4" fill="${col}" />`;
    const label = `${escapeXml(lang)} ${pct}%`;
    langChips += `<text x="${lx + 9}" y="300" class="mono" fill="#cbd5e1" font-size="11">${label}</text>`;
    lx += 18 + label.length * 7.2 + 12;
  }

  const nowUtc = new Date().toISOString().slice(0, 10);
  const totalContribs = cal.totalContributions;
  const publicRepoCount = reposAll.length;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 322" width="880" height="322" role="img" aria-label="Pipeline Pulse — ${escapeXml(OWNER)} GitHub Telemetry">
  <defs>
    <linearGradient id="pulseBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090d14" />
      <stop offset="100%" stop-color="#0c121b" />
    </linearGradient>
    <linearGradient id="waveArea" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#00e5ff" stop-opacity="0.01" />
    </linearGradient>
    <linearGradient id="waveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="60%" stop-color="#22d3ee" />
      <stop offset="100%" stop-color="#34d399" />
    </linearGradient>
    <filter id="pulseGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="2.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <style>
      .label { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 10px; fill: #64748b; letter-spacing: 0.6px; }
      .val { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-weight: 700; font-size: 19px; fill: #f1f5f9; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes liveDot {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.35; }
      }
      .live { animation: liveDot 1.8s ease-in-out infinite; }
    </style>
  </defs>

  <rect x="2" y="2" width="876" height="318" rx="14" fill="url(#pulseBg)" stroke="#1f2937" stroke-width="1.5" />

  <!-- Top telemetry KPI strip -->
  <g transform="translate(42, 22)">
    <rect x="0" y="0" width="188" height="54" rx="9" fill="#06090e" stroke="#1e293b" />
    <text x="14" y="20" class="label">CONTRIBUTIONS (1Y)</text>
    <text x="14" y="43" class="val">${totalContribs}</text>

    <rect x="202" y="0" width="188" height="54" rx="9" fill="#06090e" stroke="#1e293b" />
    <text x="216" y="20" class="label">PUBLIC REPOSITORIES</text>
    <text x="216" y="43" class="val">${publicRepoCount}</text>

    <rect x="404" y="0" width="188" height="54" rx="9" fill="#06090e" stroke="#1e293b" />
    <text x="418" y="20" class="label">TOTAL STARS</text>
    <text x="418" y="43" class="val">${totalStars}</text>

    <rect x="606" y="0" width="190" height="54" rx="9" fill="#06090e" stroke="#1e293b" />
    <text x="620" y="20" class="label">LATEST RELEASE</text>
    <text x="620" y="42" class="mono" font-size="15" font-weight="700" fill="#34d399">${escapeXml(latestTag)}</text>
  </g>

  <!-- Oscilloscope weekly waveform -->
  <text x="42" y="96" class="label">52-WEEK ACTIVITY OSCILLOSCOPE</text>
  <line x1="42" y1="135" x2="838" y2="135" stroke="#162030" stroke-dasharray="3 4" />
  <line x1="42" y1="166" x2="838" y2="166" stroke="#1e293b" />
  <path d="${areaPath}" fill="url(#waveArea)" />
  <path d="${linePath}" fill="none" stroke="url(#waveStroke)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
  <circle class="live" cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" fill="#34d399" filter="url(#pulseGlow)" />

  <!-- Silicon die contribution matrix -->
  ${heatmapRects}

  <!-- Bottom language breakdown + timestamp -->
  ${langChips}
  <text x="838" y="300" text-anchor="end" class="mono" fill="#64748b" font-size="10.5">Updated ${nowUtc} UTC · GitHub Actions</text>
</svg>
`;

  const outPath = path.resolve(process.cwd(), "assets", "pipeline-pulse.svg");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, svg, "utf8");
  console.log(`Generated ${outPath} (contribs=${totalContribs}, repos=${publicRepoCount}, stars=${totalStars}, latest=${latestTag})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
