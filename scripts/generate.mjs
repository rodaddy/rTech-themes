#!/usr/bin/env node
/**
 * Converts workbench theme definitions (themes.json + themes.css) into
 * T3 Code v1 theme JSON files (rtech-*) with all 61 color roles and scoped CSS.
 */
import fs from "node:fs";
import path from "node:path";

const sourceDir = process.argv[2];
const outDir = process.argv[3];

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

if (!sourceDir || !outDir) {
  fail("Usage: node generate.mjs <source-dir> <output-themes-dir>");
}

const themesJsonPath = path.join(sourceDir, "themes.json");
const themesCssPath = path.join(sourceDir, "themes.css");
if (!fs.existsSync(themesJsonPath) || !fs.existsSync(themesCssPath)) {
  fail(`Expected themes.json and themes.css inside '${sourceDir}'.`);
}

let themesJson;
let themesCss;
try {
  themesJson = JSON.parse(fs.readFileSync(themesJsonPath, "utf8"));
  themesCss = fs.readFileSync(themesCssPath, "utf8");
} catch (err) {
  fail(`Could not read/parse source files in '${sourceDir}': ${err.message}`);
}

if (!Array.isArray(themesJson) || themesJson.length === 0) {
  fail("themes.json must be a non-empty JSON array.");
}

const ANIMATED_KEYS = new Set([
  "abyssal-bio-anim",
  "neon-noir-anim",
  "city-rain-anim",
  "diwali-anim",
]);

const THEME_ID_RE = /^(?!(?:system|light|dark)$)[a-z0-9](?:[a-z0-9-]{0,47})$/;
const RESERVED_IDS = new Set([
  "system",
  "light",
  "dark",
  "t3-code",
  "t3-chat",
  "grove",
  "ocean",
  "ember",
  "iris",
  "t3-chat-dark",
  "t3-grove",
  "t3-ocean",
  "t3-ember",
  "t3-iris",
]);

const ID_MAP = {
  default: "rtech-light",
  space: "rtech-space-teal",
  "space-purple": "rtech-space-violet",
  "space-amber": "rtech-space-amber",
  "space-rose": "rtech-space-rose",
  magma: "rtech-magma",
  bioluminescence: "rtech-bioluminescence",
  noir: "rtech-noir",
  "abyssal-bio-anim": "rtech-abyssal-bio",
  "neon-noir-anim": "rtech-neon-noir",
  "city-rain-anim": "rtech-city-rain",
  "diwali-anim": "rtech-diwali",
  fall: "rtech-fall",
  halloween: "rtech-halloween",
  thanksgiving: "rtech-thanksgiving",
  christmas: "rtech-christmas",
  winter: "rtech-winter",
  "ufo-abduction": "rtech-ufo-abduction",
  "ufo-area51": "rtech-ufo-area51",
  "ufo-mothership": "rtech-ufo-mothership",
  "ufo-roswell": "rtech-ufo-roswell",
  genesis: "rtech-genesis",
  prairie: "rtech-prairie",
  obsidian: "rtech-obsidian",
};

// Quote- and escape-aware extraction of --preview-background / --preview-band
function extractCssProp(body, propName) {
  const idx = body.indexOf(`${propName}:`);
  if (idx === -1) return null;
  let i = idx + propName.length + 1;
  let inQuote = null;
  let escaped = false;
  let out = "";
  for (; i < body.length; i++) {
    const ch = body[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (inQuote) {
      out += ch;
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      out += ch;
      continue;
    }
    if (ch === ";") break;
    out += ch;
  }
  return out.trim() || null;
}

function extractPreviewVars(cssText) {
  const map = new Map();
  const blockRe = /\[data-theme="([^"]+)"\]\s*\{([^}]+)\}/g;
  for (const m of cssText.matchAll(blockRe)) {
    const key = m[1];
    const body = m[2];
    const previewBackground = extractCssProp(body, "--preview-background");
    const previewBand = extractCssProp(body, "--preview-band");
    if (previewBackground || previewBand) {
      map.set(key, { previewBackground, previewBand });
    }
  }
  return map;
}

