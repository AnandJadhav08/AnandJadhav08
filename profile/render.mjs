import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT, "README.md");

const FONT_400_PATH = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2"
);
const FONT_700_PATH = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2"
);

// 5x7 bitmap pixel font for header short name (up to 8 chars)
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// Simple line icon fallbacks when simple-icons doesn't have an icon
const FALLBACK_ICONS = {
  code: {
    type: "stroke",
    body: `<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>`,
  },
  star: {
    type: "stroke",
    body: `<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>`,
  },
  linkedin: {
    type: "stroke",
    body: `<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>`,
  },
  email: {
    type: "stroke",
    body: `<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>`,
  },
  mail: {
    type: "stroke",
    body: `<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>`,
  },
  globe: {
    type: "stroke",
    body: `<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>`,
  },
  repo: {
    type: "stroke",
    body: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
  },
  pin: {
    type: "stroke",
    body: `<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>`,
  },
  link: {
    type: "stroke",
    body: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
  },
};

const ICON_SLUG_ALIASES = {
  "c++": "cplusplus",
  cpp: "cplusplus",
  js: "javascript",
  ts: "typescript",
  "node.js": "nodedotjs",
  nodejs: "nodedotjs",
  "next.js": "nextdotjs",
  nextjs: "nextdotjs",
  "tailwind css": "tailwindcss",
  postgres: "postgresql",
  mongo: "mongodb",
  "mongodb atlas": "mongodb",
};

function findIcon(slugOrName) {
  const key = String(slugOrName || "").trim().toLowerCase();
  const normalized = ICON_SLUG_ALIASES[key] || key.replace(/[^a-z0-9]/g, "");
  if (FALLBACK_ICONS[key]) return FALLBACK_ICONS[key];
  if (FALLBACK_ICONS[normalized]) return FALLBACK_ICONS[normalized];

  const exportName = "si" + normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const si = simpleIcons[exportName];
  if (si && si.path) {
    return { type: "fill", path: si.path, title: si.title, hex: si.hex, slug: si.slug };
  }

  for (const val of Object.values(simpleIcons)) {
    if (val && typeof val === "object" && val.slug === normalized && val.path) {
      return { type: "fill", path: val.path, title: val.title, hex: val.hex, slug: val.slug };
    }
  }

  return FALLBACK_ICONS.code;
}

function hexLuminance(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function resolveBrandIconColor(icon, mode, t) {
  if (!icon || !icon.hex) return t.text;
  const overrides = {
    cplusplus: { light: "#00599C", dark: "#58A6FF" },
    python: { light: "#3776AB", dark: "#5EA1E6" },
    typescript: { light: "#3178C6", dark: "#4D9BF0" },
    javascript: { light: "#B89B00", dark: "#F1E05A" },
    react: { light: "#087EA4", dark: "#61DAFB" },
    mongodb: { light: "#13AA52", dark: "#47A248" },
    git: { light: "#E24329", dark: "#F06047" },
    github: { light: t.text, dark: t.text },
    vercel: { light: t.text, dark: t.text },
  };
  if (icon.slug && overrides[icon.slug]) {
    return overrides[icon.slug][mode];
  }
  const lum = hexLuminance(icon.hex);
  if (mode === "dark" && lum < 0.14) return t.text;
  if (mode === "light" && lum > 0.72) return t.text;
  return `#${icon.hex}`;
}

const LANG_COLORS = {
  TypeScript: { light: "#3178C6", dark: "#4D9BF0" },
  JavaScript: { light: "#C6A000", dark: "#F1E05A" },
  Python: { light: "#C69026", dark: "#E3B341" },
  "C++": { light: "#E1436F", dark: "#FF6B97" },
  C: { light: "#555555", dark: "#9DA7B3" },
  CSS: { light: "#6E40C9", dark: "#A371F7" },
  HTML: { light: "#E34C26", dark: "#FF7B54" },
  Go: { light: "#00ADD8", dark: "#4CCAE8" },
  Rust: { light: "#CE412B", dark: "#F08060" },
  Java: { light: "#B07219", dark: "#D89A42" },
  Other: { light: "#6E7781", dark: "#8B949E" },
};

function getLangColor(name, idx, mode, t) {
  if (LANG_COLORS[name]) return LANG_COLORS[name][mode];
  return t.languages[idx % t.languages.length];
}

function renderIconSvg(icon, x, y, size, color) {
  const scale = (size / 24).toFixed(4);
  if (icon.type === "fill") {
    return `<g transform="translate(${fmt(x)} ${fmt(y)}) scale(${scale})"><path d="${icon.path}" fill="${color}"/></g>`;
  }
  return `<g transform="translate(${fmt(x)} ${fmt(y)}) scale(${scale})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon.body}</g>`;
}

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmt(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

function shortHash(text) {
  return crypto.createHash("sha256").update(String(text)).digest("hex").slice(0, 7);
}

function seededRandom(seedStr) {
  const hash = crypto.createHash("sha256").update(String(seedStr)).digest();
  let state = hash.readUInt32BE(0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  let idx = 0;

  while (idx < words.length) {
    const w = words[idx];
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length <= maxChars) {
      line = candidate;
      idx += 1;
    } else if (lines.length === maxLines - 1) {
      // On the last allowed line: fill what fits and add ellipsis
      if (!line) {
        line = w.slice(0, Math.max(1, maxChars - 1)) + "…";
      } else {
        line = line.length >= maxChars ? line.slice(0, maxChars - 1) + "…" : line + "…";
      }
      lines.push(line);
      return lines;
    } else {
      if (line) {
        lines.push(line);
        line = "";
      } else {
        lines.push(w.slice(0, Math.max(1, maxChars - 1)) + "…");
        idx += 1;
      }
    }
  }

  if (line) lines.push(line);
  return lines;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m || 1) - 1]} ${d}, ${y}`;
}

function formatMonthDay(isoDate) {
  if (!isoDate) return "";
  const [, m, d] = isoDate.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m || 1) - 1]} ${d}`;
}

// Compute 100 rounded integer percentages summing to exactly 100
function allocatePercentages(languages, maxSlices = 7) {
  const valid = languages.filter((l) => l && l.size > 0);
  if (valid.length === 0) return [];
  const total = valid.reduce((sum, l) => sum + l.size, 0);

  let slices = valid.slice(0, maxSlices).map((l) => ({ name: l.name, size: l.size }));
  const rest = valid.slice(maxSlices);
  if (rest.length > 0) {
    const restSize = rest.reduce((sum, l) => sum + l.size, 0);
    if (restSize > 0) slices.push({ name: "Other", size: restSize });
  }

  const raw = slices.map((s, idx) => {
    const exact = (s.size / total) * 100;
    const floor = Math.floor(exact);
    return { ...s, idx, exact, count: floor, rem: exact - floor };
  });

  let remaining = 100 - raw.reduce((s, r) => s + r.count, 0);
  raw.sort((a, b) => b.rem - a.rem || b.size - a.size);
  for (let i = 0; i < remaining; i++) {
    raw[i % raw.length].count += 1;
  }

  return raw
    .sort((a, b) => a.idx - b.idx)
    .filter((r) => r.count > 0)
    .map((r) => ({ name: r.name, pct: r.count }));
}

