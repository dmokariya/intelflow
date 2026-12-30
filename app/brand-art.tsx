import type { CSSProperties } from "react";
import { CATEGORY_ART, SPOT_ART, type ArtElement } from "../lib/art-data";

function renderElement(element: ArtElement, index: number) {
  const { tag, attrs } = element;
  const props = { ...attrs, key: index } as Record<string, string | number | undefined>;
  switch (tag) {
    case "path": return <path {...props} />;
    case "circle": return <circle {...props} />;
    case "rect": return <rect {...props} />;
    case "ellipse": return <ellipse {...props} />;
    case "line": return <line {...props} />;
    case "polyline": return <polyline {...props} />;
    default: return null;
  }
}

export function CategoryGlyph({ category, size = 14, className = "" }: { category?: string; size?: number; className?: string }) {
  const key = category && CATEGORY_ART[category] ? category : "world";
  const art = CATEGORY_ART[key];
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{art.elements.map(renderElement)}</svg>;
}

export function SpotArt({ name, className = "", style }: { name: keyof typeof SPOT_ART | string; className?: string; style?: CSSProperties }) {
  const art = SPOT_ART[name] || SPOT_ART.briefing;
  return <svg className={className} style={style} viewBox={art.viewBox || "0 0 120 88"} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={art.title}>{art.elements.map(renderElement)}</svg>;
}

export function BrandMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return <img className={className} src="/brand/intelflow-mark.svg" alt="" width={size} height={size} />;
}
