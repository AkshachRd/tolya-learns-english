# Navigation Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the two giant flat tabs («Уроки», «Грамматика») with a Program home page (4 week blocks → lesson lists) and a per-lesson screen (`lesson.html#id`) that folds in grammar, tasks, a quiz, and ← / → navigation between lessons.

**Architecture:** No-build static site, everything renders from `window.DATA` via `assets/js/app.js`. The lesson screen is a single `lesson.html` driven by `location.hash` (e.g. `lesson.html#2-3`). Pure navigation helpers live in `assets/js/logic.js` (UMD, unit-tested with `node --test`). `content/curriculum.json` is unchanged — only presentation changes.

**Tech Stack:** HTML/CSS/vanilla JS (no build), hash routing, `node:test` for logic, `python -m http.server` + the preview tooling for browser smoke.

---

## File Structure

- `assets/js/logic.js` — add pure `lessonNeighbors(data, id)` and `lessonLocation(data, id)`.
- `tests/js/logic.test.js` — add tests for the two new functions.
- `assets/js/app.js` — replace `renderHome` with `renderProgram`; add `renderLesson` + `hashchange` wiring; remove `renderLessons`/`renderGrammar`; update the `renderers` map.
- `assets/css/styles.css` — add styles for `.lesson-list`, `.crumb`, `.lesson-nav`.
- `lesson.html` — NEW per-lesson screen (`data-page="lesson"`).
- `index.html` — nav → 3 items (`data-page="home"` kept, now rendered by `renderProgram`).
- `anki.html`, `decks.html` — nav → 3 items.
- DELETE `lessons.html`, `grammar.html`.

**Commit convention (project rule):** Russian, short title + short body, no artificial line breaks inside a sentence, end with `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.

---

## Task 1: Navigation helpers in logic.js (TDD)

**Files:**
- Modify: `assets/js/logic.js`
- Test: `tests/js/logic.test.js`

- [ ] **Step 1: Append failing tests to `tests/js/logic.test.js`**

```javascript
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
```

- [ ] **Step 2: Run tests to verify the new ones fail**

Run: `node --test tests/js`
Expected: failures for `lessonNeighbors`/`lessonLocation` — "is not a function". The existing 8 tests still pass.

- [ ] **Step 3: Implement the two functions in `assets/js/logic.js`** — add them right after `topicById` (before `var api = {`):

```javascript
  function lessonNeighbors(data, id) {
    var ids = orderedLessonIds(data);
    var i = ids.indexOf(id);
    if (i === -1) return { prevId: null, nextId: null };
    return {
      prevId: i > 0 ? ids[i - 1] : null,
      nextId: i < ids.length - 1 ? ids[i + 1] : null
    };
  }

  function lessonLocation(data, id) {
    var weeks = data.weeks || [];
    for (var w = 0; w < weeks.length; w++) {
      var lessons = weeks[w].lessons || [];
      for (var k = 0; k < lessons.length; k++) {
        if (lessons[k].id === id) {
          return { lesson: lessons[k], week: weeks[w], position: k + 1, weekTotal: lessons.length };
        }
      }
    }
    return null;
  }
```

- [ ] **Step 4: Export them** — in the `api` object add the two keys:

```javascript
    phrasesById: phrasesById,
    topicById: topicById,
    videoFacade: videoFacade,
    lessonNeighbors: lessonNeighbors,
    lessonLocation: lessonLocation
  };
```

- [ ] **Step 5: Run tests to verify all pass**

Run: `node --test tests/js`
Expected: `# pass 10` (8 existing + 2 new), `# fail 0`.

- [ ] **Step 6: Commit**

```bash
git add assets/js/logic.js tests/js/logic.test.js
git commit -m "Навигация уроков в logic.js: lessonNeighbors и lessonLocation (TDD)"
```

---

## Task 2: Lesson screen — `lesson.html` + `renderLesson`

**Files:**
- Create: `lesson.html`
- Modify: `assets/js/app.js`
- Modify: `assets/css/styles.css`