// Build deterministic, clearly labeled sample data if github.json doesn't exist
function buildSampleData(config) {
  const rng = seededRandom(`${config.username}-sample-v1`);
  const end = new Date("2026-12-30T00:00:00Z");
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);
  // Align start to Sunday
  while (start.getUTCDay() !== 0) {
    start.setUTCDate(start.getUTCDate() - 1);
  }

  const weeks = [];
  let cursor = new Date(start);
  let totalContributions = 0;
  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  const sampleStreakStart = new Date(end);
  sampleStreakStart.setUTCDate(sampleStreakStart.getUTCDate() - 90);
  const sampleStreakEnd = new Date(sampleStreakStart);
  sampleStreakEnd.setUTCDate(sampleStreakEnd.getUTCDate() + 11);

  const curStreakStart = new Date(end);
  curStreakStart.setUTCDate(curStreakStart.getUTCDate() - 3);

  while (cursor <= end) {
    const days = [];
    for (let w = 0; w < 7 && cursor <= end; w++) {
      const iso = cursor.toISOString().slice(0, 10);
      let count = 0;
      const inSampleLongest = cursor >= sampleStreakStart && cursor <= sampleStreakEnd;
      const inSampleCurrent = cursor >= curStreakStart && cursor <= end;
      if (inSampleLongest || inSampleCurrent) {
        count = 1 + Math.floor(rng() * 6);
      } else if (rng() > 0.62) {
        count = 1 + Math.floor(Math.pow(rng(), 1.8) * 9);
      }
      totalContributions += count;
      if (count > 0) {
        if (runCount === 0) runStart = iso;
        runCount += 1;
        if (runCount > longest.count) {
          longest = { count: runCount, start: runStart, end: iso };
        }
      } else {
        runCount = 0;
        runStart = null;
      }

      const level =
        count === 0
          ? "NONE"
          : count <= 2
            ? "FIRST_QUARTILE"
            : count <= 4
              ? "SECOND_QUARTILE"
              : count <= 7
                ? "THIRD_QUARTILE"
                : "FOURTH_QUARTILE";
      days.push({
        date: iso,
        contributionCount: count,
        contributionLevel: level,
        weekday: cursor.getUTCDay(),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push({ contributionDays: days });
  }

  return {
    source: "sample",
    username: config.username,
    stats: {
      commits: 184,
      prs: 14,
      issues: 9,
      stars: 26,
      repos: 12,
      followers: 15,
    },
    languages: [
      { name: "TypeScript", size: 41000 },
      { name: "Python", size: 28000 },
      { name: "C++", size: 17000 },
      { name: "JavaScript", size: 8000 },
      { name: "CSS", size: 4000 },
      { name: "HTML", size: 2000 },
    ],
    calendar: {
      totalContributions,
      weeks,
      streaks: {
        current: {
          count: 4,
          start: curStreakStart.toISOString().slice(0, 10),
          end: end.toISOString().slice(0, 10),
        },
        longest,
      },
    },
  };
}

// Convert uploaded photo to a 40x40 grid of levels 0..7 (0 = plain background, 1..7 = shades)
async function buildPortraitGrid(photoPath, crop = { x: 0.14, y: 0.0, size: 0.82 }) {
  const GRID = 40;
  const meta = await sharp(photoPath).metadata();
  const imgW = meta.width || 225;
  const imgH = meta.height || 225;
  const base = Math.min(imgW, imgH);
  const cropSize = Math.max(16, Math.round(base * (crop.size ?? 1)));
  const left = Math.max(0, Math.min(imgW - cropSize, Math.round(imgW * (crop.x ?? 0))));
  const top = Math.max(0, Math.min(imgH - cropSize, Math.round(imgH * (crop.y ?? 0))));

  const { data } = await sharp(photoPath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(GRID, GRID, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Measure border luminance to decide whether the plain background is light or dark
  let borderSum = 0;
  let borderCount = 0;
  for (let i = 0; i < GRID; i++) {
    borderSum += data[i] + data[(GRID - 1) * GRID + i] + data[i * GRID] + data[i * GRID + (GRID - 1)];
    borderCount += 4;
  }
  const borderAvg = borderSum / borderCount;
  const isLightBg = borderAvg >= 180;
  const isDarkBg = borderAvg <= 65;

  // Flood-fill plain background from outer edges so internal white skin stays foreground
  const isBg = new Uint8Array(GRID * GRID);
  if (isLightBg || isDarkBg) {
    const queue = [];
    const matchesBg = (val) => (isLightBg ? val >= 232 : val <= 26);

    for (let x = 0; x < GRID; x++) {
      for (const y of [0, GRID - 1]) {
        const idx = y * GRID + x;
        if (!isBg[idx] && matchesBg(data[idx])) {
          isBg[idx] = 1;
          queue.push(idx);
        }
      }
    }
    for (let y = 0; y < GRID; y++) {
      for (const x of [0, GRID - 1]) {
        const idx = y * GRID + x;
        if (!isBg[idx] && matchesBg(data[idx])) {
          isBg[idx] = 1;
          queue.push(idx);
        }
      }
    }
    while (queue.length > 0) {
      const idx = queue.pop();
      const x = idx % GRID;
      const y = (idx - x) / GRID;
      const neighbors = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ];
      for (const [nx, ny] of neighbors) {
        if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
        const nIdx = ny * GRID + nx;
        if (!isBg[nIdx] && matchesBg(data[nIdx])) {
          isBg[nIdx] = 1;
          queue.push(nIdx);
        }
      }
    }
  }

  // Gather foreground luminance values for contrast stretching across 7 shades
  const fgVals = [];
  for (let i = 0; i < GRID * GRID; i++) {
    if (!isBg[i]) fgVals.push(data[i]);
  }
  fgVals.sort((a, b) => a - b);
  const pLow = fgVals.length ? fgVals[Math.floor(fgVals.length * 0.03)] : 0;
  const pHigh = fgVals.length ? fgVals[Math.floor(fgVals.length * 0.97)] : 255;
  const span = Math.max(1, pHigh - pLow);

  // Return normalized darkness 0..1 (1 = darkest ink/shadow, 0 = brightest highlight), or -1 for bg
  const grid = [];
  for (let r = 0; r < GRID; r++) {
    const row = [];
    for (let c = 0; c < GRID; c++) {
      const idx = r * GRID + c;
      if (isBg[idx]) {
        row.push(0); // empty background square
      } else {
        const lum = Math.max(0, Math.min(1, (data[idx] - pLow) / span));
        const inkDepth = 1 - lum; // 1 = darkest ink, 0 = brightest skin
        // Map to 1..7 so all 7 accent shades appear cleanly
        const shade = Math.max(1, Math.min(7, 1 + Math.round(inkDepth * 6)));
        row.push(shade);
      }
    }
    grid.push(row);
  }
  return grid;
}

function makeFontEmbedder(font400, font700) {
  const cache = new Map();
  return async (text, weights = [400, 700]) => {
    const uniqueChars = [...new Set(String(text) + " ")].sort().join("");
    let css = "";
    for (const weight of weights) {
      const key = `${weight}:${uniqueChars}`;
      if (!cache.has(key)) {
        const src = weight >= 700 ? font700 : font400;
        const subset = await subsetFont(src, uniqueChars, { targetFormat: "woff2" });
        cache.set(key, subset.toString("base64"));
      }
      const b64 = cache.get(key);
      css += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}\n`;
    }
    return css;
  };
}

function svgShell({ width, height, title, fontCss, styles, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
${fontCss}
*{box-sizing:border-box}
text{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}
.sq{transform-box:fill-box;transform-origin:center}
${styles}
@media (prefers-reduced-motion:reduce){
  *{animation:none !important;transition:none !important}
  .sweep{opacity:0 !important}
}
</style>
${body}
</svg>
`;
}

function sampleBadge(x, y, t) {
  return {
    text: "Sample data",
    svg: `<g>
  <rect x="${x - 14}" y="${y}" width="98" height="22" rx="6" fill="${t.surface || t.squares[0]}" stroke="${t.border}" stroke-width="1"/>
  <rect x="${x - 4}" y="${y + 8}" width="6" height="6" rx="1.5" fill="${t.muted}"/>
  <text x="${x + 8}" y="${y + 15}" font-size="10.5" font-weight="400" fill="${t.muted}">Sample data</text>
</g>`,
  };
}

function cardFrame(w, h, t) {
  return `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>`;
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader({ config, theme, mode, portraitGrid, embedFont }) {
  const W = 1280;
  const H = 420;
  const t = theme;

  const shortName = String(config.shortName || config.username).toUpperCase().slice(0, 8);
  const roleLines = wrapText(config.role || "Software developer", 68, 2);
  const promptLine = `$ whoami --profile ${config.username}`;
  const locationText = config.location || "";
  const handleText = `@${config.username}`;

  const usedText = [promptLine, roleLines.join(" "), locationText, handleText, "·"].join("");
  const fontCss = await embedFont(usedText, [400, 700]);

  // Left: 40x40 portrait grid
  const GRID = 40;
  const pStep = 8.5;
  const pSize = 7.0;
  const pStartX = 44;
  const pStartY = 40;

  let portraitRects = "";
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const shade = portraitGrid[r][c];
      const x = fmt(pStartX + c * pStep);
      const y = fmt(pStartY + r * pStep);
      if (shade === 0) {
        portraitRects += `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${t.squares[0]}" opacity="0.38"/>`;
      } else {
        // Light mode: t.portrait[1..7] goes light->dark; dark mode: t.portrait[1..7] goes dark->bright
        // so darkest ink (shade 7) always carries the strongest contrast against card bg!
        const dIdx = Math.min(19, Math.floor(((r + c) / ((GRID - 1) * 2)) * 20));
        portraitRects += `<rect class="sq p-pop d${dIdx}" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${t.portrait[shade]}"/>`;
      }
    }
  }

  // Right: 5x7 pixel font name on a contribution-style grid
  const nameChars = shortName.split("");
  const activeCols = nameChars.length * 5 + Math.max(0, nameChars.length - 1);
  const padX = activeCols <= 35 ? 4 : 2;
  const totalCols = activeCols + padX * 2;
  const totalRows = 9;
  const availW = 796;
  const step = Math.min(18, availW / totalCols);
  const sqSize = Math.max(8, step - 3.4);
  const gridW = totalCols * step - 3.4;
  const gridH = totalRows * step - 3.4;
  const gStartX = 432 + (availW - gridW) / 2;
  const gStartY = 98 + (164 - gridH) / 2;

  const rng = seededRandom(`${config.username}-header-grid`);
  let bgGridRects = "";
  let nameGridRects = "";
  let sweepCols = "";
  const neutralGridDots = mode === "dark" ? ["#21262D", "#262C34", "#2E353E"] : ["#E8ECEF", "#DFE5EA", "#D2DAE0"];

  const nameMask = Array.from({ length: totalRows }, () => Array(totalCols).fill(false));
  for (let i = 0; i < nameChars.length; i++) {
    const ch = nameChars[i];
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[" "];
    const colOffset = padX + i * 6;
    for (let gr = 0; gr < 7; gr++) {
      for (let gc = 0; gc < 5; gc++) {
        if (glyph[gr][gc] === "1") {
          nameMask[gr + 1][colOffset + gc] = true;
        }
      }
    }
  }

  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const x = fmt(gStartX + c * step);
      const y = fmt(gStartY + r * step);
      const rnd = rng();
      const bgLevel = rnd < 0.5 ? 0 : rnd < 0.8 ? 1 : 2;
      bgGridRects += `<rect x="${x}" y="${y}" width="${fmt(sqSize)}" height="${fmt(sqSize)}" rx="2.8" fill="${neutralGridDots[bgLevel]}" opacity="${bgLevel === 0 ? "0.75" : "0.9"}"/>`;

      if (nameMask[r][c]) {
        const dIdx = Math.min(19, Math.floor((c / Math.max(1, totalCols - 1)) * 18));
        const useFill = mode === "dark" ? (r <= 2 ? t.accentStrong : t.accent) : (r <= 2 ? t.accent : t.accentStrong);
        nameGridRects += `<rect class="sq n-pop nd${dIdx}" x="${x}" y="${y}" width="${fmt(sqSize)}" height="${fmt(sqSize)}" rx="2.8" fill="${useFill}"/>`;
        sweepCols += `<rect x="${x}" y="${y}" width="${fmt(sqSize)}" height="${fmt(sqSize)}" rx="2.8"/>`;
      }
    }
  }

  // Subtle delay classes (0..19)
  let delayCss = "";
  for (let i = 0; i < 20; i++) {
    delayCss += `.d${i}{animation-delay:${(i * 0.06).toFixed(2)}s}.nd${i}{animation-delay:${(i * 0.07).toFixed(2)}s}`;
  }

  const styles = `
.p-pop{opacity:1;transform:scale(1);animation:pPop 12s cubic-bezier(.22,1,.36,1) infinite}
@keyframes pPop{
  0%,66%{opacity:1;transform:scale(1)}
  74%,79%{opacity:.08;transform:scale(.22)}
  86%{opacity:1;transform:scale(1.12)}
  91%,100%{opacity:1;transform:scale(1)}
}
.n-pop{opacity:1;transform:scale(1);animation:nPop 12s cubic-bezier(.22,1,.36,1) infinite}
@keyframes nPop{
  0%,62%{opacity:1;transform:scale(1)}
  70%,78%{opacity:0;transform:scale(.35)}
  84%{opacity:1;transform:scale(1.1)}
  89%,100%{opacity:1;transform:scale(1)}
}
.sweep{opacity:0;animation:sweepMove 12s ease-in-out infinite}
@keyframes sweepMove{
  0%,14%{transform:translateX(-180px);opacity:0}
  20%{opacity:${mode === "dark" ? "0.42" : "0.52"}}
  34%{transform:translateX(${Math.round(gridW + 180)}px);opacity:${mode === "dark" ? "0.42" : "0.52"}}
  38%,100%{transform:translateX(${Math.round(gridW + 180)}px);opacity:0}
}
.blink{animation:blink 1.2s steps(2,end) infinite}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:.15}}
${delayCss}
`;

  const roleYStart = roleLines.length === 1 ? 314 : 304;
  const roleSvg = roleLines
    .map(
      (line, idx) =>
        `<text x="432" y="${roleYStart + idx * 27}" font-size="18" font-weight="400" fill="${t.text}">${esc(line)}</text>`
    )
    .join("");
  const metaY = roleYStart + roleLines.length * 27 + (roleLines.length === 1 ? 18 : 14);

  const pinIcon = renderIconSvg(findIcon("pin"), 432, metaY - 14, 16, t.muted);

  const body = `
<defs>
  <clipPath id="name-clip">${sweepCols}</clipPath>
  <linearGradient id="sweep-grad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
    <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.85"/>
    <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
</defs>
${cardFrame(W, H, t)}
<!-- Portrait subtle frame -->
<rect x="32" y="28" width="363" height="363" rx="14" fill="${t.card}" stroke="${t.border}" stroke-width="1.5"/>
${portraitRects}
<!-- Divider -->
<line x1="414" y1="40" x2="414" y2="380" stroke="${t.border}" stroke-width="1.5" stroke-dasharray="4 6"/>
<!-- Prompt tag -->
<rect x="432" y="54" width="9" height="9" rx="2" fill="${t.accent}"/>
<text x="450" y="63" font-size="14" font-weight="400" fill="${t.muted}">${esc(promptLine)}</text>
<rect class="blink" x="${458 + promptLine.length * 8.45}" y="52" width="8" height="13" rx="1.5" fill="${t.accent}"/>
<!-- Name pixel grid -->
<rect x="432" y="84" width="796" height="190" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
${bgGridRects}
${nameGridRects}
<g clip-path="url(#name-clip)">
  <rect class="sweep" x="${fmt(gStartX - 60)}" y="${fmt(gStartY - 10)}" width="120" height="${fmt(gridH + 20)}" fill="url(#sweep-grad)"/>
</g>
<!-- Role & Location -->
${roleSvg}
${pinIcon}
<text x="456" y="${metaY}" font-size="15" font-weight="400" fill="${t.muted}">${esc(locationText)}</text>
<text x="${456 + locationText.length * 9 + 18}" y="${metaY}" font-size="15" font-weight="700" fill="${t.accent}">${esc("·  " + handleText)}</text>
`;

  return svgShell({
    width: W,
    height: H,
    title: `${config.shortName} — ${config.role}`,
    fontCss,
    styles,
    body,
  });
}

// 2. ABOUT CARD (git log --graph)
async function renderAbout({ config, theme, mode, embedFont }) {
  const W = 1280;
  const entries = (config.about || []).slice(0, 6);
  const rowH = 54;
  const headerH = 66;
  const padB = 26;
  const H = headerH + entries.length * rowH + padB;
  const t = theme;

  const cmdTitle = "$ git log --graph --oneline --decorate";
  const badge = "ABOUT";
  const headLabel = "(HEAD -> main)";
  const hashes = entries.map((e, i) => shortHash(`${config.username}:${i}:${e.date}:${e.message}`));
  const allText = [
    cmdTitle,
    badge,
    headLabel,
    ...hashes,
    ...entries.map((e) => `${e.message}${e.date}`),
  ].join("");
  const fontCss = await embedFont(allText, [400, 700]);

  const branchX = 52;
  const firstY = headerH + 28;
  const lastY = headerH + (entries.length - 1) * rowH + 28;
  const lineLen = Math.max(10, lastY - firstY);

  let rowsSvg = "";
  let rowDelayCss = "";
  entries.forEach((entry, i) => {
    const cy = firstY + i * rowH;
    const isHead = i === 0;
    const hash = hashes[i];
    const hashX = 86;
    const msgX = isHead ? 302 : 178;
    const maxMsgChars = isHead ? 68 : 80;
    const msg = entry.message.length > maxMsgChars ? entry.message.slice(0, maxMsgChars - 1) + "…" : entry.message;

    rowDelayCss += `.c${i}{animation-delay:${(i * 0.22).toFixed(2)}s}`;

    rowsSvg += `<g class="commit-row c${i}">
  ${isHead
    ? `<rect x="${branchX - 8}" y="${cy - 8}" width="16" height="16" rx="4" fill="${t.accentStrong}" stroke="${t.card}" stroke-width="2"/>`
    : `<rect x="${branchX - 6}" y="${cy - 6}" width="12" height="12" rx="3" fill="${t.card}" stroke="${t.accent}" stroke-width="2.5"/>`
  }
  <text x="${hashX}" y="${cy + 5}" font-size="14" font-weight="700" fill="${isHead ? t.accentStrong : t.accent}">${esc(hash)}</text>
  ${isHead
    ? `<rect x="164" y="${cy - 12}" width="124" height="24" rx="6" fill="${mode === "dark" ? "#112818" : "#DAFBE1"}" stroke="${t.accent}" stroke-width="1"/>
       <text x="226" y="${cy + 4.5}" text-anchor="middle" font-size="12" font-weight="700" fill="${t.accentStrong}">${esc(headLabel)}</text>`
    : ""
  }
  <text x="${msgX}" y="${cy + 5}" font-size="15" font-weight="${isHead ? 700 : 400}" fill="${t.text}">${esc(msg)}</text>
  <text x="${W - 44}" y="${cy + 5}" text-anchor="end" font-size="13" font-weight="400" fill="${t.muted}">${esc(entry.date)}</text>
  ${i < entries.length - 1 ? `<line x1="86" y1="${cy + 27}" x2="${W - 44}" y2="${cy + 27}" stroke="${t.border}" stroke-width="1" opacity="0.6"/>` : ""}
</g>`;
  });

  const styles = `
.branch-line{stroke-dasharray:${lineLen};stroke-dashoffset:0;animation:drawLine 12s ease-in-out infinite}
@keyframes drawLine{
  0%,68%{stroke-dashoffset:0;opacity:1}
  75%,79%{stroke-dashoffset:${lineLen};opacity:.2}
  90%,100%{stroke-dashoffset:0;opacity:1}
}
.commit-row{opacity:1;transform:translateX(0);animation:rowPop 12s cubic-bezier(.22,1,.36,1) infinite}
@keyframes rowPop{
  0%,66%{opacity:1;transform:translateX(0)}
  73%,78%{opacity:0;transform:translateX(-12px)}
  85%,100%{opacity:1;transform:translateX(0)}
}
${rowDelayCss}
`;

  const body = `
${cardFrame(W, H, t)}
<!-- Header bar -->
<rect x="44" y="25" width="10" height="10" rx="2.5" fill="${t.muted}" opacity="0.8"/>
<rect x="59" y="25" width="10" height="10" rx="2.5" fill="${t.muted}" opacity="0.5"/>
<rect x="74" y="25" width="10" height="10" rx="2.5" fill="${t.muted}" opacity="0.3"/>
<text x="102" y="35" font-size="14" font-weight="400" fill="${t.muted}">${esc(cmdTitle)}</text>
<rect x="${W - 118}" y="19" width="74" height="24" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
<text x="${W - 81}" y="35" text-anchor="middle" font-size="11" font-weight="700" fill="${t.muted}">${esc(badge)}</text>
<line x1="2" y1="${headerH - 4}" x2="${W - 2}" y2="${headerH - 4}" stroke="${t.border}" stroke-width="1.5"/>
<!-- Branch graph -->
<line class="branch-line" x1="${branchX}" y1="${firstY}" x2="${branchX}" y2="${lastY}" stroke="${t.accent}" stroke-width="3" stroke-linecap="round"/>
${rowsSvg}
`;

  return svgShell({
    width: W,
    height: H,
    title: "About — git log",
    fontCss,
    styles,
    body,
  });
}

// 3. STACK CARD (8 square tiles per row)
async function renderStack({ config, theme, mode, embedFont }) {
  const W = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const padX = 40;
  const gap = 16;
  const tileW = (W - padX * 2 - gap * (cols - 1)) / cols; // 136px square!
  const headerH = 66;
  const padB = 34;
  const H = headerH + rows * tileW + Math.max(0, rows - 1) * gap + padB;
  const t = theme;

  const heading = "STACK";
  const countLabel = `${tools.length} tools`;
  const allText = [heading, countLabel, ...tools.map((x) => x.name)].join("");
  const fontCss = await embedFont(allText, [400, 700]);

  let tilesSvg = "";
  let delayCss = "";
  tools.forEach((tool, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = padX + c * (tileW + gap);
    const y = headerH + r * (tileW + gap);
    const icon = findIcon(tool.icon || tool.name);
    const iconBoxSize = 54;
    const iconBoxX = x + (tileW - iconBoxSize) / 2;
    const iconBoxY = y + 26;
    const iconColor = resolveBrandIconColor(icon, mode, t);

    delayCss += `.tl${i}{animation-delay:${(i * 0.08).toFixed(2)}s}`;
    tilesSvg += `<g class="sq tile tl${i}">
  <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(tileW)}" height="${fmt(tileW)}" rx="14" fill="${t.surface}" stroke="${t.border}" stroke-width="1.5"/>
  <rect x="${fmt(x + tileW - 16)}" y="${fmt(y + 10)}" width="6" height="6" rx="1.5" fill="${t.border}"/>
  <rect x="${fmt(iconBoxX)}" y="${fmt(iconBoxY)}" width="${iconBoxSize}" height="${iconBoxSize}" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="1"/>
  ${renderIconSvg(icon, iconBoxX + 12, iconBoxY + 12, 30, iconColor)}
  <text x="${fmt(x + tileW / 2)}" y="${fmt(y + tileW - 22)}" text-anchor="middle" font-size="13" font-weight="700" fill="${t.text}">${esc(tool.name)}</text>
</g>`;
  });

  const styles = `
.tile{transform:scaleX(1);opacity:1;animation:flipIn 11s cubic-bezier(.22,1,.36,1) infinite}
@keyframes flipIn{
  0%,66%{transform:scaleX(1);opacity:1}
  73%,78%{transform:scaleX(0);opacity:0}
  84%{transform:scaleX(1.06);opacity:1}
  88%,100%{transform:scaleX(1);opacity:1}
}
${delayCss}
`;

  const body = `
${cardFrame(W, H, t)}
<rect x="40" y="24" width="12" height="12" rx="3" fill="${t.accent}"/>
<text x="62" y="35" font-size="15" font-weight="700" fill="${t.text}">${esc(heading)}</text>
<text x="${W - 40}" y="35" text-anchor="end" font-size="13" font-weight="400" fill="${t.muted}">${esc(countLabel)}</text>
<line x1="2" y1="${headerH - 12}" x2="${W - 2}" y2="${headerH - 12}" stroke="${t.border}" stroke-width="1.5"/>
${tilesSvg}
`;

  return svgShell({
    width: W,
    height: H,
    title: "Tech Stack",
    fontCss,
    styles,
    body,
  });
}

// 4. STATS CARD (630 x 360 — half width)
async function renderStats({ data, isSample, theme, mode, embedFont }) {
  const W = 630;
  const H = 360;
  const t = theme;

  const items = [
    { label: "Commits", value: data.stats.commits || 0 },
    { label: "PRs", value: data.stats.prs || 0 },
    { label: "Issues", value: data.stats.issues || 0 },
    { label: "Stars", value: data.stats.stars || 0 },
    { label: "Repos", value: data.stats.repos || 0 },
  ];

  const heading = "STATS";
  const badge = isSample ? sampleBadge(W - 114, 18, t) : null;
  const allText = [
    heading,
    badge ? badge.text : "",
    ...items.map((it) => `${it.label}${formatNumber(it.value)}`),
  ].join("");
  const fontCss = await embedFont(allText, [400, 700]);

  const MAX_BLOCKS = 12;
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const maxLog = Math.max(1.5, Math.log10(maxVal + 1));

  const padX = 48;
  const slotW = (W - padX * 2) / items.length;
  const blockW = 68;
  const blockH = 13;
  const blockGap = 4;
  const baseY = 304;

  let towersSvg = "";
  let delayCss = "";
  let bCounter = 0;

  items.forEach((item, colIdx) => {
    const cx = padX + slotW * colIdx + slotW / 2;
    const bx = cx - blockW / 2;
    const count =
      item.value === 0
        ? 0
        : Math.max(1, Math.min(MAX_BLOCKS, Math.round((Math.log10(item.value + 1) / maxLog) * MAX_BLOCKS)));

    // Empty guide slots for visual rhythm
    for (let g = 0; g < MAX_BLOCKS; g++) {
      const gy = baseY - (g + 1) * (blockH + blockGap) + blockGap;
      towersSvg += `<rect x="${fmt(bx)}" y="${fmt(gy)}" width="${blockW}" height="${blockH}" rx="3" fill="${t.squares[0]}" opacity="0.45"/>`;
    }

    for (let b = 0; b < count; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap) + blockGap;
      const ratio = count > 1 ? b / (count - 1) : 1;
      const sqIdx = ratio < 0.25 ? 1 : ratio < 0.55 ? 2 : ratio < 0.85 ? 3 : 4;
      const fill = mode === "dark" && b === count - 1 ? t.accentStrong : t.squares[sqIdx];
      const delay = (colIdx * 0.14 + b * 0.045).toFixed(2);
      const cls = `bk${bCounter++}`;
      delayCss += `.${cls}{animation-delay:${delay}s}`;
      towersSvg += `<rect class="sq blk ${cls}" x="${fmt(bx)}" y="${fmt(by)}" width="${blockW}" height="${blockH}" rx="3" fill="${fill}"/>`;
    }

    const numY = baseY - count * (blockH + blockGap) - 8;
    const valStr = formatNumber(item.value);
    towersSvg += `<text class="val-num" x="${fmt(cx)}" y="${fmt(numY)}" text-anchor="middle" font-size="18" font-weight="700" fill="${t.text}">${esc(valStr)}</text>`;
    towersSvg += `<text x="${fmt(cx)}" y="${baseY + 26}" text-anchor="middle" font-size="12" font-weight="400" fill="${t.muted}">${esc(item.label)}</text>`;
  });

  const styles = `
.blk{opacity:1;transform:translateY(0);animation:dropIn 12s cubic-bezier(.22,1,.36,1) infinite}
@keyframes dropIn{
  0%,66%{opacity:1;transform:translateY(0)}
  73%,79%{opacity:0;transform:translateY(-28px)}
  85%{opacity:1;transform:translateY(2px)}
  89%,100%{opacity:1;transform:translateY(0)}
}
.val-num{opacity:1;animation:numFade 12s ease-in-out infinite}
@keyframes numFade{
  0%,66%{opacity:1}
  74%,82%{opacity:0}
  90%,100%{opacity:1}
}
${delayCss}
`;

  const body = `
${cardFrame(W, H, t)}
<rect x="30" y="24" width="12" height="12" rx="3" fill="${t.accent}"/>
<text x="52" y="35" font-size="15" font-weight="700" fill="${t.text}">${esc(heading)}</text>
${badge ? badge.svg : ""}
<line x1="2" y1="54" x2="${W - 2}" y2="54" stroke="${t.border}" stroke-width="1.5"/>
${towersSvg}
<line x1="36" y1="${baseY + 4}" x2="${W - 36}" y2="${baseY + 4}" stroke="${t.border}" stroke-width="2"/>
`;

  return svgShell({
    width: W,
    height: H,
    title: "GitHub Stats",
    fontCss,
    styles,
    body,
  });
}

