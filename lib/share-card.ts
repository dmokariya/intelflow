import { storyCategoryLabel, type PersonalProfile, type Story } from "./consumer-types";

export function imageFrom(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => { const image = new Image(); image.crossOrigin = "anonymous"; image.onload = () => resolve(image); image.onerror = reject; image.src = url; });
}

export async function createShareImage(story: Story, profile: PersonalProfile) {
  const canvas = document.createElement("canvas"); canvas.width = 1080; canvas.height = 1350;
  const context = canvas.getContext("2d"); if (!context) throw new Error("Canvas unavailable");
  const width = 1080; const height = 1350;
  const margin = 72; const contentWidth = width - margin * 2;
  const ink = "#071012"; const cream = "#f7efdf"; const gold = "#d8b65c"; const muted = "#9ba6a0";
  const serif = 'Georgia, "Iowan Old Style", "Times New Roman", serif';
  const sans = "Arial, Helvetica, sans-serif";

  const wrapLines = (text: string, maxWidth: number, maxLines: number) => {
    const clean = (text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [] as string[];
    const all: string[] = [];
    let line = "";
    const pushWord = (word: string) => {
      if (!line) {
        let chunk = "";
        for (const char of word) {
          if (chunk && context.measureText(chunk + char).width > maxWidth) { all.push(chunk); chunk = char; }
          else chunk += char;
        }
        line = chunk;
        return;
      }
      const candidate = `${line} ${word}`;
      if (context.measureText(candidate).width <= maxWidth) line = candidate;
      else { all.push(line); line = ""; pushWord(word); }
    };
    clean.split(" ").forEach(pushWord);
    if (line) all.push(line);
    if (all.length <= maxLines) return all;
    const visible = all.slice(0, maxLines);
    let last = visible[visible.length - 1];
    while (last.length && context.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    visible[visible.length - 1] = `${last.trimEnd()}…`;
    return visible;
  };
  const truncateLine = (text: string, maxWidth: number) => {
    const clean = (text || "").replace(/\s+/g, " ").trim();
    if (context.measureText(clean).width <= maxWidth) return clean;
    let cut = clean;
    while (cut.length && context.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  };

  // Background: deep ink with a quiet gold glow and a faded identity band over the bottom 20%.
  const backdrop = context.createLinearGradient(0, 0, 0, height);
  backdrop.addColorStop(0, "#071012"); backdrop.addColorStop(1, "#0a1517");
  context.fillStyle = backdrop; context.fillRect(0, 0, width, height);
  const glow = context.createRadialGradient(930, 70, 0, 930, 70, 720);
  glow.addColorStop(0, "rgba(216, 182, 92, 0.13)"); glow.addColorStop(1, "rgba(216, 182, 92, 0)");
  context.fillStyle = glow; context.fillRect(0, 0, width, height);
  const bandTop = 1080;
  const fadeIn = context.createLinearGradient(0, 1000, 0, bandTop);
  fadeIn.addColorStop(0, "rgba(7, 16, 18, 0)"); fadeIn.addColorStop(1, "rgba(17, 31, 33, 0.88)");
  context.fillStyle = fadeIn; context.fillRect(0, 1000, width, bandTop - 1000);
  const bandFill = context.createLinearGradient(0, bandTop, 0, height);
  bandFill.addColorStop(0, "rgba(247, 239, 223, 0.075)"); bandFill.addColorStop(1, "rgba(247, 239, 223, 0.015)");
  context.fillStyle = "rgba(13, 26, 28, 0.72)"; context.fillRect(0, bandTop, width, height - bandTop);
  context.fillStyle = bandFill; context.fillRect(0, bandTop, width, height - bandTop);
  context.strokeStyle = "rgba(216, 182, 92, 0.38)"; context.lineWidth = 2;
  context.beginPath(); context.moveTo(margin, bandTop); context.lineTo(width - margin, bandTop); context.stroke();

  // Brand header.
  context.fillStyle = gold; context.beginPath(); context.roundRect(margin, 72, 52, 52, 14); context.fill();
  context.fillStyle = ink; context.beginPath(); context.roundRect(margin + 13, 86, 8, 24, 3); context.fill();
  context.beginPath(); context.moveTo(margin + 28, 86); context.lineTo(margin + 41, 86); context.lineTo(margin + 28, 110); context.closePath(); context.fill();
  context.fillStyle = cream; context.font = `800 34px ${sans}`; context.textAlign = "left"; context.textBaseline = "alphabetic";
  context.fillText("IntelFlow", margin + 70, 109);
  const isLightStory = story.sourceRole === "light" || story.role === "light" || ["culture", "sports"].includes(story.category || "");
  context.fillStyle = "rgba(247, 239, 223, 0.48)"; context.font = `700 15px ${sans}`; context.textAlign = "right";
  context.fillText(isLightStory ? "DAILY BRIEFING" : "THE DAILY SIGNAL", width - margin, 105); context.textAlign = "left";

  // Topic tag.
  const topic = storyCategoryLabel(story).toUpperCase();
  context.font = `800 19px ${sans}`;
  const topicText = truncateLine(topic, 560);
  const topicWidth = Math.min(660, context.measureText(topicText).width + 44);
  context.fillStyle = "rgba(216, 182, 92, 0.12)"; context.beginPath(); context.roundRect(margin, 170, topicWidth, 42, 21); context.fill();
  context.strokeStyle = "rgba(216, 182, 92, 0.52)"; context.lineWidth = 1.5; context.stroke();
  context.fillStyle = gold; context.fillText(topicText, margin + 22, 198);

  // Material finding: headline + publisher excerpt.
  const title = (story.title || "").trim() || "Untitled story";
  const titleSize = title.length > 150 ? 51 : title.length > 100 ? 57 : title.length > 62 ? 65 : 74;
  const titleLineHeight = Math.round(titleSize * 1.16);
  context.fillStyle = cream; context.font = `700 ${titleSize}px ${serif}`;
  const titleLines = wrapLines(title, contentWidth, 6);
  const titleStart = 306;
  titleLines.forEach((line, index) => context.fillText(line, margin, titleStart + index * titleLineHeight));
  let cursor = titleStart + Math.max(1, titleLines.length) * titleLineHeight;
  const summary = (story.summary || "").trim();
  if (summary) {
    const summarySize = 32; const summaryLineHeight = 44;
    context.fillStyle = "rgba(247, 239, 223, 0.8)"; context.font = `400 ${summarySize}px ${serif}`;
    const summaryTop = cursor + 14;
    const maxSummaryLines = Math.max(1, Math.min(4, Math.floor((956 - 18 - summaryTop) / summaryLineHeight)));
    const summaryLines = wrapLines(summary, contentWidth, maxSummaryLines);
    summaryLines.forEach((line, index) => context.fillText(line, margin, summaryTop + index * summaryLineHeight));
    cursor = summaryTop + summaryLines.length * summaryLineHeight;
  }

  // Source row, anchored above the band.
  let sourceHost = "intelflow.in";
  try { sourceHost = new URL(story.sourceUrl).hostname.replace(/^www\./, "") || "intelflow.in"; } catch { sourceHost = "intelflow.in"; }
  const ruleY = 956;
  context.strokeStyle = "rgba(247, 239, 223, 0.16)"; context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(margin, ruleY); context.lineTo(width - margin, ruleY); context.stroke();
  context.fillStyle = gold; context.font = `800 16px ${sans}`; context.fillText("PUBLISHER", margin, 992);
  context.fillStyle = cream; context.font = `800 27px ${sans}`;
  context.fillText(truncateLine((story.source || sourceHost).toUpperCase(), 560), margin, 1026);
  const meta = [story.age, sourceHost].filter(Boolean).join("  ·  ");
  context.fillStyle = muted; context.font = `600 19px ${sans}`;
  context.fillText(truncateLine(meta, 600), margin, 1054);
  context.textAlign = "right";
  context.fillStyle = gold; context.font = `800 16px ${sans}`; context.fillText("PUBLISHER EXCERPT", width - margin, 992);
  context.fillStyle = muted; context.font = `600 19px ${sans}`; context.fillText(truncateLine(`Full story at ${sourceHost}`, 350), width - margin, 1026);
  context.fillStyle = "rgba(247, 239, 223, 0.42)"; context.font = `600 16px ${sans}`; context.fillText("intelflow.in", width - margin, 1054);
  context.textAlign = "left";

  // Faded identity band: avatar, shared-by name and role.
  const avatarSize = 144; const avatarX = margin; const avatarY = bandTop + (height - bandTop - avatarSize) / 2;
  const name = (profile.name || "").trim() || "IntelFlow reader";
  const role = (profile.title || "").trim();
  const textX = avatarX + avatarSize + 34; const textMaxWidth = width - margin - textX;
  context.font = `800 40px ${sans}`;
  const nameLines = wrapLines(name, textMaxWidth, 2);
  context.font = `600 26px ${sans}`;
  const roleLine = role ? truncateLine(role, textMaxWidth) : "";
  const nameLineHeight = 44;
  const blockHeight = 18 + 12 + nameLines.length * nameLineHeight + (roleLine ? 8 + 24 : 0);
  const blockTop = bandTop + (height - bandTop - blockHeight) / 2;

  let avatarDrawn = false;
  if (profile.photo) {
    try {
      const photo = await imageFrom(profile.photo);
      context.save(); context.beginPath(); context.roundRect(avatarX, avatarY, avatarSize, avatarSize, 28); context.clip();
      const scale = Math.max(avatarSize / photo.width, avatarSize / photo.height);
      context.drawImage(photo, avatarX + (avatarSize - photo.width * scale) / 2, avatarY + (avatarSize - photo.height * scale) / 2, photo.width * scale, photo.height * scale);
      context.restore(); avatarDrawn = true;
    } catch { avatarDrawn = false; }
  }
  if (!avatarDrawn) {
    context.fillStyle = "rgba(216, 182, 92, 0.9)"; context.beginPath(); context.roundRect(avatarX, avatarY, avatarSize, avatarSize, 28); context.fill();
    context.strokeStyle = "rgba(247, 239, 223, 0.22)"; context.lineWidth = 2; context.stroke();
    context.fillStyle = ink; context.font = `800 64px ${sans}`; context.textAlign = "center";
    context.fillText(name.slice(0, 1).toUpperCase(), avatarX + avatarSize / 2, avatarY + avatarSize / 2 + 23);
    context.textAlign = "left";
  }
  context.fillStyle = gold; context.font = `800 15px ${sans}`;
  context.fillText("SHARED BY", textX, blockTop + 15);
  context.fillStyle = cream; context.font = `800 40px ${sans}`;
  const nameTop = blockTop + 30;
  nameLines.forEach((line, index) => context.fillText(line, textX, nameTop + 36 + index * nameLineHeight));
  if (roleLine) {
    context.fillStyle = "rgba(247, 239, 223, 0.66)"; context.font = `600 26px ${sans}`;
    context.fillText(roleLine, textX, nameTop + nameLines.length * nameLineHeight + 8 + 22);
  }

  // Watermark footer.
  const footerRuleY = 1304;
  context.strokeStyle = "rgba(247, 239, 223, 0.1)"; context.lineWidth = 1;
  context.beginPath(); context.moveTo(margin, footerRuleY); context.lineTo(width - margin, footerRuleY); context.stroke();
  context.fillStyle = "rgba(216, 182, 92, 0.78)"; context.font = `800 14px ${sans}`;
  context.fillText("SHARED VIA INTELFLOW", margin, 1330);
  context.textAlign = "right"; context.fillStyle = "rgba(247, 239, 223, 0.42)"; context.font = `600 14px ${sans}`;
  context.fillText("intelflow.in", width - margin, 1330); context.textAlign = "left";

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Image creation failed")), "image/png"));
}