- [ ] **Step 1: Create `lesson.html`**

```html
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Урок · Толя учит английский</title>
<link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
<nav>
  <a href="index.html">Главная</a>
  <a href="anki.html">Anki</a>
  <a href="decks.html">Колоды</a>
</nav>
<main id="app" data-page="lesson"></main>
<script src="assets/js/data.js"></script>
<script src="assets/js/logic.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Add `renderLesson` to `assets/js/app.js`** — insert this function just before the line `var renderers = {`:

```javascript
  function navBtns(nb) {
    var prev = nb.prevId
      ? '<a class="btn" href="lesson.html#' + nb.prevId + '">← Предыдущий</a>'
      : '<a class="btn" href="index.html">← Программа</a>';
    var next = nb.nextId
      ? '<a class="btn" href="lesson.html#' + nb.nextId + '">Следующий →</a>'
      : '<a class="btn" href="index.html">Программа →</a>';
    return '<div class="lesson-nav">' + prev + next + "</div>";
  }

  function renderLesson() {
    var ordered = L.orderedLessonIds(DATA);
    var first = ordered[0];
    if (!first) { app.innerHTML = "<p>Нет уроков.</p>"; return; }
    var id = (location.hash || "").replace(/^#/, "");
    if (!id || !L.lessonLocation(DATA, id)) { location.hash = first; return; }
    var loc = L.lessonLocation(DATA, id);
    var l = loc.lesson;
    var topic = L.topicById(DATA)[l.grammar.topicId] || {};
    var byPhrase = L.phrasesById(DATA);
    var phrases = l.phraseIds.map(function (pid) { return byPhrase[pid]; }).filter(Boolean);
    var nb = L.lessonNeighbors(DATA, id);
    var done = loadDone();
    app.innerHTML =
      '<p class="crumb"><a href="index.html">← Программа</a> · Неделя ' + loc.week.id +
      " · урок " + loc.position + " из " + loc.weekTotal + "</p>" +
      "<h1>" + L.escapeHtml(l.title) + "</h1><p><i>" + L.escapeHtml(l.canDo) + "</i></p>" +
      "<b>Диалог</b>" + l.intro.dialogue.map(function (d) {
        return "<p>" + L.escapeHtml(d.en) + "<br><span class=\"ru\">" + L.escapeHtml(d.ru) + "</span></p>";
      }).join("") +
      "<b>Ключевые фразы</b>" + phrases.map(phraseRow).join("") +
      "<b>Грамматика: " + L.escapeHtml(topic.title || "") + "</b><p>" + L.escapeHtml(l.grammar.note) + "</p>" + embed(topic) +
      '<b>Разговор с партнёром: ' + L.escapeHtml(l.speakingTask.title) + "</b><p>" + L.escapeHtml(l.speakingTask.context) + "</p>" +
      '<div class="speak"><p class="you"><b>Ты:</b> ' + l.speakingTask.you.map(L.escapeHtml).join(" / ") + "</p>" +
      '<p class="tolya"><b>Толя:</b> ' + l.speakingTask.tolya.map(L.escapeHtml).join(" / ") + "</p></div>" +
      "<b>Самопроверка</b>" + l.quiz.map(function (q, qi) {
        return '<div class="quiz" data-lesson="' + l.id + '" data-q="' + qi + '"><p>' + L.escapeHtml(q.prompt) + "</p>" +
          q.options.map(function (opt, oi) {
            return '<button class="quiz-opt" data-i="' + oi + '">' + L.escapeHtml(opt) + "</button>";
          }).join("") + "</div>";
      }).join("") +
      '<label class="done"><input type="checkbox" class="done-cb" data-id="' + l.id + '"' +
      (done.indexOf(l.id) !== -1 ? " checked" : "") + "> Урок пройден (can-do выполнено)</label>" +
      navBtns(nb);
    window.scrollTo(0, 0);
  }
```

- [ ] **Step 3: Register the renderer and wire `hashchange`** — change the `renderers` line and the dispatch in `assets/js/app.js`. Find:

```javascript
  var renderers = { home: renderHome, lessons: renderLessons, grammar: renderGrammar, anki: renderAnki, decks: renderDecks };
  (renderers[page] || function () {})();
```

and replace with (this task only adds `lesson`; `renderHome`/`renderLessons`/`renderGrammar` are still present and removed in later tasks):

```javascript
  var renderers = { home: renderHome, lessons: renderLessons, grammar: renderGrammar, anki: renderAnki, decks: renderDecks, lesson: renderLesson };
  (renderers[page] || function () {})();
  if (page === "lesson") { window.addEventListener("hashchange", renderLesson); }
```

- [ ] **Step 4: Add CSS to `assets/css/styles.css`** — append these rules at the end of the file:

```css
.crumb { color:var(--muted); margin-top:0; }
.crumb a { color:var(--accent); text-decoration:none; }
.lesson-nav { display:flex; justify-content:space-between; gap:.75rem; margin-top:1.5rem; }
.lesson-list { list-style:none; margin:.5rem 0 0; padding:0; }
.lesson-list li { border-top:1px solid var(--line); }
.lesson-list a { display:flex; gap:.5rem; align-items:baseline; flex-wrap:wrap; padding:.6rem .4rem; text-decoration:none; color:var(--fg); border-radius:8px; }
.lesson-list a:hover { background:#f7f7f7; }
.lesson-list .mark { flex:0 0 1.1rem; color:var(--ok); font-weight:500; }
.lesson-list .lt { font-weight:500; }
.lesson-list .lc { color:var(--muted); }
.week h2 { margin-top:.25rem; }
```

- [ ] **Step 5: Syntax check + node tests still green**

Run: `node --check assets/js/app.js` (Expected: no output / OK) and `node --test tests/js` (Expected: `# pass 10`).

- [ ] **Step 6: Browser smoke** — `python -m http.server 8123`, open `http://localhost:8123/lesson.html#2-3`:
  - Renders lesson `2-3` only: crumb «← Программа · Неделя 2 · урок X из Y», title, dialogue, key phrases, a grammar video facade (thumbnail), speaking task, quiz, done checkbox, and `← Предыдущий` / `Следующий →` buttons.
  - Click `Следующий →` → URL hash advances and the next lesson renders (page scrolls to top).
  - Navigate to `lesson.html#1-1` → `← Предыдущий` shows `← Программа` (links to index.html). Navigate to the last lesson (`4-4`) → `Следующий →` shows `Программа →`.
  - Open `lesson.html` with no hash → it redirects to the first lesson (`#1-1`) and renders it.
  - A quiz option click turns green/red; clicking the video facade plays inline (on http).

- [ ] **Step 7: Commit**

```bash
git add lesson.html assets/js/app.js assets/css/styles.css
git commit -m "Экран урока lesson.html: рендер по хэшу, грамматика внутри, кнопки навигации"
```

---

## Task 3: Program home page — `renderProgram`

**Files:**
- Modify: `assets/js/app.js`
- Modify: `index.html`

- [ ] **Step 1: Replace `renderHome` with `renderProgram` in `assets/js/app.js`** — replace the entire existing `renderHome` function with:

```javascript
  function renderProgram() {
    var ordered = L.orderedLessonIds(DATA), done = loadDone();
    var pct = L.progressPercent(done, ordered);
    var nxt = L.nextLessonId(done, ordered);
    var r = DATA.dailyRoutine;
    app.innerHTML =
      "<h1>" + L.escapeHtml(DATA.meta.title) + "</h1>" +
      '<div class="card"><b>Прогресс: ' + pct + "%</b><div class=\"progress\"><i style=\"width:" + pct + '%"></i></div>' +
      (nxt ? '<p><a class="btn" href="lesson.html#' + nxt + '">Продолжить</a></p>' : "<p>Все уроки пройдены 🎉</p>") + "</div>" +
      '<div class="card"><b>Ежедневный ритм (~1 час)</b><p>Anki ~' + r.ankiMin + " мин → урок ~" + r.lessonMin + " мин → разговор с партнёром ~" + r.speakMin + " мин</p></div>" +
      DATA.weeks.map(function (w) {
        return '<section class="card week"><h2>Неделя ' + w.id + ". " + L.escapeHtml(w.title) + "</h2>" +
          "<p><i>" + L.escapeHtml(w.canDo) + "</i></p><ul class=\"lesson-list\">" +
          w.lessons.map(function (l) {
            var isDone = done.indexOf(l.id) !== -1;
            return '<li><a href="lesson.html#' + l.id + '">' +
              '<span class="mark">' + (isDone ? "✓" : "·") + "</span>" +
              '<span class="lt">' + L.escapeHtml(l.title) + "</span>" +
              '<span class="lc">— ' + L.escapeHtml(l.canDo) + "</span></a></li>";
          }).join("") + "</ul></section>";
      }).join("");
  }
```

- [ ] **Step 2: Point the `home` renderer at `renderProgram`** — in the `renderers` map change `home: renderHome` to `home: renderProgram`:

```javascript
  var renderers = { home: renderProgram, lessons: renderLessons, grammar: renderGrammar, anki: renderAnki, decks: renderDecks, lesson: renderLesson };
```

- [ ] **Step 3: Update the nav in `index.html`** — replace the existing `<nav>...</nav>` block with the 3-item nav:

```html
<nav>
  <a href="index.html" class="active">Главная</a>
  <a href="anki.html">Anki</a>
  <a href="decks.html">Колоды</a>
</nav>
```

- [ ] **Step 4: Syntax check + node tests**

Run: `node --check assets/js/app.js` (OK) and `node --test tests/js` (`# pass 10`).

- [ ] **Step 5: Browser smoke** — open `http://localhost:8123/index.html`:
  - Nav shows only Главная · Anki · Колоды.
  - Dashboard: progress bar, «Продолжить» (links to `lesson.html#<next>`), daily-routine card.
  - 4 week blocks, each with its lesson list; every lesson is a link to `lesson.html#<id>` showing «· Title — canDo» (✓ when done).
  - Click a lesson → the lesson screen opens. On a lesson, tick «Урок пройден», return to `index.html` → that lesson now shows ✓ and the progress % increased.

- [ ] **Step 6: Commit**

```bash
git add assets/js/app.js index.html
git commit -m "Главная-программа: 4 блока-недели со списками уроков и дашборд"
```

---

## Task 4: Remove the old flat tabs

**Files:**
- Delete: `lessons.html`, `grammar.html`
- Modify: `assets/js/app.js`
- Modify: `anki.html`, `decks.html`

- [ ] **Step 1: Delete the two giant pages**

```bash
git rm lessons.html grammar.html
```

- [ ] **Step 2: Remove `renderLessons` and `renderGrammar` from `assets/js/app.js`** — delete both function definitions entirely (the `function renderLessons() { ... }` block and the `function renderGrammar() { ... }` block).

- [ ] **Step 3: Drop them from the `renderers` map** — change the map to exactly:

```javascript
  var renderers = { home: renderProgram, anki: renderAnki, decks: renderDecks, lesson: renderLesson };
```

- [ ] **Step 4: Update the nav in `anki.html` and `decks.html`** — in each file replace the `<nav>...</nav>` block with the 3-item nav, marking that page's own link active. For `anki.html`:

```html
<nav>
  <a href="index.html">Главная</a>
  <a href="anki.html" class="active">Anki</a>
  <a href="decks.html">Колоды</a>
</nav>
```

For `decks.html`:

```html
<nav>
  <a href="index.html">Главная</a>
  <a href="anki.html">Anki</a>
  <a href="decks.html" class="active">Колоды</a>
</nav>
```

- [ ] **Step 5: Verify no dead references**

Run: `node --check assets/js/app.js` (OK), `node --test tests/js` (`# pass 10`).
Run a grep to confirm nothing still links to the deleted pages: search the repo (excluding `docs/` and `.git/`) for `lessons.html` and `grammar.html`. Expected: no matches in any `.html` or `.js` shipped file. (References inside `docs/` specs/plans are fine.)

- [ ] **Step 6: Browser smoke** — reload `index.html`, `anki.html`, `decks.html`, `lesson.html#1-1`: every page shows the same 3-item nav, all nav links work, and there are no links to `lessons.html`/`grammar.html` anywhere. No console errors.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Удаление простыней Уроки и Грамматика, меню из 3 пунктов"
```

---

## Task 5: Full verification

**Files:** none (verification only; `README.md` touch-up if it references removed pages)

- [ ] **Step 1: Automated suites**

Run: `node --test tests/js` (Expected: `# pass 10`, `# fail 0`) and `python -m pytest -q` (Expected: all pass — unaffected by this UI change).

- [ ] **Step 2: End-to-end browser smoke** — `python -m http.server 8123`, then verify the full flow:
  - `index.html`: 3-item nav; dashboard; 4 week blocks with clickable lesson lists; ✓ marks reflect progress.
  - Click first lesson → `lesson.html#1-1` renders with grammar video facade inside; `← Предыдущий` = «← Программа».
  - Walk `Следующий →` across a week boundary (e.g. `1-4` → `2-1`) and confirm continuity; last lesson `Следующий →` = «Программа →».
  - Tick a lesson done; return to `index.html`; that lesson shows ✓ and progress % rose; «Продолжить» targets the next unfinished lesson.
  - Invalid hash `lesson.html#zzz` → redirects to `#1-1`.
  - No console errors on any page; no remaining links to `lessons.html`/`grammar.html`.

- [ ] **Step 3: README check** — grep `README.md` for `lessons.html`/`grammar.html`/«Уроки»/«Грамматика» in the «Структура» section; if it lists the old 5 tabs, update it to describe Главная (Программа) · Anki · Колоды and the per-lesson screen. Commit only if changed:

```bash
git add README.md
git commit -m "README: описание новой навигации (Программа и экран урока)"
```

- [ ] **Step 4: Final report** — confirm: node 10 pass, pytest green, the end-to-end smoke checklist all verified, no dead links.

---

## Self-Review (completed by plan author)

- **Spec coverage:** IA / nav change (§3) → Tasks 2,3,4 (3-item nav, lesson.html, deletions). Главная-Программа (§4) → Task 3 `renderProgram`. Lesson screen with grammar + tasks + quiz + ←/→ (§5) → Task 2 `renderLesson`/`navBtns` + Task 1 helpers. Tech changes (§6) → Tasks 1–4; data unchanged (no curriculum.json task — correct). Error/edge cases (§7: invalid/empty hash, week-boundary, ends) → Task 2 `renderLesson` redirect + `navBtns` + Task 1 `lessonNeighbors`. Testing (§8) → Task 1 node tests + Tasks 2/3/4/5 browser smoke. Removed-grammar-tab (§9) → Task 4. All spec sections map to a task.
- **Placeholder scan:** No TBD/TODO; every code step shows full code; the only deletions are the explicitly-named `lessons.html`/`grammar.html` and the `renderLessons`/`renderGrammar` functions.
- **Type consistency:** `lessonNeighbors` returns `{prevId,nextId}` (used by `navBtns`); `lessonLocation` returns `{lesson,week,position,weekTotal}` (used by `renderLesson` crumb + content). `renderProgram`, `renderLesson`, `navBtns` names are consistent across tasks. The `renderers` map ends as `{ home: renderProgram, anki, decks, lesson: renderLesson }` after Task 4, matching the `data-page` values (`home`/`anki`/`decks`/`lesson`). Reused helpers `phraseRow`, `embed`, `loadDone`, `Logic.videoFacade` exist already.