// 5. LANGUAGES CARD (630 x 360 — half width, 10x10 grid = 1% per square)
async function renderLanguages({ data, isSample, theme, mode, embedFont }) {
  const W = 630;
  const H = 360;
  const t = theme;

  const slices = allocatePercentages(data.languages || [], 7);
  const heading = "LANGUAGES";
  const badge = isSample ? sampleBadge(W - 114, 18, t) : null;
  const allText = [
    heading,
    badge ? badge.text : "",
    ...slices.map((s) => `${s.name}${s.pct}%`),
    "1 square = 1%",
  ].join("");
  const fontCss = await embedFont(allText, [400, 700]);

  const cells = [];
  slices.forEach((slice, idx) => {
    const color = getLangColor(slice.name, idx, mode, t);
    for (let k = 0; k < slice.pct; k++) {
      cells.push(color);
    }
  });
  while (cells.length < 100) cells.push(t.squares[0]);

  const gX = 36;
  const gY = 78;
  const sq = 21;
  const gap = 4;

  let gridSvg = "";
  let delayCss = "";
  for (let i = 0; i < 20; i++) {
    delayCss += `.lg${i}{animation-delay:${(i * 0.06).toFixed(2)}s}`;
  }

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      const x = gX + c * (sq + gap);
      const y = gY + r * (sq + gap);
      const dBucket = Math.floor(idx / 5);
      gridSvg += `<rect class="sq lg-sq lg${dBucket}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cells[idx]}"/>`;
    }
  }

  const legX = 318;
  const legY = 86;
  const rowStep = Math.min(31, 224 / Math.max(1, slices.length));
  let legendSvg = "";
  slices.forEach((slice, idx) => {
    const y = legY + idx * rowStep;
    const color = getLangColor(slice.name, idx, mode, t);
    legendSvg += `<g>
  <rect x="${legX}" y="${fmt(y)}" width="14" height="14" rx="3.5" fill="${color}"/>
  <text x="${legX + 24}" y="${fmt(y + 12)}" font-size="13" font-weight="700" fill="${t.text}">${esc(slice.name)}</text>
  <text x="${W - 36}" y="${fmt(y + 12)}" text-anchor="end" font-size="13" font-weight="700" fill="${t.muted}">${slice.pct}%</text>
  <rect x="${legX + 24}" y="${fmt(y + 19)}" width="250" height="4" rx="2" fill="${t.squares[0]}"/>
  <rect x="${legX + 24}" y="${fmt(y + 19)}" width="${fmt((slice.pct / 100) * 250)}" height="4" rx="2" fill="${color}"/>
</g>`;
  });

  const styles = `
.lg-sq{opacity:1;transform:scale(1);animation:lgPop 13s cubic-bezier(.22,1,.36,1) infinite}
@keyframes lgPop{
  0%,66%{opacity:1;transform:scale(1)}
  73%,79%{opacity:.1;transform:scale(.2)}
  86%{opacity:1;transform:scale(1.1)}
  91%,100%{opacity:1;transform:scale(1)}
}
${delayCss}
`;

  const body = `
${cardFrame(W, H, t)}
<rect x="30" y="24" width="12" height="12" rx="3" fill="${t.accent}"/>
<text x="52" y="35" font-size="15" font-weight="700" fill="${t.text}">${esc(heading)}</text>
${badge ? badge.svg : ""}
<line x1="2" y1="54" x2="${W - 2}" y2="54" stroke="${t.border}" stroke-width="1.5"/>
${gridSvg}
<text x="${gX}" y="340" font-size="11" font-weight="400" fill="${t.muted}">1 square = 1%</text>
${legendSvg}
`;

  return svgShell({
    width: W,
    height: H,
    title: "Top Languages",
    fontCss,
    styles,
    body,
  });
}

