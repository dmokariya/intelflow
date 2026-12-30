#!/usr/bin/env node
// Generates the Google Play developer page assets:
// - store/images/developer-icon-512.png (512x512, 24-bit RGB PNG, opaque)
// - store/images/developer-header-4096x2304.jpg (4096x2304, opaque JPEG)
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const CREAM = "#F7EFDF";
const INK = "#071012";
const GOLD = "#E0BF68";
const GREEN = "#62D6A6";
const MINT = "#7FD6B4";
const LIME = "#C8F229";

const MARK_PATHS = `
  <path d="M16 16v32c8.4 0 13-5.8 13-14V16H16Z" fill="#35A77A"/>
  <path d="M33 16c9.4 0 14.5 4.6 14.5 12.8-8.5 0-13.8.3-18.8 7.6V27.8C28.7 21.8 30.4 18.4 33 16Z" fill="${CREAM}"/>
  <path d="M33.5 32.5c7.9 0 12 1.2 12 8.1-6.8 0-11.6 1.8-17.1 8.3v-7.9c0-3.9 1.8-6.8 5.1-8.5Z" fill="${LIME}"/>
  <path d="M30.5 51.5c3.9-6.9 8.5-9 13-9-.7 5.9-5.2 9.3-13 10v-1Z" fill="#35A77A"/>
`;

function iconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <radialGradient id="bg" cx="248" cy="218" r="390" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#173C35"/>
        <stop offset="0.42" stop-color="#0C2221"/>
        <stop offset="0.78" stop-color="#081517"/>
        <stop offset="1" stop-color="#050D0F"/>
      </radialGradient>
      <radialGradient id="glow" cx="256" cy="250" r="200" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#35A77A" stop-opacity="0.34"/>
        <stop offset="0.55" stop-color="#35A77A" stop-opacity="0.10"/>
        <stop offset="1" stop-color="#35A77A" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="rim" x1="90" y1="70" x2="420" y2="450" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="${CREAM}" stop-opacity="0.26"/>
        <stop offset="0.45" stop-color="${CREAM}" stop-opacity="0.04"/>
        <stop offset="1" stop-color="${GREEN}" stop-opacity="0.16"/>
      </linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="22"/></filter>
    </defs>
    <rect width="512" height="512" fill="url(#bg)"/>
    <circle cx="256" cy="252" r="196" fill="url(#glow)"/>
    <circle cx="256" cy="256" r="238" fill="none" stroke="url(#rim)" stroke-width="2.5"/>
    <circle cx="256" cy="256" r="213" fill="none" stroke="${CREAM}" stroke-opacity="0.07" stroke-width="2"/>
    <g opacity="0.5" filter="url(#blur)">
      <path d="M16 16v32c8.4 0 13-5.8 13-14V16H16Z" transform="translate(-29.75 -50) scale(9)" fill="#35A77A"/>
    </g>
    <g transform="translate(-29.75 -50) scale(9)">
      ${MARK_PATHS}
    </g>
  </svg>`;
}

function card({ x, y, w, h, rotate, accent, accentText, category, sources, lines = [0.86, 0.72, 0.78] }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pillW = 44 + category.length * 18 + 42;
  const body = lines
    .map((ratio, index) => `<rect x="${x + 44}" y="${y + 172 + index * 46}" width="${(w - 88) * ratio}" height="22" rx="11" fill="${CREAM}" fill-opacity="${index === 0 ? 0.34 : 0.24}"/>`)
    .join("\n      ");
  return `<g transform="rotate(${rotate} ${cx} ${cy})" opacity="0.78">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34" fill="url(#cardFill)" stroke="${accent}" stroke-opacity="0.36" stroke-width="2.5"/>
    <rect x="${x + 44}" y="${y + 42}" width="${pillW}" height="56" rx="28" fill="${accent}" fill-opacity="0.13" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>
    <text x="${x + 44 + pillW / 2}" y="${y + 79}" text-anchor="middle" font-family="Avenir Next" font-weight="600" font-size="25" letter-spacing="3" fill="${accentText}">${category}</text>
    <text x="${x + w - 44}" y="${y + 79}" text-anchor="end" font-family="Avenir Next" font-weight="500" font-size="24" letter-spacing="2" fill="#93A7A2">${sources}</text>
    <line x1="${x + 44}" y1="${y + 128}" x2="${x + w - 44}" y2="${y + 128}" stroke="${CREAM}" stroke-opacity="0.12" stroke-width="2"/>
    ${body}
    <text x="${x + 44}" y="${y + 352}" font-family="Avenir Next" font-weight="600" font-size="20" letter-spacing="4" fill="#7F9690">PUBLISHER EXCERPT</text>
    <rect x="${x + 44}" y="${y + 380}" width="${(w - 88) * 0.9}" height="14" rx="7" fill="${CREAM}" fill-opacity="0.16"/>
    <rect x="${x + 44}" y="${y + 410}" width="${(w - 88) * 0.7}" height="14" rx="7" fill="${CREAM}" fill-opacity="0.13"/>
    <line x1="${x + 44}" y1="${y + h - 72}" x2="${x + w - 44}" y2="${y + h - 72}" stroke="${CREAM}" stroke-opacity="0.10" stroke-width="2"/>
    <circle cx="${x + 54}" cy="${y + h - 36}" r="8" fill="${accent}"/>
    <rect x="${x + 78}" y="${y + h - 43}" width="176" height="14" rx="7" fill="${CREAM}" fill-opacity="0.28"/>
    <path d="M${x + w - 64} ${y + h - 28}l18-18M${x + w - 62} ${y + h - 46}h16v16" fill="none" stroke="${accentText}" stroke-opacity="0.8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function headerSvg() {
  const cards = [
    card({ x: 80, y: 250, w: 690, h: 530, rotate: -8, accent: "#D8B65C", accentText: "#EBD292", category: "POLICY", sources: "SEBI · PIB" }),
    card({ x: 210, y: 1370, w: 660, h: 450, rotate: 5, accent: GREEN, accentText: "#B8F0DA", category: "MARKETS", sources: "RBI · NSE", lines: [0.9, 0.68, 0.8] }),
    card({ x: 3316, y: 270, w: 700, h: 520, rotate: 7, accent: "#8EC8FF", accentText: "#C4E3FF", category: "TECHNOLOGY", sources: "MEITY · TRAI", lines: [0.78, 0.9, 0.66] }),
    card({ x: 3200, y: 1430, w: 730, h: 460, rotate: -6, accent: "#E0BF68", accentText: "#F0D691", category: "WORLD", sources: "PIB · UN NEWS", lines: [0.88, 0.74, 0.6] }),
  ].join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="2304" viewBox="0 0 4096 2304">
    <defs>
      <radialGradient id="bg" cx="2048" cy="1020" r="2120" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#174239"/>
        <stop offset="0.3" stop-color="#0D2A27"/>
        <stop offset="0.62" stop-color="#08191A"/>
        <stop offset="1" stop-color="#050D0F"/>
      </radialGradient>
      <radialGradient id="warm" cx="3720" cy="160" r="1250" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#A97824" stop-opacity="0.24"/>
        <stop offset="0.55" stop-color="#A97824" stop-opacity="0.07"/>
        <stop offset="1" stop-color="#A97824" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="cool" cx="240" cy="2230" r="1400" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#1E6B56" stop-opacity="0.42"/>
        <stop offset="0.6" stop-color="#1E6B56" stop-opacity="0.1"/>
        <stop offset="1" stop-color="#1E6B56" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="spot" cx="2048" cy="1040" r="1120" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#2A7B64" stop-opacity="0.22"/>
        <stop offset="0.55" stop-color="#2A7B64" stop-opacity="0.07"/>
        <stop offset="1" stop-color="#2A7B64" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="vignette" cx="2048" cy="1152" r="2300" gradientUnits="userSpaceOnUse">
        <stop offset="0.45" stop-color="#020708" stop-opacity="0"/>
        <stop offset="1" stop-color="#020708" stop-opacity="0.62"/>
      </radialGradient>
      <linearGradient id="cardFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#153230" stop-opacity="0.88"/>
        <stop offset="1" stop-color="#0A181A" stop-opacity="0.9"/>
      </linearGradient>
      <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0D2020"/>
        <stop offset="1" stop-color="#050D0F"/>
      </linearGradient>
      <linearGradient id="ruleGold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${GOLD}" stop-opacity="0"/>
        <stop offset="0.5" stop-color="${GOLD}" stop-opacity="0.7"/>
        <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
      </linearGradient>
      <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="30"/>
      </filter>
      <filter id="markGlow" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="55"/>
      </filter>
    </defs>

    <rect width="4096" height="2304" fill="url(#bg)"/>
    <rect width="4096" height="2304" fill="url(#warm)"/>
    <rect width="4096" height="2304" fill="url(#cool)"/>
    <rect width="4096" height="2304" fill="url(#spot)"/>

    <!-- layered signal rings -->
    <g fill="none" stroke="${CREAM}" stroke-opacity="0.06" stroke-width="3">
      <circle cx="2048" cy="1120" r="940"/>
      <circle cx="2048" cy="1120" r="1210"/>
      <circle cx="2048" cy="1120" r="1490"/>
      <circle cx="2048" cy="1120" r="1790"/>
      <circle cx="2048" cy="1120" r="2110"/>
    </g>
    <circle cx="2048" cy="1120" r="1490" fill="none" stroke="${GREEN}" stroke-opacity="0.24" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 38"/>
    <circle cx="2048" cy="1120" r="2110" fill="none" stroke="${GOLD}" stroke-opacity="0.22" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 64"/>

    ${cards}
    <rect width="4096" height="2304" fill="url(#vignette)"/>

    <!-- eyebrow pill -->
    <g>
      <rect x="1441" y="318" width="1214" height="92" rx="46" fill="${GOLD}" fill-opacity="0.07" stroke="${GOLD}" stroke-opacity="0.55" stroke-width="2.5"/>
      <text x="2048" y="379" text-anchor="middle" font-family="Avenir Next" font-weight="600" font-size="38" letter-spacing="6" fill="${GOLD}">INDIA-FIRST  ·  40 SOURCES  ·  NO AI REWRITING</text>
    </g>

    <!-- brand lockup -->
    <ellipse cx="1496" cy="682" rx="240" ry="205" fill="#35A77A" fill-opacity="0.38" filter="url(#markGlow)"/>
    <rect x="1356" y="512" width="280" height="280" rx="79" fill="#020708" fill-opacity="0.55" filter="url(#softShadow)"/>
    <g transform="translate(1336 492) scale(5)">
      <rect width="64" height="64" rx="18" fill="url(#tile)"/>
      <rect x="1.25" y="1.25" width="61.5" height="61.5" rx="16.75" stroke="#31534C" stroke-width="2.5"/>
      ${MARK_PATHS}
    </g>
    <text x="1722" y="744" font-family="Avenir Next" font-weight="700" font-size="236" letter-spacing="-3" fill="${CREAM}">IntelFlow</text>

    <!-- editorial tagline -->
    <text x="2048" y="1215" text-anchor="middle" font-family="Iowan Old Style" font-weight="700" font-size="235" letter-spacing="-4" fill="${CREAM}">Today’s briefing.</text>
    <text x="2048" y="1485" text-anchor="middle" font-family="Iowan Old Style" font-weight="700" font-style="italic" font-size="235" letter-spacing="-4" fill="${MINT}">Clearly sourced.</text>

    <!-- support line -->
    <text x="2048" y="1660" text-anchor="middle" font-family="Avenir Next" font-weight="500" font-size="58" letter-spacing="0.5" fill="#BCCBC6">Attributed, clustered and linked to the publisher.</text>

    <!-- footer rule + credit -->
    <rect x="1420" y="1760" width="1256" height="2" fill="url(#ruleGold)"/>
    <circle cx="1380" cy="1761" r="5" fill="${GOLD}" fill-opacity="0.7"/>
    <circle cx="2716" cy="1761" r="5" fill="${GOLD}" fill-opacity="0.7"/>
    <text x="1558" y="1870" font-family="Avenir Next" font-weight="600" font-size="44" letter-spacing="1" fill="${CREAM}">intelflow.in</text>
    <circle cx="1833" cy="1853" r="5" fill="${GOLD}"/>
    <text x="1878" y="1867" font-family="Avenir Next" font-weight="600" font-size="34" letter-spacing="6" fill="#9DB0AA">A SWARNIM CAPITAL PRODUCT</text>
  </svg>`;
}

function makeNoiseTile(size = 512, amplitude = 15) {
  // Deterministic PRNG so re-running the generator produces the same grain.
  let seed = 0x1f1e2026;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const buffer = Buffer.alloc(size * size * 3);
  for (let i = 0; i < buffer.length; i += 3) {
    const value = Math.max(0, Math.min(255, Math.round(128 + (random() - 0.5) * amplitude * 2)));
    buffer[i] = value;
    buffer[i + 1] = value;
    buffer[i + 2] = value;
  }
  return sharp(buffer, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
}

await mkdir("store/images", { recursive: true });

// 1. Developer icon: 512x512, 24-bit RGB PNG (no alpha channel).
const icon = await sharp(Buffer.from(iconSvg()))
  .flatten({ background: INK })
  .removeAlpha()
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer();
await writeFile("store/images/developer-icon-512.png", icon);

// 2. Developer page header: 4096x2304, opaque JPEG under 2 MB.
const noise = await makeNoiseTile();
const renderedHeader = await sharp(Buffer.from(headerSvg()))
  .flatten({ background: INK })
  .composite([{ input: noise, tile: true, blend: "overlay" }])
  .removeAlpha()
  .toBuffer();

let header;
for (const quality of [90, 88, 86, 84, 82]) {
  const candidate = await sharp(renderedHeader)
    .jpeg({ quality, chromaSubsampling: "4:4:4", mozjpeg: true, optimiseCoding: true })
    .toBuffer();
  header = candidate;
  if (candidate.length <= 2 * 1024 * 1024) break;
}
await writeFile("store/images/developer-header-4096x2304.jpg", header);

const [iconMeta, headerMeta] = await Promise.all([
  sharp(icon).metadata(),
  sharp(header).metadata(),
]);
console.log(`developer-icon-512.png: ${iconMeta.width}x${iconMeta.height}, ${iconMeta.channels} channels, hasAlpha=${iconMeta.hasAlpha}, ${(icon.length / 1024).toFixed(1)} KB`);
console.log(`developer-header-4096x2304.jpg: ${headerMeta.width}x${headerMeta.height}, ${headerMeta.channels} channels, hasAlpha=${headerMeta.hasAlpha}, ${(header.length / 1024).toFixed(1)} KB`);
