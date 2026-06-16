const test = require("node:test");
const assert = require("node:assert");
const L = require("../../assets/js/logic.js");

test("progressPercent computes ratio", () => {
  assert.strictEqual(L.progressPercent(["1-1", "1-2"], ["1-1", "1-2", "1-3", "1-4"]), 50);
  assert.strictEqual(L.progressPercent([], ["1-1"]), 0);
  assert.strictEqual(L.progressPercent(["1-1"], []), 0);
});

test("nextLessonId returns first uncompleted in order", () => {
  assert.strictEqual(L.nextLessonId(["1-1"], ["1-1", "1-2", "1-3"]), "1-2");
  assert.strictEqual(L.nextLessonId(["1-1", "1-2", "1-3"], ["1-1", "1-2", "1-3"]), null);
});

test("isQuizCorrect checks the answer index", () => {
  const q = { prompt: "x", options: ["a", "b"], answer: 1 };
  assert.strictEqual(L.isQuizCorrect(q, 1), true);
  assert.strictEqual(L.isQuizCorrect(q, 0), false);
});

test("escapeHtml neutralizes markup", () => {
  assert.strictEqual(L.escapeHtml("<b>&\"'"), "&lt;b&gt;&amp;&quot;&#39;");
});

test("orderedLessonIds flattens weeks in order", () => {
  const data = { weeks: [
    { id: 1, lessons: [{ id: "1-1" }, { id: "1-2" }] },
    { id: 2, lessons: [{ id: "2-1" }] }
  ] };
  assert.deepStrictEqual(L.orderedLessonIds(data), ["1-1", "1-2", "2-1"]);
});

test("phrasesById indexes by id", () => {
  const data = { phrases: [{ id: "p1", en: "Hi" }, { id: "p2", en: "Bye" }] };
  assert.strictEqual(L.phrasesById(data)["p2"].en, "Bye");
});

test("topicById indexes grammar topics", () => {
  const data = { grammarTopics: [{ id: "to-be", title: "to be" }] };
  assert.strictEqual(L.topicById(data)["to-be"].title, "to be");
});

test("videoFacade builds a thumbnail facade, not an auto-loading iframe", () => {
  const html = L.videoFacade({ videoId: "abc123", videoUrl: "https://www.youtube.com/watch?v=abc123" });
  assert.ok(html.includes("i.ytimg.com/vi/abc123/hqdefault.jpg"), "shows a thumbnail preview");
  assert.ok(html.includes('class="yt-facade"'), "renders a facade button");
  assert.ok(html.includes('data-yt="abc123"'), "carries the video id");
  assert.ok(html.includes('href="https://www.youtube.com/watch?v=abc123"'), "keeps the fallback link");
  assert.ok(!html.includes("<iframe"), "does NOT auto-load an iframe (fails on file://)");
  assert.strictEqual(L.videoFacade({}), "");
  assert.strictEqual(L.videoFacade(null), "");
});