// 6. STREAK & CONTRIBUTION CALENDAR CARD (1280 x 332)
async function renderStreak({ data, isSample, theme, mode, embedFont }) {
  const W = 1280;
  const H = 332;
  const t = theme;

  const cal = data.calendar;
  const weeks = cal.weeks || [];
  const total = cal.totalContributions || 0;
  const curStreak = cal.streaks?.current || { count: 0, start: null, end: null };
  const longStreak = cal.streaks?.longest || { count: 0, start: null, end: null };

  const allDays = weeks.flatMap((w) => w.contributionDays || []);
  const firstDate = allDays[0]?.date || "";
  const lastDate = allDays[allDays.length - 1]?.date || "";

  const heading = "CONTRIBUTIONS & STREAK";
  const badge = isSample ? sampleBadge(W - 122, 18, t) : null;

  const curRange = curStreak.count > 0 ? `${formatMonthDay(curStreak.start)} – ${formatMonthDay(curStreak.end)}` : "No active streak";
  const longRange = longStreak.count > 0 ? `${formatMonthDay(longStreak.start)} – ${formatMonthDay(longStreak.end)}` : "No streak yet";
  const totalRange = firstDate && lastDate ? `${formatShortDate(firstDate)} – ${formatShortDate(lastDate)}` : "";

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const allText = [
    heading,
    badge ? badge.text : "",
    "MonWedFriLessMoreLongest streak",
    months.join(""),
    "Total contributions",
    formatNumber(total),
    totalRange,
    "Current streak",
    `${curStreak.count} ${curStreak.count === 1 ? "day" : "days"}`,
    curRange,
    "Longest streak",
    `${longStreak.count} ${longStreak.count === 1 ? "day" : "days"}`,
    longRange,
  ].join("");
  const fontCss = await embedFont(allText, [400, 700]);

  const gX = 68;
  const gY = 114;
  const sq = 12;
  const step = 15;
  const maxWeeks = 53;
  const displayWeeks = weeks.slice(-maxWeeks);

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  let monthLabelsSvg = "";
  let prevMonth = -1;
  let lastMonthWeek = -10;
  let calRects = "";
  let streakRects = "";
  let delayCss = "";

  for (let i = 0; i < 18; i++) {
    delayCss += `.w${i}{animation-delay:${(i * 0.05).toFixed(2)}s}`;
  }

  let streakIdx = 0;
  displayWeeks.forEach((week, wIdx) => {
    const days = week.contributionDays || [];
    if (days[0]?.date) {
      const m = Number(days[0].date.slice(5, 7)) - 1;
      if (m !== prevMonth && wIdx < displayWeeks.length - 2 && wIdx - lastMonthWeek >= 3) {
        prevMonth = m;
        lastMonthWeek = wIdx;
        monthLabelsSvg += `<text x="${gX + wIdx * step}" y="${gY - 12}" font-size="11" font-weight="400" fill="${t.muted}">${months[m]}</text>`;
      }
    }

    const dBucket = Math.min(17, Math.floor((wIdx / Math.max(1, displayWeeks.length - 1)) * 18));
    for (const day of days) {
      const r = day.weekday ?? 0;
      const x = gX + wIdx * step;
      const y = gY + r * step;
      const lvl = levelMap[day.contributionLevel] ?? (day.contributionCount > 0 ? 1 : 0);
      const isLongest =
        longStreak.count > 0 &&
        day.date >= longStreak.start &&
        day.date <= longStreak.end &&
        day.contributionCount > 0;

      calRects += `<rect class="sq day w${dBucket}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${t.squares[lvl]}"/>`;

      if (isLongest) {
        const sd = (Math.min(1.5, streakIdx * 0.09)).toFixed(2);
        const cls = `st${streakIdx}`;
        delayCss += `.${cls}{animation-delay:${sd}s}`;
        streakRects += `<rect class="sq streak-hi ${cls}" x="${x - 0.5}" y="${y - 0.5}" width="${sq + 1}" height="${sq + 1}" rx="3" fill="${mode === "dark" ? t.accentStrong : t.squares[4]}" stroke="${mode === "dark" ? "#FFFFFF" : t.text}" stroke-width="1.2"/>`;
        streakIdx += 1;
      }
    }
  });

  // Right-side summary boxes
  const boxX = 900;
  const boxW = 344;
  const boxes = [
    {
      label: "Total contributions",
      value: formatNumber(total),
      sub: totalRange,
      highlight: false,
    },
    {
      label: "Current streak",
      value: `${curStreak.count} ${curStreak.count === 1 ? "day" : "days"}`,
      sub: curRange,
      highlight: false,
    },
    {
      label: "Longest streak",
      value: `${longStreak.count} ${longStreak.count === 1 ? "day" : "days"}`,
      sub: longRange,
      highlight: true,
    },
  ];

  let statsPanelSvg = "";
  boxes.forEach((b, i) => {
    const by = 74 + i * 80;
    statsPanelSvg += `<g>
  <rect x="${boxX}" y="${by}" width="${boxW}" height="68" rx="12" fill="${b.highlight ? (mode === "dark" ? "#0E2115" : "#EEFAF1") : t.surface}" stroke="${b.highlight ? t.accent : t.border}" stroke-width="${b.highlight ? "1.6" : "1.2"}"/>
  <rect x="${boxX + 16}" y="${by + 18}" width="8" height="8" rx="2" fill="${b.highlight ? t.accentStrong : t.border}"/>
  <text x="${boxX + 32}" y="${by + 26}" font-size="12" font-weight="400" fill="${t.muted}">${esc(b.label)}</text>
  <text x="${boxX + 32}" y="${by + 52}" font-size="22" font-weight="700" fill="${b.highlight ? t.accentStrong : t.text}">${esc(b.value)}</text>
  <text x="${boxX + boxW - 16}" y="${by + 48}" text-anchor="end" font-size="11" font-weight="400" fill="${t.muted}">${esc(b.sub)}</text>
</g>`;
  });

  const styles = `
.day{opacity:1;transform:scale(1);animation:dayPop 14s cubic-bezier(.22,1,.36,1) infinite}
@keyframes dayPop{
  0%,64%{opacity:1;transform:scale(1)}
  71%,76%{opacity:.15;transform:scale(.45)}
  82%,100%{opacity:1;transform:scale(1)}
}
.streak-hi{opacity:1;transform:scale(1);animation:streakPulse 14s ease-in-out infinite}
@keyframes streakPulse{
  0%,10%{opacity:1;transform:scale(1)}
  16%{opacity:1;transform:scale(1.2)}
  24%,64%{opacity:1;transform:scale(1)}
  70%,84%{opacity:0;transform:scale(.8)}
  90%{opacity:1;transform:scale(1.22)}
  96%,100%{opacity:1;transform:scale(1)}
}
${delayCss}
`;

  const legendY = 248;
  const body = `
${cardFrame(W, H, t)}
<rect x="36" y="24" width="12" height="12" rx="3" fill="${t.accent}"/>
<text x="58" y="35" font-size="15" font-weight="700" fill="${t.text}">${esc(heading)}</text>
${badge ? badge.svg : ""}
<line x1="2" y1="54" x2="${W - 2}" y2="54" stroke="${t.border}" stroke-width="1.5"/>
<!-- Calendar -->
${monthLabelsSvg}
<text x="36" y="${gY + step * 1 + 10}" font-size="10" fill="${t.muted}">Mon</text>
<text x="36" y="${gY + step * 3 + 10}" font-size="10" fill="${t.muted}">Wed</text>
<text x="36" y="${gY + step * 5 + 10}" font-size="10" fill="${t.muted}">Fri</text>
${calRects}
${streakRects}
<!-- Legend -->
<g transform="translate(68 ${legendY})">
  <rect x="0" y="0" width="12" height="12" rx="2.5" fill="${mode === "dark" ? t.accentStrong : t.squares[4]}" stroke="${mode === "dark" ? "#FFFFFF" : t.text}" stroke-width="1.2"/>
  <text x="20" y="10" font-size="11" fill="${t.muted}">Longest streak</text>
  <text x="646" y="10" text-anchor="end" font-size="11" fill="${t.muted}">Less</text>
  <rect x="656" y="0" width="12" height="12" rx="2.5" fill="${t.squares[0]}"/>
  <rect x="672" y="0" width="12" height="12" rx="2.5" fill="${t.squares[1]}"/>
  <rect x="688" y="0" width="12" height="12" rx="2.5" fill="${t.squares[2]}"/>
  <rect x="704" y="0" width="12" height="12" rx="2.5" fill="${t.squares[3]}"/>
  <rect x="720" y="0" width="12" height="12" rx="2.5" fill="${t.squares[4]}"/>
  <text x="740" y="10" font-size="11" fill="${t.muted}">More</text>
</g>
<line x1="876" y1="74" x2="876" y2="298" stroke="${t.border}" stroke-width="1.5" stroke-dasharray="4 6"/>
${statsPanelSvg}
`;

  return svgShell({
    width: W,
    height: H,
    title: "Contributions and Streak",
    fontCss,
    styles,
    body,
  });
}

