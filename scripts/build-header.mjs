// Generates assets/header.svg: animated gradient waves, a fading-in name,
// and a looping typewriter that cycles through ROLES. Pure SVG/SMIL, so it
// animates inside a GitHub README (which blocks JavaScript).
import { writeFileSync } from "node:fs";

const NAME = "Rohith Madineni";
const ROLES = [
  "ML + healthcare AI tinkerer",
  "Full-stack builder",
  "Automates the boring stuff",
];

const W = 1000;
const H = 260;
const FONT = 26;
const CHAR_W = FONT * 0.6; // monospace advance
const SLOT = 4; // seconds per role
const TOTAL = SLOT * ROLES.length;

const t = (s) => (s / TOTAL).toFixed(4);

const roleBlocks = ROLES.map((role, i) => {
  const w = Math.ceil(role.length * CHAR_W);
  const x = Math.round((W - w) / 2);
  const start = i * SLOT;
  // closed -> typing -> hold -> erasing -> closed
  const keyTimes = [0, start, start + 1.6, start + 3.2, start + 3.8, TOTAL]
    .map((s) => t(Math.min(s, TOTAL)))
    .join(";");
  const widths = [0, 0, w, w, 0, 0].join(";");
  const cursorX = [x, x, x + w, x + w, x, x].join(";");
  return `
  <clipPath id="clip${i}"><rect x="${x}" y="150" height="44" width="0">
    <animate attributeName="width" values="${widths}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/>
  </rect></clipPath>
  <text x="${x}" y="182" font-size="${FONT}" class="role" clip-path="url(#clip${i})">${role}</text>
  <rect y="156" width="3" height="30" fill="#7ee7ff" opacity="0">
    <animate attributeName="x" values="${cursorX}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/>
  </rect>`;
}).join("\n");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${NAME} - ${ROLES.join(", ")}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0d1624"/>
      <stop offset="0.6" stop-color="#1d3047"/>
      <stop offset="1" stop-color="#2c4660"/>
    </linearGradient>
    <g id="cloud">
      <ellipse cx="60" cy="40" rx="60" ry="22"/>
      <circle cx="40" cy="26" r="24"/>
      <circle cx="82" cy="20" r="30"/>
      <circle cx="112" cy="34" r="20"/>
    </g>
    <clipPath id="round"><rect width="${W}" height="${H}" rx="18"/></clipPath>
    <style>
      .name { font: 800 64px -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; fill: #3b9eff; }
      .role { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; fill: #e8e6ff; }
      .name { opacity: 0; animation: rise 1.2s ease-out 0.2s forwards; }
      @keyframes rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
      @media (prefers-reduced-motion: reduce) { .name { animation: none; opacity: 1; } }
    </style>
  </defs>

  <g clip-path="url(#round)">
    <rect width="${W}" height="${H}" fill="url(#bg)"/>

    <!-- sky flash during lightning -->
    <rect width="${W}" height="${H}" fill="#cfe4ff" opacity="0">
      <animate attributeName="opacity" values="0;0;0.22;0;0.14;0;0" keyTimes="0;0.84;0.85;0.87;0.88;0.91;1" dur="9s" repeatCount="indefinite"/>
    </rect>

    <!-- lightning bolt -->
    <polygon points="842,28 818,92 838,92 822,150 868,78 846,78 862,28" fill="#fff6c2" opacity="0">
      <animate attributeName="opacity" values="0;0;1;0;0.8;0;0" keyTimes="0;0.84;0.85;0.87;0.88;0.91;1" dur="9s" repeatCount="indefinite"/>
    </polygon>

    <!-- drifting clouds (far to near) -->
    <use href="#cloud" fill="#5b7490" fill-opacity="0.55" transform="scale(1.6)">
      <animateTransform attributeName="transform" additive="sum" type="translate" values="-260 0;640 0" dur="46s" repeatCount="indefinite"/>
    </use>
    <use href="#cloud" y="46" fill="#7e97b3" fill-opacity="0.5" transform="scale(1.2)">
      <animateTransform attributeName="transform" additive="sum" type="translate" values="-200 0;860 0" dur="34s" begin="-18s" repeatCount="indefinite"/>
    </use>
    <use href="#cloud" y="-6" fill="#a9bdd4" fill-opacity="0.45">
      <animateTransform attributeName="transform" additive="sum" type="translate" values="-160 0;1100 0" dur="26s" begin="-8s" repeatCount="indefinite"/>
    </use>

    <!-- rain -->
    ${Array.from({ length: 70 }, (_, k) => {
      const x = (k * 97) % (W + 60);
      const y0 = -((k * 41) % 90);
      const dur = (0.7 + (k % 6) * 0.12).toFixed(2);
      const delay = -((k % 9) * 0.13).toFixed(2);
      return `<line x1="${x}" y1="${y0}" x2="${x - 4}" y2="${y0 + 14}" stroke="#a8cdff" stroke-opacity="${k % 3 ? 0.35 : 0.6}" stroke-width="${k % 4 ? 1 : 1.5}" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="0 0;-32 ${H + 100}" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></line>`;
    }).join("\n    ")}

    <!-- ground mist -->
    <rect y="${H - 36}" width="${W}" height="36" fill="#7ea4cc" fill-opacity="0.12"/>

    <text x="${W / 2}" y="112" text-anchor="middle" class="name">${NAME}</text>
    ${roleBlocks}
  </g>
</svg>
`;

writeFileSync(new URL("../assets/header.svg", import.meta.url), svg);
console.log("wrote assets/header.svg");
