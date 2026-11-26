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
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0f0c29"/>
      <stop offset="0.5" stop-color="#302b63"/>
      <stop offset="1" stop-color="#24243e"/>
    </linearGradient>
    <linearGradient id="title" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#7ee7ff"/>
      <stop offset="0.5" stop-color="#b794f6"/>
      <stop offset="1" stop-color="#ff7eb6"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="-0.5 0;0.5 0;-0.5 0" dur="8s" repeatCount="indefinite"/>
    </linearGradient>
    <clipPath id="round"><rect width="${W}" height="${H}" rx="18"/></clipPath>
    <style>
      .name { font: 800 64px -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; fill: url(#title); }
      .role { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; fill: #e8e6ff; }
      .name { opacity: 0; animation: rise 1.2s ease-out 0.2s forwards; }
      @keyframes rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
      @media (prefers-reduced-motion: reduce) { .name { animation: none; opacity: 1; } }
    </style>
  </defs>

  <g clip-path="url(#round)">
    <rect width="${W}" height="${H}" fill="url(#bg)"/>

    <!-- twinkling stars -->
    ${Array.from({ length: 28 }, (_, k) => {
      const x = (k * 137) % W;
      const y = (k * 61) % 150;
      const d = (2 + (k % 5) * 0.7).toFixed(1);
      return `<circle cx="${x}" cy="${y}" r="${k % 3 ? 1.2 : 1.8}" fill="#fff"><animate attributeName="opacity" values="0.15;0.9;0.15" dur="${d}s" begin="${(k % 7) * 0.4}s" repeatCount="indefinite"/></circle>`;
    }).join("\n    ")}

    <!-- drifting waves -->
    <path fill="#7ee7ff" fill-opacity="0.10" d="M0 205 Q125 175 250 205 T500 205 T750 205 T1000 205 T1250 205 T1500 205 V${H} H0Z">
      <animateTransform attributeName="transform" type="translate" values="0 0;-500 0" dur="14s" repeatCount="indefinite"/>
    </path>
    <path fill="#b794f6" fill-opacity="0.14" d="M0 218 Q125 195 250 218 T500 218 T750 218 T1000 218 T1250 218 T1500 218 V${H} H0Z">
      <animateTransform attributeName="transform" type="translate" values="-500 0;0 0" dur="10s" repeatCount="indefinite"/>
    </path>
    <path fill="#ff7eb6" fill-opacity="0.16" d="M0 232 Q125 214 250 232 T500 232 T750 232 T1000 232 T1250 232 T1500 232 V${H} H0Z">
      <animateTransform attributeName="transform" type="translate" values="0 0;-500 0" dur="7s" repeatCount="indefinite"/>
    </path>

    <text x="${W / 2}" y="112" text-anchor="middle" class="name">${NAME}</text>
    ${roleBlocks}
  </g>
</svg>
`;

writeFileSync(new URL("../assets/header.svg", import.meta.url), svg);
console.log("wrote assets/header.svg");