// 7a. PROJECTS HEADING CARD (1280 x 72)
async function renderProjectsHeader({ config, theme, embedFont }) {
  const W = 1280;
  const H = 72;
  const t = theme;
  const count = (config.projects || []).length;
  const heading = "PROJECTS";
  const right = `${count} featured`;
  const fontCss = await embedFont(heading + right, [400, 700]);

  let squaresSvg = "";
  let delayCss = "";
  for (let i = 0; i < 12; i++) {
    const shade = (i % 4) + 1;
    delayCss += `.ph${i}{animation-delay:${(i * 0.08).toFixed(2)}s}`;
    squaresSvg += `<rect class="sq ph-sq ph${i}" x="${170 + i * 16}" y="30" width="11" height="11" rx="2.5" fill="${t.squares[shade]}"/>`;
  }

  const styles = `
.ph-sq{opacity:1;transform:scale(1);animation:phWave 10s ease-in-out infinite}
@keyframes phWave{
  0%,66%{opacity:1;transform:scale(1)}
  74%{opacity:.2;transform:scale(.45)}
  82%{opacity:1;transform:scale(1.15)}
  88%,100%{opacity:1;transform:scale(1)}
}
${delayCss}
`;

  const body = `
${cardFrame(W, H, t)}
<rect x="34" y="29" width="14" height="14" rx="3.5" fill="${t.accent}"/>
<text x="58" y="42" font-size="16" font-weight="700" fill="${t.text}">${esc(heading)}</text>
${squaresSvg}
<text x="${W - 34}" y="41" text-anchor="end" font-size="13" font-weight="400" fill="${t.muted}">${esc(right)}</text>
`;

  return svgShell({
    width: W,
    height: H,
    title: "Projects",
    fontCss,
    styles,
    body,
  });
}