function parseColor(str) {
  if (typeof str !== "string") return null;
  const s = str.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgba = s.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i,
  );
  if (rgba) {
    const r = Number(rgba[1]);
    const g = Number(rgba[2]);
    const b = Number(rgba[3]);
    const a = rgba[4] !== undefined ? Number(rgba[4]) : 1;
    if ([r, g, b, a].some((v) => !Number.isFinite(v))) return null;
    return { r, g, b, a: Math.max(0, Math.min(1, a)) };
  }
  return null;
}

function requireHex(str, label) {
  const c = parseColor(str);
  if (!c) fail(`Invalid color for ${label}: ${JSON.stringify(str)}`);
  return toHex(c);
}

function clamp(n, min = 0, max = 255) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function toHex({ r, g, b }) {
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function blend(fgStr, bgStr, alphaOverride) {
  const fg = parseColor(fgStr);
  const bg = parseColor(bgStr);
  if (!fg || !bg) {
    fail(`Invalid color in blend(${JSON.stringify(fgStr)}, ${JSON.stringify(bgStr)})`);
  }
  const a = alphaOverride !== undefined ? alphaOverride : fg.a;
  return toHex({
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
  });
}

function relLuminance(hexStr) {
  const c = parseColor(hexStr);
  if (!c) return 0;
  const ch = [c.r, c.g, c.b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function contrastRatio(hexA, hexB) {
  const l1 = relLuminance(hexA);
  const l2 = relLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function bestForeground(bgHex, lightCandidate = "#ffffff", darkCandidate = "#111111") {
  return contrastRatio(lightCandidate, bgHex) >= contrastRatio(darkCandidate, bgHex)
    ? lightCandidate
    : darkCandidate;
}

// Nudges fgHex toward white (on dark bg) or near-black (on light bg) until contrast >= minRatio
function ensureContrast(fgHex, bgHex, minRatio = 4.5) {
  if (contrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
  const target = relLuminance(bgHex) < 0.35 ? "#ffffff" : "#0b0f14";
  for (let step = 1; step <= 40; step++) {
    const candidate = blend(target, fgHex, step / 40);
    if (contrastRatio(candidate, bgHex) >= minRatio) return candidate;
  }
  return target;
}

function ensureContrastAgainstAll(fgHex, bgList, minRatio = 4.5) {
  let current = fgHex;
  for (const bg of bgList) {
    current = ensureContrast(current, bg, minRatio);
  }
  return current;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function encodeSvgDataUri(svg) {
  return (
    "url(\"data:image/svg+xml," +
    svg
      .replace(/\s+/g, " ")
      .replace(/"/g, "'")
      .replace(/#/g, "%23")
      .replace(/</g, "%3C")
      .replace(/>/g, "%3E")
      .trim() +
    "\")"
  );
}

function makeRainSvg(width, height, seed, count, colors, strokeWidth, lenMin, lenMax) {
  const rand = seededRand(seed);
  const lines = [];
  for (let i = 0; i < count; i++) {
    const x = Math.round(rand() * width);
    const y = Math.round(rand() * height);
    const len = Math.round(lenMin + rand() * (lenMax - lenMin));
    const dx = -Math.round(len * 0.5);
    const color = colors[i % colors.length];
    const op = (0.13 + rand() * 0.08).toFixed(3);
    lines.push(
      `<line x1='${x}' y1='${y}' x2='${x + dx}' y2='${y + len}' stroke='${color}' stroke-width='${strokeWidth}' stroke-opacity='${op}' stroke-linecap='round'/>`,
    );
  }
  return encodeSvgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${lines.join("")}</svg>`,
  );
}

function makeOrbSvg(width, height, seed, count, colors, coreColor) {
  const rand = seededRand(seed);
  const circles = [];
  for (let i = 0; i < count; i++) {
    const cx = Math.round(16 + rand() * (width - 32));
    const cy = Math.round(16 + rand() * (height - 32));
    const r = +(0.7 + rand() * 1.1).toFixed(1);
    const glowR = +(r * 3.0).toFixed(1);
    const color = colors[i % colors.length];
    const op = (0.04 + rand() * 0.05).toFixed(3);
    circles.push(
      `<circle cx='${cx}' cy='${cy}' r='${glowR}' fill='${color}' fill-opacity='${(Number(op) * 0.45).toFixed(3)}'/>` +
        `<circle cx='${cx}' cy='${cy}' r='${r}' fill='${coreColor}' fill-opacity='${op}'/>`,
    );
  }
  return encodeSvgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${circles.join("")}</svg>`,
  );
}

// Quote-, escape-, and paren-aware CSS comma splitter
function splitCssLayers(val) {
  if (!val) return [];
  const out = [];
  let depth = 0;
  let inQuote = null;
  let escaped = false;
  let cur = "";
  for (const ch of val) {
    if (escaped) {
      cur += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      cur += ch;
      escaped = true;
      continue;
    }
    if (inQuote) {
      cur += ch;
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      cur += ch;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function isSafeT3CssImage(layer) {
  if (/@import|\bimage-set\(|\bsrc\(/i.test(layer)) return false;
  if (/^url\(/i.test(layer)) {
    return /^url\(\s*["']?(?:data:|#)/i.test(layer);
  }
  return /^(?:linear-gradient|radial-gradient|conic-gradient|repeating-linear-gradient|repeating-radial-gradient)\(/i.test(
    layer,
  );
}

function extractImageLayers(previewBackground) {
  return splitCssLayers(previewBackground).filter(isSafeT3CssImage);
}

function tameDarkGradientLayers(layers, isDark) {
  if (!isDark) return layers;
  return layers.map((layer) =>
    /^radial-gradient\(/i.test(layer)
      ? layer.replace(
          /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)/g,
          (_, r, g, b, a) => {
            const av = parseFloat(a);
            const next = av > 0.25 ? Math.min(0.32, +(av * 0.55).toFixed(2)) : av;
            return `rgba(${r}, ${g}, ${b}, ${next})`;
          },
        )
      : layer,
  );
}

const BACKDROP_TARGETS =
  '[data-workspace-area="conversation"],\n[data-settings-page-scroll]';

function buildAnimatedConversationCss(themeKey, id, palette, previewVars) {
  const gradLayers = tameDarkGradientLayers(
    extractImageLayers(previewVars?.previewBackground),
    true,
  );
  const scrim = `linear-gradient(${palette.canvas}b8, ${palette.canvas}cc)`;
  const staticLayers = [scrim, ...gradLayers];
  const staticRepeat = staticLayers.map(() => "no-repeat").join(", ");
  const staticSize = staticLayers.map(() => "cover").join(", ");
  const staticPos = staticLayers.map(() => "center").join(", ");

  if (themeKey === "city-rain-anim" || themeKey === "neon-noir-anim") {
    const isNeon = themeKey === "neon-noir-anim";
    const colors1 = isNeon
      ? ["#38bdf8", "#fb7185", "#f43f5e", "#e2e8f0"]
      : ["#e0f2fe", "#bae6fd", "#cbd5e1", "#94a3b8"];
    const colors2 = isNeon
      ? ["#06b6d4", "#f43f5e", "#38bdf8"]
      : ["#bae6fd", "#94a3b8", "#e2e8f0"];
    const layer1 = makeRainSvg(440, 880, isNeon ? 6532 : 51730, 14, colors1, 0.85, 14, 24);
    const layer2 = makeRainSvg(560, 1120, isNeon ? 9911 : 71331, 10, colors2, 0.65, 10, 18);
    const dur = isNeon ? "13s" : "11s";
    return (
      `@keyframes rtech-rain-${id} {\n` +
      `  0% { background-position: 0px 0px, 0px 0px, ${staticPos}; }\n` +
      `  100% { background-position: -880px 1760px, -560px 1120px, ${staticPos}; }\n` +
      `}\n` +
      `${BACKDROP_TARGETS} {\n` +
      `  background-color: ${palette.canvas} !important;\n` +
      `  background-image: ${layer1}, ${layer2}, ${staticLayers.join(", ")} !important;\n` +
      `  background-repeat: repeat, repeat, ${staticRepeat} !important;\n` +
      `  background-size: 440px 880px, 560px 1120px, ${staticSize} !important;\n` +
      `  animation: rtech-rain-${id} ${dur} linear infinite !important;\n` +
      `}\n` +
      `@media (prefers-reduced-motion: reduce) {\n` +
      `  ${BACKDROP_TARGETS} { animation: none !important; }\n` +
      `}`
    );
  }

  const isDiwali = themeKey === "diwali-anim";
  const colors = isDiwali
    ? ["#fef08a", "#fde047", "#fbbf24", "#f59e0b", "#f97316", "#fb7185"]
    : ["#99f6e4", "#67e8f9", "#c4b5fd", "#38bdf8"];
  const core = isDiwali ? "#fffbeb" : "#ffffff";
  const layer1 = makeOrbSvg(480, 480, isDiwali ? 53665 : 43893, 12, colors, core);
  const layer2 = makeOrbSvg(640, 640, isDiwali ? 81221 : 64109, 9, colors, core);
  const dur = isDiwali ? "44s" : "48s";
  return (
    `@keyframes rtech-float-${id} {\n` +
    `  0% { background-position: 0px 0px, 0px 0px, ${staticPos}; }\n` +
    `  100% { background-position: 0px -480px, 0px -640px, ${staticPos}; }\n` +
    `}\n` +
    `${BACKDROP_TARGETS} {\n` +
    `  background-color: ${palette.canvas} !important;\n` +
    `  background-image: ${layer1}, ${layer2}, ${staticLayers.join(", ")} !important;\n` +
    `  background-repeat: repeat, repeat, ${staticRepeat} !important;\n` +
    `  background-size: 480px 480px, 640px 640px, ${staticSize} !important;\n` +
    `  animation: rtech-float-${id} ${dur} linear infinite !important;\n` +
    `}\n` +
    `@media (prefers-reduced-motion: reduce) {\n` +
    `  ${BACKDROP_TARGETS} { animation: none !important; }\n` +
    `}`
  );
}

function buildCss(theme, id, appearance, palette, previewVars) {
  const isDark = appearance === "dark";
  const isAnimated = ANIMATED_KEYS.has(theme.key);
  const rules = [];
  const gradLayers = tameDarkGradientLayers(
    extractImageLayers(previewVars?.previewBackground),
    isDark,
  );

  if (isAnimated) {
    rules.push(buildAnimatedConversationCss(theme.key, id, palette, previewVars));
  } else if (gradLayers.length > 0) {
    const scrim = isDark
      ? `linear-gradient(${palette.canvas}b8, ${palette.canvas}cc)`
      : `linear-gradient(${palette.canvas}48, ${palette.canvas}66)`;
    rules.push(
      `${BACKDROP_TARGETS} {\n` +
        `  background-color: ${palette.canvas} !important;\n` +
        `  background-image: ${[scrim, ...gradLayers].join(", ")} !important;\n` +
        `  background-repeat: no-repeat !important;\n` +
        `  background-size: cover !important;\n` +
        `}`,
    );
  }

  if (gradLayers.length > 0) {
    const sidebarScrim = `linear-gradient(${palette.sidebar}d9, ${palette.sidebar}e6)`;
    rules.push(
      `[data-slot="sidebar-inner"] {\n` +
        `  background-color: ${palette.sidebar} !important;\n` +
        `  background-image: ${[sidebarScrim, ...gradLayers].join(", ")} !important;\n` +
        `  background-repeat: no-repeat !important;\n` +
        `  background-size: cover !important;\n` +
        `}`,
    );
  }

  if (previewVars?.previewBand && isSafeT3CssImage(previewVars.previewBand)) {
    rules.push(
      `[data-chat-header] {\n` +
        `  background-color: ${palette.canvas}${isDark ? "cc" : "d9"} !important;\n` +
        `  backdrop-filter: blur(12px) !important;\n` +
        `  border-bottom: 2px solid transparent !important;\n` +
        `  border-image: ${previewVars.previewBand} 1 !important;\n` +
        `}`,
    );
  }

  rules.push(
    `[data-slot="composer-host"] {\n` +
      `  background-color: ${palette.surface}${isDark ? "d9" : "e6"} !important;\n` +
      `  backdrop-filter: blur(14px) !important;\n` +
      `  border-color: ${palette.border} !important;\n` +
      `  box-shadow: 0 4px 20px ${isDark ? "rgba(0, 0, 0, 0.45)" : "rgba(0, 0, 0, 0.08)"} !important;\n` +
      `}`,
  );

  rules.push(
    `[data-user-message-bubble] {\n` +
      `  background-color: ${palette.messageSurface}${isDark ? "cc" : "e0"} !important;\n` +
      `  backdrop-filter: blur(10px) !important;\n` +
      `  border: 1px solid ${palette.accent}44 !important;\n` +
      `}`,
  );

  const css = rules.join("\n\n");
  if (css.length > 100000) {
    fail(`Generated CSS for '${id}' exceeds T3 Code's 100,000-character limit.`);
  }
  return css;
}

function buildTheme(theme, previewMap) {
  if (!theme || typeof theme.key !== "string" || typeof theme.name !== "string" || !theme.colors) {
    fail(`Malformed theme entry: ${JSON.stringify(theme?.key ?? theme)}`);
  }
  const id = ID_MAP[theme.key] ?? `rtech-${theme.key}`;
  if (!THEME_ID_RE.test(id) || RESERVED_IDS.has(id)) {
    fail(`Invalid or reserved T3 theme ID '${id}' for source key '${theme.key}'.`);
  }

  const c = theme.colors;
  const solidBg = requireHex(c.paperSolid, `${theme.key}.paperSolid`);
  const isDark = relLuminance(solidBg) < 0.35;
  const appearance = isDark ? "dark" : "light";

  const canvas = isDark
    ? solidBg
    : c.cream && c.cream !== "transparent"
      ? requireHex(c.cream, `${theme.key}.cream`)
      : solidBg;
  const surface = isDark ? blend(c.ink, solidBg, 0.045) : solidBg;
  const surfaceRaised = isDark
    ? blend(c.ink, solidBg, 0.075)
    : c.paperWarm
      ? blend(c.paperWarm, solidBg, 0.65)
      : blend(c.ink, solidBg, 0.03);
  const surfaceOverlay = isDark ? blend(c.ink, solidBg, 0.11) : solidBg;

  const accent = requireHex(c.sageDeep, `${theme.key}.sageDeep`);
  const accentForeground = bestForeground(accent, "#ffffff", "#0b0f14");

  const secondaryAccent = requireHex(c.terracotta, `${theme.key}.terracotta`);
  const updateColor = isDark
    ? secondaryAccent
    : requireHex(c.sage, `${theme.key}.sage`);
  const updateSurface = blend(
    c.terracottaSoft || c.terracotta,
    canvas,
    isDark ? 0.22 : 0.35,
  );
  const rawUpdateFg = isDark
    ? blend(c.terracotta, "#ffffff", 0.25)
    : requireHex(c.sageDeep, `${theme.key}.sageDeep`);
  const updateForeground = ensureContrastAgainstAll(rawUpdateFg, [updateSurface, canvas], 4.5);

  const border = isDark
    ? blend(c.ink4, solidBg, 0.55)
    : blend(c.ink4, canvas, 0.38);
  const inputBorder = isDark
    ? blend(c.ink4, solidBg, 0.72)
    : blend(c.ink4, canvas, 0.55);

  const sidebar = isDark
    ? blend("#000000", solidBg, 0.35)
    : blend(c.sageWash || c.paperWarm, canvas, 0.7);
  const sidebarBorder = isDark
    ? blend(c.ink4, sidebar, 0.45)
    : blend(c.ink4, sidebar, 0.32);

  const text = ensureContrastAgainstAll(
    requireHex(c.ink, `${theme.key}.ink`),
    [canvas, surface, sidebar],
    4.5,
  );
  const textMuted = ensureContrastAgainstAll(
    requireHex(c.ink3, `${theme.key}.ink3`),
    [canvas, surface, sidebar],
    4.5,
  );
  const textSecondary = ensureContrastAgainstAll(
    requireHex(c.ink2, `${theme.key}.ink2`),
    [canvas, surface],
    4.5,
  );

  const error = requireHex(c.danger, `${theme.key}.danger`);
  const errorSurface = blend(c.dangerSoft, canvas, isDark ? 0.24 : 0.75);
  const rawErrorFg = isDark ? blend(c.danger, "#ffffff", 0.2) : error;
  const errorForeground = ensureContrastAgainstAll(rawErrorFg, [errorSurface, canvas], 4.5);

  const warning = requireHex(c.butter, `${theme.key}.butter`);
  const warningSurface = blend(c.butterSoft, canvas, isDark ? 0.22 : 0.75);
  const rawWarningFg = isDark
    ? warning
    : requireHex(c.butterDeep, `${theme.key}.butterDeep`);
  const warningForeground = ensureContrastAgainstAll(rawWarningFg, [warningSurface, canvas], 4.5);

  const accentSurface = blend(c.sageSoft, canvas, isDark ? 0.24 : 0.65);
  const accentSurfaceForeground = ensureContrast(text, accentSurface, 4.5);

  const messageSurface = isDark
    ? blend(c.sageWash, solidBg, 0.16)
    : blend(c.sageWash, canvas, 0.85);
  let messageAction = accent;
  let messageActionForeground = bestForeground(messageAction, "#ffffff", "#0b0f14");
  if (contrastRatio(messageActionForeground, messageAction) < 4.5) {
    const nudgeTarget = messageActionForeground === "#ffffff" ? "#000000" : "#ffffff";
    for (let step = 1; step <= 30; step++) {
      const cand = blend(nudgeTarget, messageAction, step / 30);
      if (contrastRatio(messageActionForeground, cand) >= 4.5) {
        messageAction = cand;
        break;
      }
    }
  }
  let messageActionHover = isDark
    ? blend("#ffffff", messageAction, 0.14)
    : blend("#000000", messageAction, 0.14);
  if (contrastRatio(messageActionForeground, messageActionHover) < 4.5) {
    const hoverTarget = messageActionForeground === "#ffffff" ? "#000000" : "#ffffff";
    for (let step = 1; step <= 30; step++) {
      const cand = blend(hoverTarget, messageActionHover, step / 30);
      if (contrastRatio(messageActionForeground, cand) >= 4.5) {
        messageActionHover = cand;
        break;
      }
    }
  }

  const searchMatchBg = isDark
    ? blend(c.butter, solidBg, 0.36)
    : blend(c.butter, "#ffffff", 0.55);
  const searchMatchFg = ensureContrast(
    bestForeground(searchMatchBg, "#ffffff", "#141008"),
    searchMatchBg,
    4.5,
  );
  const searchMatchActiveBg = warning;
  const searchMatchActiveFg = ensureContrast(
    bestForeground(searchMatchActiveBg, "#ffffff", "#141008"),
    searchMatchActiveBg,
    4.5,
  );

  const codeBackground = isDark
    ? blend("#000000", solidBg, 0.28)
    : blend(c.paperWarm || "#f6f8fa", "#ffffff", 0.75);

  const terminalBg = isDark ? blend("#000000", solidBg, 0.22) : canvas;
  const terminalSel = blend(accent, terminalBg, isDark ? 0.3 : 0.22);

  const colors = {
    canvas,
    chrome: canvas,
    toolbar: canvas,
    toolbarForeground: text,
    toolbarBorder: border,
    toolbarControl: surface,
    toolbarControlForeground: text,
    toolbarControlHover: isDark
      ? blend(c.ink, surface, 0.08)
      : blend(c.ink, surface, 0.05),
    surface,
    surfaceRaised,
    surfaceOverlay,
    text,
    textMuted,
    border,
    input: inputBorder,
    focus: accent,
    accent,
    accentForeground: ensureContrast(accentForeground, accent, 4.5),
    secondary: isDark
      ? blend(c.ink, solidBg, 0.07)
      : blend(c.paperWarm, canvas, 0.85),
    secondaryForeground: text,
    muted: isDark
      ? blend(c.ink, solidBg, 0.06)
      : blend(c.paperWarm, canvas, 0.75),
    mutedForeground: textMuted,
    placeholder: textMuted,
    secondaryLabel: textSecondary,
    iconMuted: textMuted,
    error,
    errorForeground,
    errorSurface,
    warning,
    warningForeground,
    warningSurface,
    update: updateColor,
    updateForeground,
    updateSurface,
    accentSurface,
    accentSurfaceForeground,
    messageSurface,
    messageForeground: ensureContrast(text, messageSurface, 4.5),
    messageAction,
    messageActionForeground,
    messageActionHover,
    codeBackground,
    codeForeground: ensureContrast(text, codeBackground, 4.5),
    searchMatchBackground: searchMatchBg,
    searchMatchForeground: searchMatchFg,
    searchMatchActiveBackground: searchMatchActiveBg,
    searchMatchActiveForeground: searchMatchActiveFg,
    sidebar,
    sidebarForeground: text,
    sidebarMutedForeground: textMuted,
    sidebarControlSurface: isDark
      ? blend(c.ink, sidebar, 0.06)
      : blend(c.ink, sidebar, 0.04),
    sidebarRowHover: isDark
      ? blend(accent, sidebar, 0.12)
      : blend(accent, sidebar, 0.08),
    sidebarRowActive: isDark
      ? blend(accent, sidebar, 0.2)
      : blend(accent, sidebar, 0.14),
    sidebarRowSelected: isDark
      ? blend(accent, sidebar, 0.16)
      : blend(accent, sidebar, 0.11),
    sidebarBorder,
    terminalBackground: terminalBg,
    terminalForeground: ensureContrast(text, terminalBg, 4.5),
    terminalCursor: accent,
    terminalSelection: terminalSel,
    terminalScrollbar: isDark
      ? blend(c.ink4, terminalBg, 0.55)
      : blend(c.ink4, terminalBg, 0.45),
    terminalScrollbarHover: isDark
      ? blend(c.ink3, terminalBg, 0.7)
      : blend(c.ink3, terminalBg, 0.65),
  };

  const displayName = `rTech · ${theme.name}`.slice(0, 48);
  const previewVars = previewMap.get(theme.key);
  const css = buildCss(theme, id, appearance, colors, previewVars);

  return {
    id,
    sourceKey: theme.key,
    animated: ANIMATED_KEYS.has(theme.key),
    previewBand: previewVars?.previewBand || null,
    secondaryAccent,
    theme: {
      version: 1,
      name: displayName,
      appearance,
      canvas,
      accent,
      colors,
      css,
    },
  };
}

// Build and validate the entire pack in memory before writing any file
const previewMap = extractPreviewVars(themesCss);
const seenIds = new Set();
const builtList = [];
const manifest = [];

for (const raw of themesJson) {
  const built = buildTheme(raw, previewMap);
  if (seenIds.has(built.id)) {
    fail(`Duplicate theme ID '${built.id}' in source themes.json.`);
  }
  seenIds.add(built.id);
  builtList.push(built);
  manifest.push({
    id: built.id,
    name: built.theme.name,
    sourceKey: built.sourceKey,
    appearance: built.theme.appearance,
    animated: built.animated,
    canvas: built.theme.canvas,
    accent: built.theme.accent,
    secondaryAccent: built.secondaryAccent,
    text: built.theme.colors.text,
    surface: built.theme.colors.surface,
    sidebar: built.theme.colors.sidebar,
    previewBand: built.previewBand,
  });
}

fs.mkdirSync(outDir, { recursive: true });
for (const built of builtList) {
  const filePath = path.join(outDir, `${built.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(built.theme, null, 2) + "\n");
}
const manifestPath = path.join(path.dirname(path.resolve(outDir)), "manifest.json");
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

console.log(`Generated ${manifest.length} T3 Code themes in ${outDir} and updated ${manifestPath}`);
