export type ArtElement = {
  tag: "path" | "circle" | "rect" | "ellipse" | "line" | "polyline";
  attrs: Record<string, string | number>;
};

export type ArtDefinition = {
  title: string;
  viewBox?: string;
  elements: ArtElement[];
};

// Bespoke 24px editorial line glyphs. Three visual families:
// documents (policy/business), numbers (markets/money/economy), signal (tech/world/science/culture/sport/health).
export const CATEGORY_ART: Record<string, ArtDefinition> = {
  regulation: {
    title: "Policy",
    elements: [
      { tag: "path", attrs: { d: "M7 3h7l4 4v14H7z" } },
      { tag: "path", attrs: { d: "M14 3v4h4" } },
      { tag: "path", attrs: { d: "M9.5 11.5h5M9.5 15h5M9.5 18h3" } },
      { tag: "circle", attrs: { cx: 17.5, cy: 17.5, r: 2 } },
    ],
  },
  "india-markets": {
    title: "Markets",
    elements: [
      { tag: "path", attrs: { d: "M4 19h16" } },
      { tag: "path", attrs: { d: "M5 15l4-4 3 3 5-6" } },
      { tag: "path", attrs: { d: "M14 8h3v3" } },
    ],
  },
  "us-markets": {
    title: "Global markets",
    elements: [
      { tag: "path", attrs: { d: "M4 19h16" } },
      { tag: "path", attrs: { d: "M5 15l4-4 3 3 5-6" } },
      { tag: "path", attrs: { d: "M14 8h3v3" } },
      { tag: "circle", attrs: { cx: 19, cy: 5, r: 1.6 } },
    ],
  },
  "personal-finance": {
    title: "Money",
    elements: [
      { tag: "ellipse", attrs: { cx: 12, cy: 7, rx: 6, ry: 2.5 } },
      { tag: "path", attrs: { d: "M6 7v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7" } },
      { tag: "path", attrs: { d: "M6 12v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5" } },
    ],
  },
  economy: {
    title: "Economy",
    elements: [
      { tag: "path", attrs: { d: "M4 20h16" } },
      { tag: "path", attrs: { d: "M7 20v-5M12 20V9M17 20V5" } },
      { tag: "path", attrs: { d: "M7 12h0M12 6h0M17 8h0" } },
    ],
  },
  business: {
    title: "Business",
    elements: [
      { tag: "rect", attrs: { x: 3.5, y: 7.5, width: 17, height: 12, rx: 2.5 } },
      { tag: "path", attrs: { d: "M9 7.5V5.5h6v2" } },
      { tag: "path", attrs: { d: "M3.5 12.5h17M12 12.5v2" } },
    ],
  },
  technology: {
    title: "Tech",
    elements: [
      { tag: "rect", attrs: { x: 7, y: 7, width: 10, height: 10, rx: 2 } },
      { tag: "rect", attrs: { x: 10, y: 10, width: 4, height: 4, rx: 1 } },
      { tag: "path", attrs: { d: "M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" } },
    ],
  },
  world: {
    title: "World",
    elements: [
      { tag: "circle", attrs: { cx: 12, cy: 12, r: 8.5 } },
      { tag: "path", attrs: { d: "M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" } },
    ],
  },
  culture: {
    title: "Culture",
    elements: [
      { tag: "rect", attrs: { x: 4, y: 9, width: 16, height: 10.5, rx: 2 } },
      { tag: "path", attrs: { d: "M4 9l14.5-3.5 1.2 3.5H4z" } },
      { tag: "path", attrs: { d: "M9.5 9l1.8-3.1M14 9l1.8-3.1" } },
    ],
  },
  health: {
    title: "Health",
    elements: [
      { tag: "path", attrs: { d: "M12 20s-7-4.4-7-9.4A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7 3.6C19 15.6 12 20 12 20z" } },
      { tag: "path", attrs: { d: "M7 12.5h3l1.5-3 2 6 1.5-3h2" } },
    ],
  },
  sports: {
    title: "Sport",
    elements: [
      { tag: "path", attrs: { d: "M8 4h8v5a4 4 0 0 1-8 0V4z" } },
      { tag: "path", attrs: { d: "M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" } },
      { tag: "path", attrs: { d: "M12 13v3M10 17h4v3h-4zM8.5 20h7" } },
    ],
  },
  science: {
    title: "Science",
    elements: [
      { tag: "circle", attrs: { cx: 12, cy: 12, r: 1.6 } },
      { tag: "ellipse", attrs: { cx: 12, cy: 12, rx: 8.5, ry: 3.6 } },
      { tag: "ellipse", attrs: { cx: 12, cy: 12, rx: 8.5, ry: 3.6, transform: "rotate(60 12 12)" } },
      { tag: "ellipse", attrs: { cx: 12, cy: 12, rx: 8.5, ry: 3.6, transform: "rotate(120 12 12)" } },
    ],
  },
};

