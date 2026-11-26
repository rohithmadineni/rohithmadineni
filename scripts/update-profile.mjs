// Refreshes the dynamic parts of the profile. Run daily by the
// update-profile workflow. Zero dependencies (Node 18+).
//
//   assets/stats.svg      animated stats + language bars
//   README.md             "recently active" list between the markers
//
// Only public data is used, so nothing about private repos leaks.
import { readFileSync, writeFileSync } from "node:fs";

const USER = process.env.GITHUB_USER || "rohithmadineni";
const TOKEN = process.env.GITHUB_TOKEN;
const root = new URL("../", import.meta.url);

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "profile-readme-updater",
      ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const user = await gh(`/users/${USER}`);
const repos = (await gh(`/users/${USER}/repos?per_page=100&type=owner&sort=pushed`)).filter(
  (r) => !r.fork && r.name !== USER,
);

// ---- languages (bytes across non-fork public repos) ----
const bytes = {};
for (const r of repos) {
  const langs = await gh(`/repos/${USER}/${r.name}/languages`);
  for (const [l, b] of Object.entries(langs)) bytes[l] = (bytes[l] || 0) + b;
}
const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
const top = Object.entries(bytes)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([name, b]) => ({ name, pct: (b / total) * 100 }));

const COLORS = ["#7ee7ff", "#b794f6", "#ff7eb6", "#ffd166", "#6ee7b7"];
const stars = repos.reduce((a, r) => a + r.stargazers_count, 0);

// ---- stats.svg ----
const W = 700;
const tiles = [
  ["Public repos", repos.length],
  ["Stars", stars],
  ["Followers", user.followers],
  ["Languages", Object.keys(bytes).length],
];
const tileSvg = tiles
  .map(([label, value], i) => {
    const x = 30 + i * 165;
    return `<g style="animation: pop .6s ${0.1 + i * 0.12}s both">
      <text x="${x}" y="62" class="num">${value}</text>
      <text x="${x}" y="84" class="lbl">${esc(label)}</text></g>`;
  })
  .join("\n    ");

const barSvg = top
  .map((l, i) => {
    const y = 130 + i * 30;
    const full = 430;
    const w = Math.max(4, (l.pct / 100) * full);
    return `<g style="animation: pop .5s ${0.5 + i * 0.1}s both">
      <text x="30" y="${y + 12}" class="lang">${esc(l.name)}</text>
      <rect x="150" y="${y}" width="${full}" height="14" rx="7" fill="#ffffff" fill-opacity="0.07"/>
      <rect x="150" y="${y}" height="14" rx="7" fill="${COLORS[i]}" width="0">
        <animate attributeName="width" from="0" to="${w.toFixed(1)}" dur="1.1s" begin="${0.6 + i * 0.12}s" fill="freeze" calcMode="spline" keySplines=".2 .8 .2 1" keyTimes="0;1"/>
      </rect>
      <text x="${150 + full + 14}" y="${y + 12}" class="pct">${l.pct.toFixed(1)}%</text></g>`;
  })
  .join("\n    ");

const H = 130 + top.length * 30 + 20;
const stats = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="GitHub stats for ${esc(USER)}">
  <defs><style>
    .num { font: 800 34px -apple-system,'Segoe UI',Helvetica,Arial,sans-serif; fill: #fff; }
    .lbl { font: 500 13px -apple-system,'Segoe UI',Helvetica,Arial,sans-serif; fill: #a9a5d6; }
    .lang { font: 600 13px -apple-system,'Segoe UI',Helvetica,Arial,sans-serif; fill: #e8e6ff; }
    .pct { font: 500 12px 'SFMono-Regular',Consolas,Menlo,monospace; fill: #a9a5d6; }
    @keyframes pop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f0c29"/><stop offset="1" stop-color="#24243e"/></linearGradient></defs>
  <rect width="${W}" height="${H}" rx="18" fill="url(#g)"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="#ffffff" stroke-opacity="0.12"/>
  ${tileSvg}
  <text x="30" y="118" class="lbl" letter-spacing="1.5">MOST USED LANGUAGES</text>
  ${barSvg}
</svg>
`;
writeFileSync(new URL("assets/stats.svg", root), stats);

// ---- README recently-active block ----
const recent = repos
  .slice(0, 5)
  .map((r) => {
    const lang = r.language ? ` \`${r.language}\`` : "";
    const desc = r.description ? ` - ${r.description}` : "";
    return `- [**${r.name}**](${r.html_url})${lang}${desc}`;
  })
  .join("\n");

const readmePath = new URL("README.md", root);
let readme = readFileSync(readmePath, "utf8");
const block = `<!--RECENT:START-->\n${recent || "_Nothing public yet._"}\n<!--RECENT:END-->`;
if (!/<!--RECENT:START-->[\s\S]*<!--RECENT:END-->/.test(readme)) throw new Error("README markers missing");
readme = readme.replace(/<!--RECENT:START-->[\s\S]*<!--RECENT:END-->/, block);
writeFileSync(readmePath, readme);

console.log(`updated: ${repos.length} repos, ${top.map((l) => l.name).join(", ")}`);
