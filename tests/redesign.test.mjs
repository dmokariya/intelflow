import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("redesign stylesheet is imported and covers responsive breakpoints", async () => {
  const layout = await read("app/layout.tsx");
  assert.match(layout, /import "\.\/redesign\.css"/);
  const css = await read("app/redesign.css");
  for (const width of ["1100px", "900px", "760px", "700px", "380px"]) assert.match(css, new RegExp(`max-width: ${width}`));
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /\.consumer-story\.featured/);
  assert.match(css, /\.skeleton-card/);
});

test("share cards support user-selected themes while keeping the 80/20 layout", async () => {
  const types = await read("lib/consumer-types.ts");
  for (const theme of ["midnight", "paper", "saffron", "emerald"]) assert.match(types, new RegExp(theme));
  const card = await read("lib/share-card.ts");
  assert.match(card, /SHARE_THEMES/);
  assert.match(card, /PALETTES/);
  assert.match(card, /const bandTop = 1080/);
  assert.match(card, /SHARED VIA INTELFLOW/);
  const components = await read("app/consumer-components.tsx");
  assert.match(components, /profile-themes/);
  assert.match(components, /shareTheme/);
  assert.match(components, /readingTime/);
  assert.match(components, /categoryColor/);
});

test("consumer app uses crisp icons and keeps accessibility hooks", async () => {
  const components = await read("app/consumer-components.tsx");
  assert.match(components, /from "lucide-react"/);
  assert.match(components, /useModalBack/);
  assert.match(components, /useDialogFocus/);
  assert.match(components, /aria-live="polite"/);
});