// 7b. PROJECT CARD (630 x 220 — half width)
async function renderProjectCard({ project, index, theme, mode, embedFont }) {
  const W = 630;
  const H = 220;
  const t = theme;

  const descLines = wrapText(project.description || "", 56, 3);
  const tags = (project.tags || []).slice(0, 3);
  const lang = project.language || "";
  const allText = [project.name, descLines.join(" "), lang, ...tags].join("");
  const fontCss = await embedFont(allText, [400, 700]);

  const langDotColor = getLangColor(lang, index, mode, t);

  // Tags positioned right-aligned at bottom (clean neutral pills)
  let tagsSvg = "";
  let cursorRight = W - 30;
  for (let i = tags.length - 1; i >= 0; i--) {
    const tag = tags[i];
    const tw = Math.max(44, tag.length * 7.6 + 22);
    const tx = cursorRight - tw;
    tagsSvg += `<rect x="${fmt(tx)}" y="164" width="${fmt(tw)}" height="26" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
<text x="${fmt(tx + tw / 2)}" y="181" text-anchor="middle" font-size="11.5" font-weight="400" fill="${t.muted}">${esc(tag)}</text>`;
    cursorRight = tx - 8;
  }

  // Animated square accent strip along top-right corner
  let accentSquares = "";
  for (let i = 0; i < 4; i++) {
    accentSquares += `<rect class="sq p-sq ps${i}" x="${W - 96 + i * 13}" y="30" width="8" height="8" rx="2" fill="${t.squares[i + 1]}"/>`;
  }

  const baseDelay = (index * 0.25).toFixed(2);
  const styles = `
.p-card{opacity:1;transform:translateY(0);animation:pCard 12s cubic-bezier(.22,1,.36,1) infinite;animation-delay:${baseDelay}s}
@keyframes pCard{
  0%,68%{opacity:1;transform:translateY(0)}
  75%,79%{opacity:.2;transform:translateY(6px)}
  86%,100%{opacity:1;transform:translateY(0)}
}
.p-sq{opacity:1;transform:scale(1);animation:pSq 12s ease-in-out infinite}
@keyframes pSq{
  0%,62%{opacity:1;transform:scale(1)}
  70%{opacity:.15;transform:scale(.4)}
  80%,100%{opacity:1;transform:scale(1)}
}
.ps0{animation-delay:${(index * 0.25).toFixed(2)}s}
.ps1{animation-delay:${(index * 0.25 + 0.08).toFixed(2)}s}
.ps2{animation-delay:${(index * 0.25 + 0.16).toFixed(2)}s}
.ps3{animation-delay:${(index * 0.25 + 0.24).toFixed(2)}s}
`;

  const descSvg = descLines
    .map(
      (line, i) =>
        `<text x="30" y="${98 + i * 22}" font-size="14" font-weight="400" fill="${t.muted}">${esc(line)}</text>`
    )
    .join("");

  const repoIcon = renderIconSvg(findIcon("repo"), 34, 30, 18, t.muted);

  const body = `
${cardFrame(W, H, t)}
<g class="p-card">
  <rect x="26" y="22" width="34" height="34" rx="9" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
  ${repoIcon}
  <text x="72" y="45" font-size="18" font-weight="700" fill="${t.text}">${esc(project.name)}</text>
  ${accentSquares}
  <!-- Corner arrow -->
  <g transform="translate(${W - 42} 25)" fill="none" stroke="${t.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="2" y1="14" x2="14" y2="2"/>
    <polyline points="6 2 14 2 14 10"/>
  </g>
  <line x1="28" y1="68" x2="${W - 28}" y2="68" stroke="${t.border}" stroke-width="1"/>
  ${descSvg}
  <!-- Bottom bar -->
  <rect x="30" y="170" width="12" height="12" rx="3" fill="${langDotColor}"/>
  <text x="49" y="181" font-size="13" font-weight="700" fill="${t.text}">${esc(lang)}</text>
  ${tagsSvg}
</g>
`;

  return svgShell({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    fontCss,
    styles,
    body,
  });
}