export const SPOT_ART: Record<string, ArtDefinition> = {
  briefing: {
    title: "Daily briefing",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "rect", attrs: { x: 18, y: 14, width: 68, height: 58, rx: 10 } },
      { tag: "path", attrs: { d: "M18 25h68" } },
      { tag: "path", attrs: { d: "M30 38h28M30 47h20M30 56h32" } },
      { tag: "rect", attrs: { x: 64, y: 34, width: 30, height: 37, rx: 8 } },
      { tag: "path", attrs: { d: "M73 44v7M81 44v12M79 56l4 4" } },
      { tag: "circle", attrs: { cx: 90, cy: 24, r: 6 } },
      { tag: "path", attrs: { d: "M90 15v-4M90 37v-4M99 24h4M77 24h4" } },
    ],
  },
  library: {
    title: "Saved library",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "path", attrs: { d: "M26 16h50a8 8 0 0 1 8 8v50H34a8 8 0 0 1-8-8V16z" } },
      { tag: "path", attrs: { d: "M42 16v52l12-8 12 8V16" } },
      { tag: "path", attrs: { d: "M84 30h12a4 4 0 0 1 4 4v40a6 6 0 0 0-6-6H84" } },
      { tag: "path", attrs: { d: "M20 76h70" } },
      { tag: "circle", attrs: { cx: 76, cy: 13, r: 4 } },
    ],
  },
  offline: {
    title: "Offline briefing",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "rect", attrs: { x: 30, y: 18, width: 60, height: 50, rx: 10 } },
      { tag: "path", attrs: { d: "M30 30h60M44 44h22M44 54h16" } },
      { tag: "path", attrs: { d: "M78 44l14 14M92 44L78 58" } },
      { tag: "path", attrs: { d: "M22 76h76" } },
      { tag: "circle", attrs: { cx: 96, cy: 22, r: 4 } },
    ],
  },
  ask: {
    title: "Ask IntelFlow",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "path", attrs: { d: "M24 16h64a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H56L38 74V60H24a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8z" } },
      { tag: "path", attrs: { d: "M36 32h36M36 43h26" } },
      { tag: "path", attrs: { d: "M84 36l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z" } },
    ],
  },
  listen: {
    title: "Listen",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "path", attrs: { d: "M28 52v-8a32 32 0 0 1 64 0v8" } },
      { tag: "rect", attrs: { x: 20, y: 48, width: 18, height: 26, rx: 8 } },
      { tag: "rect", attrs: { x: 82, y: 48, width: 18, height: 26, rx: 8 } },
      { tag: "path", attrs: { d: "M52 68v3c0 5 3 8 8 8h6" } },
      { tag: "path", attrs: { d: "M48 32v14M56 28v22M64 32v14" } },
    ],
  },
  sources: {
    title: "Verified sources",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "circle", attrs: { cx: 60, cy: 58, r: 7 } },
      { tag: "path", attrs: { d: "M60 51V30" } },
      { tag: "path", attrs: { d: "M42 44a28 28 0 0 1 36 0" } },
      { tag: "path", attrs: { d: "M32 34a42 42 0 0 1 56 0" } },
      { tag: "path", attrs: { d: "M22 24a56 56 0 0 1 76 0" } },
      { tag: "path", attrs: { d: "M38 74h44" } },
    ],
  },
  markets: {
    title: "Markets",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "rect", attrs: { x: 18, y: 14, width: 84, height: 60, rx: 10 } },
      { tag: "path", attrs: { d: "M30 60l14-16 10 10 18-22" } },
      { tag: "path", attrs: { d: "M64 32h10v10" } },
      { tag: "path", attrs: { d: "M30 66h60M30 24h24" } },
    ],
  },
  policy: {
    title: "Policy",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "path", attrs: { d: "M24 34L60 16l36 18" } },
      { tag: "path", attrs: { d: "M30 34h60M30 72h60M24 78h72" } },
      { tag: "path", attrs: { d: "M38 38v30M50 38v30M62 38v30M74 38v30M86 38v30" } },
      { tag: "circle", attrs: { cx: 60, cy: 24, r: 3 } },
    ],
  },
  tech: {
    title: "Technology",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "rect", attrs: { x: 44, y: 28, width: 32, height: 32, rx: 8 } },
      { tag: "rect", attrs: { x: 53, y: 37, width: 14, height: 14, rx: 4 } },
      { tag: "path", attrs: { d: "M52 16v12M68 16v12M52 60v12M68 60v12M32 36h12M32 52h12M76 36h12M76 52h12" } },
      { tag: "ellipse", attrs: { cx: 60, cy: 44, rx: 46, ry: 16, transform: "rotate(-22 60 44)" } },
    ],
  },
  culture: {
    title: "Culture",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "rect", attrs: { x: 22, y: 28, width: 76, height: 44, rx: 9 } },
      { tag: "path", attrs: { d: "M22 28l66-14 5 14H22z" } },
      { tag: "path", attrs: { d: "M44 28l9-16M62 28l9-16" } },
      { tag: "path", attrs: { d: "M54 42l18 8-18 8V42z" } },
    ],
  },
  share: {
    title: "Share card",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "rect", attrs: { x: 28, y: 14, width: 52, height: 60, rx: 10 } },
      { tag: "rect", attrs: { x: 36, y: 22, width: 36, height: 22, rx: 5 } },
      { tag: "circle", attrs: { cx: 44, cy: 58, r: 6 } },
      { tag: "path", attrs: { d: "M56 54h16M56 62h12" } },
      { tag: "path", attrs: { d: "M90 36l12-10M94 45a10 10 0 1 1-4-9" } },
    ],
  },
  search: {
    title: "Search the archive",
    viewBox: "0 0 120 88",
    elements: [
      { tag: "circle", attrs: { cx: 52, cy: 42, r: 22 } },
      { tag: "path", attrs: { d: "M68 58l16 16" } },
      { tag: "path", attrs: { d: "M42 38h20M42 46h13" } },
      { tag: "path", attrs: { d: "M88 24h12M88 34h8" } },
    ],
  },
};
