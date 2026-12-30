#!/usr/bin/env node
// Exports the bespoke category glyphs and spot illustrations as standalone SVGs
// for reuse in listings, decks and native shells.
import { mkdir, writeFile } from "node:fs/promises";
import { CATEGORY_ART, SPOT_ART } from "../lib/art-data.ts";

const serialize = (element) => {
  const attrs = Object.entries(element.attrs).map(([key, value]) => `${key}="${String(value).replace(/"/g, "&quot;")}"`).join(" ");
  return `<${element.tag} ${attrs} />`;
};

const toSvg = (art, color) => {
  const viewBox = art.viewBox || "0 0 24 24";
  const elements = art.elements.map(serialize).join("\n  ");
  return `<svg width="24" height="24" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-label="${art.title}">\n  ${elements}\n</svg>\n`;
};

await mkdir("public/art/categories", { recursive: true });
await mkdir("public/art/spots", { recursive: true });

for (const [slug, art] of Object.entries(CATEGORY_ART)) {
  await writeFile(`public/art/categories/${slug}.svg`, toSvg(art, "#1e6b56"));
}
for (const [slug, art] of Object.entries(SPOT_ART)) {
  await writeFile(`public/art/spots/${slug}.svg`, toSvg(art, "#1e6b56"));
}
console.log(`Exported ${Object.keys(CATEGORY_ART).length} category glyphs and ${Object.keys(SPOT_ART).length} spot illustrations to public/art/`);