// 8. LINK BUTTON CARD (300 x 76 — shown at 23% width)
async function renderLinkCard({ link, index, theme, embedFont }) {
  const W = 300;
  const H = 76;
  const t = theme;
  const fontCss = await embedFont(link.label, [700]);
  const icon = findIcon(link.icon || link.label);
  const iconColor = t.text;

  const delay = (index * 0.16).toFixed(2);
  const styles = `
.lk-dot{opacity:1;transform:scale(1);animation:lkDot 10s ease-in-out infinite;animation-delay:${delay}s}
@keyframes lkDot{
  0%,66%{opacity:1;transform:scale(1)}
  74%{opacity:.2;transform:scale(.45)}
  82%{opacity:1;transform:scale(1.18)}
  88%,100%{opacity:1;transform:scale(1)}
}
`;

  const body = `
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
<rect x="16" y="16" width="44" height="44" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
${renderIconSvg(icon, 26, 26, 24, iconColor)}
<text x="74" y="45" font-size="17" font-weight="700" fill="${t.text}">${esc(link.label)}</text>
<rect class="sq lk-dot" x="${W - 44}" y="33" width="9" height="9" rx="2.5" fill="${t.border}"/>
<rect class="sq lk-dot" x="${W - 30}" y="33" width="9" height="9" rx="2.5" fill="${t.accent}"/>
`;

  return svgShell({
    width: W,
    height: H,
    title: link.label,
    fontCss,
    styles,
    body,
  });
}

