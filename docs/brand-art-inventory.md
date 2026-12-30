# Brand & artwork inventory

Everything needed to keep web, share cards, Android icons and Play listing assets visually consistent.

## 1. Palette and type

| Token | Light | Dark | Use |
|---|---|---|---|
| Ink | `#071012` | `#070d0d` bg | Logo tile, dark surfaces, audio bar |
| Paper | `#f4efe5` | `#0f1919` | Page background / card surface |
| Surface | `#fffdf8` | `#132121` | Cards, modals, sheets |
| Emerald | `#1e6b56` | `#7fd6b4` | Primary actions, links, active states |
| Lime | `#c8f229` | `#c8f229` | Brand accent, live/audio highlights |
| Cream | `#f7efdf` | `#f5efe2` | Editorial headlines, text on ink |
| Gold | `#a97824` | `#e0bf68` | Policy/newsprint accent, share-card accent |

Type: UI = Inter / Avenir Next / system sans; display/editorial = Iowan Old Style / Palatino / Georgia.

Category accent colors live in `lib/consumer-types.ts` (`CATEGORY_COLORS`): policy `#7c5cdb`, markets `#178a68`, money `#c08022`, economy `#3d7fa8`, business `#b85c32`, tech `#2f6bff`, world `#16829b`, culture `#bd3f7a`, health `#2f8f57`, sport `#d17c22`, science `#8255d6`.

## 2. Logo system

| File | Format | Use |
|---|---|---|
| `public/brand/intelflow-mark.svg` | 64×64 rounded tile | Primary app mark (topbar, loading, onboarding) |
| `public/brand/intelflow-mark-mono.svg` | 64×64 currentColor | One-colour print/watermark/masks |
| `public/brand/intelflow-mark-maskable.svg` | 512×512 full-bleed | Adaptive/maskable Android foreground safe zone |
| `public/favicon.svg` | same as primary | Browser favicon |
| `public/icons/icon-{48,72,96,144,180,192,512}.png` | PNG | PWA + Apple touch icons |
| `public/icons/maskable-{192,512}.png` | PNG full-bleed | Android adaptive / maskable |
| `store/images/icon-512.png` | 512×512 PNG | Play Store icon |
| `store/images/feature-graphic.png` | 1024×500 PNG | Play Store feature graphic |
| `store/images/developer-icon-512.png` | 512×512 RGB PNG | Play developer page icon (opaque, circular-crop safe) |
| `store/images/developer-header-4096x2304.jpg` | 4096×2304 JPEG | Play developer page header (opaque, center-safe lockup) |

Rules: minimum mark size 24px; keep clear space ≥ 25% of mark width; use mono on photos or one-colour contexts; never stretch or recolour outside the palette. The mark is an “IF” signal monogram — emerald vertical bar + cream/lime/emerald strokes on an ink tile with a subtle inner border.

## 3. Category glyphs (12 bespoke 24px line icons)

Source of truth: `lib/art-data.ts` → `CATEGORY_ART`; rendered in app by `app/brand-art.tsx` (`<CategoryGlyph category="…" />`); exported to `public/art/categories/<slug>.svg`.

| Category key | Label | Glyph idea |
|---|---|---|
| `regulation` | Policy | Document + seal |
| `india-markets` | Markets | Rising trend |
| `us-markets` | Global markets | Trend + global dot |
| `personal-finance` | Money | Coin stack |
| `economy` | Economy | Bar chart |
| `business` | Business | Briefcase |
| `technology` | Tech | Chip |
| `world` | World / India | Globe |
| `culture` | Culture | Clapperboard |
| `health` | Health | Heart pulse |
| `sports` | Sport | Trophy |
| `science` | Science | Atom orbits |

Style rules: 24×24 viewBox, 1.7px stroke, round caps/joins, no fills, inherits `currentColor`; use at 12–14px in chips/cards and 20–24px in larger tiles.

## 4. Spot illustrations (12)

Source: `lib/art-data.ts` → `SPOT_ART`; component `<SpotArt name="briefing|library|offline|ask|listen|sources|markets|policy|tech|culture|share|search" />`; exports in `public/art/spots/<slug>.svg` (120×88).

Used: onboarding step 1 (`briefing`), step 2 (`sources`), empty library (`library`), offline/error (`offline`), topic hubs (`markets` / `policy` / `tech` / `culture`), section headings (`search`, `briefing`, `share`). `ask` and `listen` are available for future surfaces. Colour: currentColor (emerald in app).

Audio bar includes a CSS equalizer (`audio-wave`) that animates while device read-aloud is playing and respects reduced-motion.

Export command:

```bash
node scripts/export-art.mjs
```

## 5. Share-card art

`lib/share-card.ts` → 1080×1350 PNG. Four user-selectable themes (`SHARE_THEMES`): **Midnight** (ink/cream/gold), **Paper** (newsprint/emerald), **Saffron** (maroon/amber), **Emerald** (forest/lime).

Layout contract: top **80%** (0–1080px) carries brand mark, topic pill, headline, publisher excerpt, source row; bottom **20%** (1080–1350px) is a faded identity band with avatar, “SHARED BY”, name, role, watermark. Quiet signal rings top-right and five vertical accent bars near the brand are theme-aware and never overlap text. Preview + theme switch happens in the share sheet before sharing.

## 6. Play Store assets

- `store/images/icon-512.png`
- `store/images/feature-graphic.png` (1024×500)
- `store/images/developer-icon-512.png` (512×512, opaque 24-bit RGB PNG, ≤ 1 MB)
- `store/images/developer-header-4096x2304.jpg` (4096×2304, opaque JPEG, ≤ 2 MB; brand lockup kept in the centre for variable Play crops)
- `store/screenshots/01-feed.png`, `02-quick-read-ask.png`, `03-headlines.png`, `04-share-card.png`, `05-personalize.png`, `06-feed-dark.png` (1082×2402, 412×915 @ 2.625×)
- `store/promo/01-briefing.png`, `02-ask.png`, `03-top20.png`, `04-share.png`, `05-personalize.png`, `06-dark.png` (1080×1920 device-frame marketing graphics)

Regenerate the two developer page images with:

```bash
node scripts/make-developer-page-assets.mjs
```

Re-run `npm run play:check` after changing any asset.

## 7. Where art is used in code

- `app/brand-art.tsx` — `CategoryGlyph`, `SpotArt`, `BrandMark`
- `app/consumer-components.tsx` — card chips, Quick read, headline list, empty states
- `app/page.tsx` — onboarding spot, topbar brand
- `app/redesign.css` — sizing, colour inheritance, reduced-motion
- `public/brand/`, `public/icons/`, `public/art/`, `store/`
