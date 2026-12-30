import assert from "node:assert/strict";
import test from "node:test";
import { answerFromStory, suggestedQuestions } from "../lib/ask-intelflow.ts";

const story = {
  id: 42,
  title: "Rupee falls 12 paise on oil spike",
  summary: "The rupee fell 12 paise to 93.10 against the dollar on Wednesday. Softer crude oil lifted sentiment in early trade.",
  source: "Test Markets",
  sourceUrl: "https://example.com/story",
  age: "1 hr ago",
  tags: ["Markets"],
  image: "",
  coverage: 1,
  category: "india-markets",
};

test("ask returns a quoted sentence with numbers for a numbers question", () => {
  const result = answerFromStory(story, "What are the key numbers?");
  assert.equal(result.matched, true);
  assert.match(result.answer, /12 paise|93\.10/);
  assert.equal(result.answer.includes("Test Markets"), false);
  assert.equal(result.sources[0].url, "https://example.com/story");
});

test("ask uses the article excerpt when provided and labels its source", () => {
  const result = answerFromStory(story, "What does the article say about the dollar?", "The dollar index was steady at 101.2 while exporters sold dollars.");
  assert.equal(result.matched, true);
  assert.match(result.answer, /dollar/i);
  assert.ok(result.sources.some((source) => /article page excerpt/.test(source.label)));
});

test("ask admits when the extracted text cannot answer instead of inventing", () => {
  const result = answerFromStory(story, "What did the finance minister say about crypto taxes?");
  assert.equal(result.matched, false);
  assert.match(result.answer, /doesn't answer|isn't available/i);
});

test("suggested questions are grounded and tailored to category", () => {
  const questions = suggestedQuestions(story);
  assert.ok(questions.length >= 3 && questions.length <= 4);
  assert.ok(questions.some((question) => /number|move|affected/i.test(question)));
});