// 9. FOOTER CARD (1280 x 92)
async function renderFooter({ theme, mode, embedFont }) {
  const W = 1280;
  const H = 92;
  const t = theme;

  const cmd = "$ git push origin main";
  const done = "Everything up-to-date";
  const fontCss = await embedFont(cmd + done, [400, 700]);

  const bars = 24;
  const barX = 330;
  const barW = 20;
  const barGap = 6;
  const barY = 38;
  let barSvg = "";
  let delayCss = "";

  for (let i = 0; i < bars; i++) {
    const x = barX + i * (barW + barGap);
    const ratio = i / (bars - 1);
    const shadeIdx = ratio < 0.25 ? 1 : ratio < 0.55 ? 2 : ratio < 0.85 ? 3 : 4;
    const fill = mode === "dark" && i >= bars - 3 ? t.accentStrong : t.squares[shadeIdx];
    delayCss += `.fb${i}{animation-delay:${(i * 0.055).toFixed(2)}s}`;
    barSvg += `<rect x="${x}" y="${barY}" width="${barW}" height="16" rx="3.5" fill="${t.squares[0]}"/>
<rect class="sq f-bar fb${i}" x="${x}" y="${barY}" width="${barW}" height="16" rx="3.5" fill="${fill}"/>`;
  }

  const styles = `
.f-bar{opacity:1;transform:scale(1);animation:fFill 12s cubic-bezier(.22,1,.36,1) infinite}
@keyframes fFill{
  0%,66%{opacity:1;transform:scale(1)}
  73%,79%{opacity:0;transform:scale(.4)}
  86%,100%{opacity:1;transform:scale(1)}
}
.f-done{opacity:1;animation:fDone 12s ease-in-out infinite}
@keyframes fDone{
  0%,66%{opacity:1}
  72%,88%{opacity:0}
  94%,100%{opacity:1}
}
${delayCss}
`;

  const body = `
${cardFrame(W, H, t)}
<rect x="34" y="40" width="11" height="11" rx="2.5" fill="${t.accent}"/>
<text x="56" y="51" font-size="16" font-weight="700" fill="${t.text}">${esc(cmd)}</text>
${barSvg}
<text class="f-done" x="${W - 36}" y="51" text-anchor="end" font-size="15" font-weight="700" fill="${t.accentStrong}">${esc(done)}</text>
`;

  return svgShell({
    width: W,
    height: H,
    title: "git push origin main — Everything up-to-date",
    fontCss,
    styles,
    body,
  });
}

function pictureTag(name, width, alt) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${name}-light.svg" width="${width}">
</picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, offset) => {
      const idx = i + offset + 1;
      return `<a href="${p.url}">\n${pictureTag(`project-${idx}`, "49%", `${p.name}: ${p.description}`)}\n</a>`;
    });
    projectRows.push(`<p align="center">\n${pair.join("\n&nbsp;\n")}\n</p>`);
  }

  const linkRow = links
    .map((l, i) => `<a href="${l.url}">\n${pictureTag(`link-${i + 1}`, "23%", l.label)}\n</a>`)
    .join("\n&nbsp;\n");

  return `<!-- Auto-generated by profile/render.mjs — edit profile/config.json instead. -->
<p align="center">
${pictureTag("header", "100%", `${config.shortName} — ${config.role}`)}
</p>

<p align="center">
${pictureTag("about", "100%", `About ${config.shortName} as a git log graph`)}
</p>

<p align="center">
${pictureTag("stack", "100%", `Tech stack: ${(config.stack || []).map((s) => s.name).join(", ")}`)}
</p>

<p align="center">
${pictureTag("stats", "49%", `GitHub stats for ${config.username}`)}
&nbsp;
${pictureTag("languages", "49%", `Top programming languages for ${config.username}`)}
</p>

<p align="center">
${pictureTag("streak", "100%", `Contribution graph and streak for ${config.username}`)}
</p>

<p align="center">
${pictureTag("projects-header", "100%", "Featured projects")}
</p>

${projectRows.join("\n\n")}

<p align="center">
${linkRow}
</p>

<p align="center">
${pictureTag("footer", "100%", "git push origin main — Everything up-to-date")}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));

  let data;
  let isSample = false;
  try {
    const raw = await fs.readFile(DATA_PATH, "utf8");
    data = JSON.parse(raw);
    if (data.source === "sample") isSample = true;
    console.log(`Loaded GitHub data from profile/data/github.json (${data.source}).`);
  } catch {
    data = buildSampleData(config);
    isSample = true;
    console.log("No profile/data/github.json found — using clearly labeled sample data.");
  }

  const [font400, font700] = await Promise.all([
    fs.readFile(FONT_400_PATH),
    fs.readFile(FONT_700_PATH),
  ]);
  const embedFont = makeFontEmbedder(font400, font700);

  const photoPath = path.resolve(ROOT, config.photo || "profile/photo.jpg");
  const portraitGrid = await buildPortraitGrid(photoPath, config.photoCrop);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ["light", "dark"]) {
    const theme = config.theme[mode];
    outputs.push([
      `header-${mode}.svg`,
      await renderHeader({ config, theme, mode, portraitGrid, embedFont }),
    ]);
    outputs.push([
      `about-${mode}.svg`,
      await renderAbout({ config, theme, mode, embedFont }),
    ]);
    outputs.push([
      `stack-${mode}.svg`,
      await renderStack({ config, theme, mode, embedFont }),
    ]);
    outputs.push([
      `stats-${mode}.svg`,
      await renderStats({ data, isSample, theme, mode, embedFont }),
    ]);
    outputs.push([
      `languages-${mode}.svg`,
      await renderLanguages({ data, isSample, theme, mode, embedFont }),
    ]);
    outputs.push([
      `streak-${mode}.svg`,
      await renderStreak({ data, isSample, theme, mode, embedFont }),
    ]);
    outputs.push([
      `projects-header-${mode}.svg`,
      await renderProjectsHeader({ config, theme, embedFont }),
    ]);

    const projects = (config.projects || []).slice(0, 4);
    for (let i = 0; i < projects.length; i++) {
      outputs.push([
        `project-${i + 1}-${mode}.svg`,
        await renderProjectCard({ project: projects[i], index: i, theme, mode, embedFont }),
      ]);
    }

    const links = (config.links || []).slice(0, 4);
    for (let i = 0; i < links.length; i++) {
      outputs.push([
        `link-${i + 1}-${mode}.svg`,
        await renderLinkCard({ link: links[i], index: i, theme, mode, embedFont }),
      ]);
    }

    outputs.push([
      `footer-${mode}.svg`,
      await renderFooter({ theme, mode, embedFont }),
    ]);
  }

  for (const [filename, content] of outputs) {
    await fs.writeFile(path.join(CARDS_DIR, filename), content, "utf8");
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, "utf8");

  console.log(`Rendered ${outputs.length} SVG cards to profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
