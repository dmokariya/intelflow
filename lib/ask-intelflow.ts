import type { Story } from "./consumer-types";

export type AskAnswer = {
  matched: boolean;
  answer: string;
  sources: Array<{ label: string; url: string }>;
};

const STOP_WORDS = new Set([
  "about", "after", "again", "against", "also", "and", "are", "because", "been", "before", "being", "between",
  "both", "but", "can", "could", "did", "does", "doing", "for", "from", "had", "has", "have", "here", "how",
  "into", "its", "just", "more", "most", "not", "now", "off", "once", "only", "other", "our", "out", "over",
  "same", "should", "some", "such", "than", "that", "the", "their", "them", "then", "there", "these", "they",
  "this", "those", "through", "too", "under", "very", "was", "were", "what", "when", "where", "which", "while",
  "who", "whom", "why", "will", "with", "would", "your", "story", "report", "news", "today", "article",
]);

function splitSentences(value: string): string[] {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const parts = clean.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || [clean];
  return parts.map((part) => part.trim()).filter((part) => part.length >= 28 && /[A-Za-z]/.test(part));
}

function questionTerms(question: string): string[] {
  return Array.from(new Set(String(question || "").toLowerCase().replace(/[^a-z0-9\s%$₹.-]/g, " ").split(/\s+/).filter((word) => word.length > 2 && !STOP_WORDS.has(word))));
}

function heuristicBoost(sentence: string, question: string, index: number): number {
  const q = question.toLowerCase();
  let boost = 0;
  if (/^(what happened|what's happening|what is going on|summary|summarise|summarize|tldr)/.test(q.trim())) {
    boost += index === 0 ? 4 : 0;
  }
  if (/\bwho\b/.test(q)) {
    const capitals = sentence.match(/\b[A-Z][a-zA-Z]{2,}\b/g) || [];
    if (capitals.length >= 2) boost += 3;
  }
  if (/\bwhen\b|\bdate\b|\bdeadline\b/.test(q)) {
    if (/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b20\d{2}\b|\b\d{1,2}[:/]\d{2}\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|yesterday|tomorrow)\b/i.test(sentence)) boost += 3;
  }
  if (/\bwhy\b|\breason\b|\bcause\b/.test(q)) {
    if (/\b(?:because|since|due to|amid|after|following|as a result|in response|citing|over)\b/i.test(sentence)) boost += 3;
  }
  if (/\bhow (?:many|much)\b|\bnumbers?\b|\bprice\b|\bvalue\b|\bpercent|\brupee|\bdollar/.test(q)) {
    if (/\d|%|₹|\$|crore|billion|million|lakh|bps|basis points/i.test(sentence)) boost += 3;
  }
  return boost;
}

export function answerFromStory(story: Story, question: string, articleExcerpt = ""): AskAnswer {
  const query = String(question || "").trim();
  const terms = questionTerms(query);
  const sourceTexts: Array<{ label: string; text: string; url: string }> = [
    { label: `${story.source} — publisher excerpt`, text: story.summary || "", url: story.sourceUrl },
  ];
  if (articleExcerpt.trim() && articleExcerpt.trim().toLowerCase() !== (story.summary || "").trim().toLowerCase()) {
    sourceTexts.push({ label: `${story.source} — article page excerpt`, text: articleExcerpt, url: story.sourceUrl });
  }
  if (!query) return { matched: false, answer: "Ask a question about this story.", sources: [] };

  const candidates: Array<{ sentence: string; score: number; label: string; url: string }> = [];
  let globalIndex = 0;
  for (const source of sourceTexts) {
    const sentences = splitSentences(source.text);
    sentences.forEach((sentence, index) => {
      const lower = sentence.toLowerCase();
      const overlap = terms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0);
      const boost = heuristicBoost(sentence, query, index);
      const isGeneric = /^(what happened|what's happening|what is going on|summary|summarise|summarize|tldr)/.test(query.toLowerCase());
      const score = overlap * 3 + boost + (isGeneric && globalIndex === 0 ? 2 : 0);
      candidates.push({ sentence, score, label: source.label, url: source.url });
      globalIndex += 1;
    });
  }

  if (!candidates.length) {
    return {
      matched: false,
      answer: "The extracted publisher text isn't available for this story. Open the original article to check.",
      sources: [],
    };
  }

  candidates.sort((left, right) => right.score - left.score);
  const best = candidates[0];
  const genericQuestion = /^(what happened|what's happening|what is going on|summary|summarise|summarize|tldr)/.test(query.toLowerCase());
  if (!genericQuestion && best.score < 3) {
    return {
      matched: false,
      answer: "The publisher excerpt available here doesn't answer that directly. Open the original article to verify.",
      sources: [{ label: story.source, url: story.sourceUrl }],
    };
  }

  const picked = [best];
  const second = candidates.find((candidate) => candidate !== best && candidate.score >= Math.max(3, best.score - 1) && candidate.sentence !== best.sentence);
  if (second) picked.push(second);
  picked.sort((left, right) => candidates.indexOf(left) - candidates.indexOf(right));

  const sources: Array<{ label: string; url: string }> = [];
  picked.forEach((item) => {
    if (!sources.some((source) => source.url === item.url && source.label === item.label)) sources.push({ label: item.label, url: item.url });
  });
  return { matched: true, answer: picked.map((item) => item.sentence).join(" "), sources };
}

export function suggestedQuestions(story: Story): string[] {
  const category = story.category || "";
  const base: string[] = [];
  if (category === "india-markets" || category === "us-markets" || category === "personal-finance" || category === "business") {
    base.push("What are the key numbers?", "Why did this move?", "Who is affected?");
  } else if (category === "regulation") {
    base.push("What changed in the rule?", "Who does this apply to?", "When does it take effect?");
  } else if (category === "technology" || category === "science") {
    base.push("What changed?", "Who is behind this?", "Why does it matter?");
  } else if (category === "health") {
    base.push("What does the report say?", "Who is affected?", "What are the key numbers?");
  } else if (category === "sports" || category === "culture") {
    base.push("What happened?", "Who is involved?", "What happens next?");
  } else {
    base.push("What happened?", "Who is involved?", "Why does it matter?");
  }
  base.push("What does the source say?");
  return Array.from(new Set(base)).slice(0, 4);
}
