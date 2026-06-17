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

const NAV_DATA = { weeks: [
  { id: 1, title: "W1", canDo: "c1", lessons: [{ id: "1-1", title: "A" }, { id: "1-2", title: "B" }] },
  { id: 2, title: "W2", canDo: "c2", lessons: [{ id: "2-1", title: "C" }] }
] };

test("lessonNeighbors: edges, middle, cross-week, missing", () => {
  assert.deepStrictEqual(L.lessonNeighbors(NAV_DATA, "1-1"), { prevId: null, nextId: "1-2" });
  assert.deepStrictEqual(L.lessonNeighbors(NAV_DATA, "1-2"), { prevId: "1-1", nextId: "2-1" });
  assert.deepStrictEqual(L.lessonNeighbors(NAV_DATA, "2-1"), { prevId: "1-2", nextId: null });
  assert.deepStrictEqual(L.lessonNeighbors(NAV_DATA, "nope"), { prevId: null, nextId: null });
});

test("lessonLocation: position, weekTotal, week, lesson, missing", () => {
  const loc = L.lessonLocation(NAV_DATA, "1-2");
  assert.strictEqual(loc.position, 2);
  assert.strictEqual(loc.weekTotal, 2);
  assert.strictEqual(loc.week.id, 1);
  assert.strictEqual(loc.lesson.title, "B");
  assert.strictEqual(L.lessonLocation(NAV_DATA, "2-1").position, 1);
  assert.strictEqual(L.lessonLocation(NAV_DATA, "nope"), null);
});

test("audioSrc builds the phrase mp3 path", () => {
  assert.strictEqual(L.audioSrc({ id: "w1-001" }), "assets/audio/tolya_w1-001.mp3");
  assert.strictEqual(L.audioSrc({ id: "w3-042" }), "assets/audio/tolya_w3-042.mp3");
});
