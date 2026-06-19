# Рестайл «Змейка 2» — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Применить монохромную айдентику «Змейка 2» (B&W + IBM Plex + волны + анимированный hover-«стежок») ко всем 5 страницам статического учебника, не сломав логику.

**Architecture:** Порт визуального слоя из `design_handoff_snake2` в существующий стек без сборки. `assets/css/styles.css` переписывается под токены `mono.css` (+ встроенные `snake.css`/`stitch.css`). React-компонент `SnakeBorder` переписывается ванильным `assets/js/snake.js` (чистая геометрия + DOM-привязка через `MutationObserver`). Рендереры в `app.js` дополняются разметкой (masthead, волны, mono-лейблы, карточки уроков, `snake-host`), **сохраняя имена классов-якорей делегации событий**.

**Tech Stack:** Vanilla JS (ES5-стиль, как в проекте), CSS custom properties, Google Fonts (IBM Plex Sans/Mono), `node --test` для JS-тестов, `pytest` для данных. Без бандлера, без зависимостей.

**Канонический источник стиля:** committed-файл [`preview/snake2-preview.html`](../../../preview/snake2-preview.html) — одобренный мокап с полным рабочим CSS и портом snake-движка. Где ниже сказано «verbatim из превью», копировать буквально из этого файла.

**Спека:** [`docs/superpowers/specs/2026-06-19-tolya-snake2-visual-restyle-design.md`](../specs/2026-06-19-tolya-snake2-visual-restyle-design.md)

## Global Constraints

- **Не ломать контракт классов-якорей** делегации в `app.js`: `.play`, `.quiz-opt`, `.quiz-why`, `.quiz-exp`, `.quiz-ok-tag`, `.complete-btn` (+ `.done`, `.cb-label`), `.tmode`, `.topt`, `.tnext`, `.yt-facade`, `.quiz[data-lesson][data-q]`, состояния `.ok`/`.bad`. Их добавляет/читает JS — переименовывать только синхронно в CSS **и** JS.
- **Навигационные `<a href>` остаются ссылками** (уроки, колоды, видео-фолбэк) — навигация не на JS.
- **Палитра строго монохромная**: ни `--accent`, ни зелёного/красного. Состояния «верно/неверно» — через ink/серый. Конфетти — оттенки ink/серого.
- **Без оконного фрейма**: full-bleed на `--paper` (#fff), контент в колонке `max-width:1080px`, центр.
- **Шрифты**: `IBM Plex Sans` (UI) и `IBM Plex Mono` (лейблы/цифры/IPA), фолбэк `system-ui`/`ui-monospace` для офлайн/`file://`.
- **Стиль кода JS** — как в репо: IIFE/ES5, `var`, UMD-экспорт (`module.exports` в node, `window.*` в браузере), как в `assets/js/logic.js`.
- **Доступность**: `aria-hidden` на SVG-кольце; `@media (prefers-reduced-motion: reduce)` отключает travel-анимации; кольцо видно по `:focus-visible`.
- **Зелёные тесты-инварианты** (должны проходить до и после каждой задачи): `python -m pytest -q`, `node --test tests/js`.

---

## File Structure

| Файл | Ответственность |
|---|---|
| `assets/css/styles.css` | **Переписать.** Дизайн-система: токены, типографика, layout, nav, компоненты, snake/stitch CSS. |
| `assets/js/snake.js` | **Создать.** Чистая геометрия кольца (тестируется в node) + DOM-привязка через MutationObserver + UMD-экспорт. |
| `assets/js/app.js` | **Изменить.** Дополнить рендереры разметкой (masthead/волны/mono/карточки/`snake-host`); монохромные конфетти. Якоря классов не трогать. |
| `tests/js/snake.test.js` | **Создать.** `node --test` на чистую геометрию `snake.js`. |
| `index.html`, `transcription.html`, `lesson.html`, `anki.html`, `decks.html` | **Изменить.** `<link>` шрифтов в `<head>`; `<script src="assets/js/snake.js">` перед `app.js`; `<body class="stitch snakes curves">`. |

Локальная проверка вёрстки в задачах: статический сервер `python -m http.server 8123` (конфиг `.claude/launch.json`, имя `tolya-site`), страницы `http://localhost:8123/<page>.html`.

---

### Task 1: CSS-фундамент + шрифты + флаги на body

**Files:**
- Modify (rewrite base): `assets/css/styles.css`
- Modify: `index.html`, `transcription.html`, `lesson.html`, `anki.html`, `decks.html` (head `<link>`, `<body class>`)

**Interfaces:**
- Produces: токены `:root` (см. спеку §4); базовые классы `.wave`, `.mono`, `.idx`, layout-обёртка (`main` max-width 1080), sticky-nav (`nav`/`nav a`/`nav a.active`), masthead (`.mh`/`.mh h1`/`.mh-tag`/`.mh-wave`), `.card`, кнопки `.btn` (чёрная пилюля) и `.btn-back`, видео-фасад `.embed`/`.yt-facade`/`.yt-play`. Эти классы потребляют задачи 4–7. Флаги `stitch snakes curves` на `<body>` — нужны задаче 3.

- [ ] **Step 1: Подключить шрифты и флаги в 5 HTML**

В `<head>` каждой из `index.html`, `transcription.html`, `lesson.html`, `anki.html`, `decks.html` добавить **перед** `<link rel="stylesheet" href="assets/css/styles.css">`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;450;500;600&display=swap" rel="stylesheet">
```

И заменить `<body>` на:

```html
<body class="stitch snakes curves">
```

- [ ] **Step 2: Переписать базовый слой `styles.css`**

Заменить весь текущий `styles.css`. Базовая часть — **verbatim из `preview/snake2-preview.html`** (блок `<style>`): токены `:root`, `* {box-sizing}`, `html,body`, `button/input/select`, `::selection`, `.mono`, `.idx`, `.wave` + кейфреймы `slither/slither-rev/bob/bob2`, `.mh`/`.mh h1`/`.mh-tag`/`.mh-wave`, `.card`/`.clabel`, `.section-head`, `.btn-load`(→ переименовать в `.btn`, см. ниже), `.btn-back`, `cardrise`/`popin` кейфреймы. Плюс адаптации под реальную разметку:

```css
/* layout: full-bleed, контент-колонка */
nav { position:sticky; top:0; z-index:20; display:flex; gap:8px; flex-wrap:wrap;
  padding:11px 36px; background:var(--paper); border-bottom:1px solid var(--line); }
nav a { text-decoration:none; border:1.5px solid var(--line-2); color:var(--ink-2);
  padding:8px 16px; border-radius:999px; font-size:13px; font-weight:500; letter-spacing:-0.01em;
  transition:border-color .2s, color .2s, background .2s; }
nav a:hover { border-color:var(--ink); color:var(--ink); }
nav a.active { background:var(--ink); color:var(--paper); border-color:var(--ink); }
main { max-width:1080px; margin:0 auto; padding:0 0 40px; }

h1 { font-size:34px; font-weight:500; letter-spacing:-0.02em; line-height:1.05; margin:30px 36px 0; }
h2 { font-size:17px; font-weight:600; letter-spacing:-0.01em; margin:26px 36px 8px; }
h3 { font-size:16px; font-weight:600; letter-spacing:-0.01em; }
.card { background:var(--paper); border:1px solid var(--line); border-radius:var(--radius); padding:20px 22px; margin:0 36px 16px; }

/* .btn — чёрная пилюля (бывш. .btn-load из превью) */
.btn { display:inline-flex; align-items:center; gap:9px; border:0; background:var(--ink); color:var(--paper);
  padding:0 24px; height:44px; border-radius:999px; font-size:14px; font-weight:500; letter-spacing:0.01em;
  text-decoration:none; white-space:nowrap; transition:transform .4s var(--spring), opacity .2s; }
.btn:active { transform:scale(0.97); }
.btn-back { border:1.5px solid var(--line-2); background:var(--paper); color:var(--ink);
  padding:8px 16px; height:auto; border-radius:999px; font-size:13px; font-weight:500;
  display:inline-flex; align-items:center; gap:9px; transition:border-color .2s, transform .4s var(--spring); }
.btn-back:hover { border-color:var(--ink); }

/* видео-фасад (общий для урока/anki/транскрипции) — монохром */
.embed { position:relative; padding-top:56.25%; margin:12px 0; }
.embed iframe, .yt-facade { position:absolute; inset:0; width:100%; height:100%; border:0; border-radius:var(--radius); }
.yt-facade { padding:0; cursor:pointer; background:#000 center/cover no-repeat; }
.yt-play { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:64px; height:46px;
  border-radius:14px; background:rgba(10,10,10,0.55); transition:background .15s; }
.yt-facade:hover .yt-play { background:var(--ink); }
.yt-play::before { content:""; position:absolute; left:50%; top:50%; transform:translate(-40%,-50%);
  border-style:solid; border-width:11px 0 11px 19px; border-color:transparent transparent transparent #fff; }

@media (prefers-reduced-motion: reduce) { .wave, .wave::after { animation:none; } }
```

> Примечание: токен-блок `:root` и `.wave`/кейфреймы копируются из превью без изменений. `.mh h1` в превью был внутри `.mh`; здесь `h1` глобальный с теми же значениями — оставить один источник (глобальный `h1`), `.mh` даёт только отступы/волну.

- [ ] **Step 3: Прогнать инвариантные тесты**

Run: `python -m pytest -q && node --test tests/js`
Expected: PASS (CSS/HTML-правки не затрагивают данные и `logic.js`).

- [ ] **Step 4: Визуальная проверка фундамента**

Запустить сервер (`preview_start` имя `tolya-site`, или `python -m http.server 8123`), открыть `http://localhost:8123/index.html`. Проверить вычисленные стили (через preview_eval или DevTools):

```js
getComputedStyle(document.body).fontFamily   // содержит "IBM Plex Sans"
getComputedStyle(document.body).backgroundColor // rgb(255, 255, 255)
getComputedStyle(document.querySelector('nav')).position // "sticky"
getComputedStyle(document.querySelector('nav a.active')).backgroundColor // rgb(12, 12, 12)
```

Expected: все совпадают. Страница — full-bleed белая, меню-пилюли сверху, активный пункт чёрный.

- [ ] **Step 5: Commit**

```bash
git add assets/css/styles.css index.html transcription.html lesson.html anki.html decks.html
git commit -m "Стиль: фундамент монохрома — токены, шрифты IBM Plex, sticky-меню-пилюли"
```

---

### Task 2: `snake.js` — чистая геометрия (TDD)

**Files:**
- Create: `assets/js/snake.js`
- Test: `tests/js/snake.test.js`

**Interfaces:**
- Produces (UMD-экспорт, как `logic.js`):
  - `samplePerimeter(W, H, rad, inset, step)` → `Array<[number,number]>` — семплы периметра скруглённого прямоугольника.
  - `cumulative(points)` → `{ cum: number[], total: number }` — накопленные длины + полная длина замкнутого контура.
  - `waveK(total, wavelen)` → `number` — волновое число `K = max(4, round(total/wavelen)) * 2π / total`.
  - `buildPath(base, cum, K, amp, phase)` → `string` — SVG-путь `"M… Q… …Z"` смещением точек по нормали на `amp·sin(K·cum[i]+phase)`.
- Эти 4 функции потребляет DOM-слой в задаче 3.

- [ ] **Step 1: Написать падающий тест**

Создать `tests/js/snake.test.js`:

```js
const test = require("node:test");
const assert = require("node:assert");
const S = require("../../assets/js/snake.js");

test("samplePerimeter returns a non-empty closed sampling inside the box", () => {
  const pts = S.samplePerimeter(120, 44, 22, 5.5, 5);
  assert.ok(Array.isArray(pts) && pts.length > 8, "many sample points");
  for (const [x, y] of pts) {
    assert.ok(x >= 0 && x <= 120 && y >= 0 && y <= 44, "point within box");
  }
});

test("cumulative grows monotonically and reports a positive total", () => {
  const pts = S.samplePerimeter(120, 44, 22, 5.5, 5);
  const { cum, total } = S.cumulative(pts);
  assert.strictEqual(cum[0], 0);
  for (let i = 1; i < cum.length; i++) assert.ok(cum[i] >= cum[i - 1], "non-decreasing");
  assert.ok(total > cum[cum.length - 1], "total includes the closing segment");
});

test("waveK matches max(4, round(total/wavelen)) * 2π / total", () => {
  const total = 260, wavelen = 13;
  const expected = Math.max(4, Math.round(total / wavelen)) * 2 * Math.PI / total;
  assert.ok(Math.abs(S.waveK(total, wavelen) - expected) < 1e-9);
  assert.ok(S.waveK(20, 13) > 0, "floors at 4 waves for tiny perimeters");
});

test("buildPath yields a closed quadratic path that responds to phase", () => {
  const pts = S.samplePerimeter(120, 44, 22, 5.5, 5);
  const { cum, total } = S.cumulative(pts);
  const K = S.waveK(total, 13);
  const a = S.buildPath(pts, cum, K, 4, 0);
  const b = S.buildPath(pts, cum, K, 4, 1.5);
  assert.ok(a.startsWith("M"), "starts with moveto");
  assert.ok(a.includes("Q"), "uses quadratic beziers");
  assert.ok(a.trim().endsWith("Z"), "closed path");
  assert.strictEqual(a, S.buildPath(pts, cum, K, 4, 0), "deterministic for fixed phase");
  assert.notStrictEqual(a, b, "phase shift changes geometry");
});
```

- [ ] **Step 2: Запустить — убедиться, что падает**

Run: `node --test tests/js/snake.test.js`
Expected: FAIL — `Cannot find module '../../assets/js/snake.js'`.

- [ ] **Step 3: Реализовать чистую геометрию + UMD-каркас**

Создать `assets/js/snake.js` (DOM-слой добавится в задаче 3; пока только чистые функции и экспорт):

```js
(function (root) {
  function samplePerimeter(W, H, rad, inset, step) {
    var x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
    var rr = Math.max(0, Math.min(rad, Math.min(x1 - x0, y1 - y0) / 2));
    var pts = [];
    function line(ax, ay, bx, by) {
      var len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / step));
      for (var i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
    }
    function arc(cx, cy, a0, a1) {
      var n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * rr / step));
      for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    }
    line(x0 + rr, y0, x1 - rr, y0); arc(x1 - rr, y0 + rr, -Math.PI / 2, 0);
    line(x1, y0 + rr, x1, y1 - rr); arc(x1 - rr, y1 - rr, 0, Math.PI / 2);
    line(x1 - rr, y1, x0 + rr, y1); arc(x0 + rr, y1 - rr, Math.PI / 2, Math.PI);
    line(x0, y1 - rr, x0, y0 + rr); arc(x0 + rr, y0 + rr, Math.PI, Math.PI * 1.5);
    return pts;
  }
  function cumulative(base) {
    var cum = [0];
    for (var i = 1; i < base.length; i++)
      cum[i] = cum[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]);
    var last = base[base.length - 1];
    var seg = Math.hypot(base[0][0] - last[0], base[0][1] - last[1]);
    return { cum: cum, total: cum[cum.length - 1] + seg };
  }
  function waveK(total, wavelen) {
    var waves = Math.max(4, Math.round(total / wavelen));
    return waves * 2 * Math.PI / total;
  }
  function buildPath(base, cum, K, amp, phase) {
    var n = base.length, P = new Array(n);
    for (var i = 0; i < n; i++) {
      var p = base[i], a = base[(i - 1 + n) % n], b = base[(i + 1) % n];
      var tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      var off = amp * Math.sin(K * cum[i] + phase);
      P[i] = [p[0] - ty * off, p[1] + tx * off];
    }
    function mid(u, v) { return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; }
    var m0 = mid(P[n - 1], P[0]), d = "M" + m0[0].toFixed(1) + " " + m0[1].toFixed(1);
    for (var j = 0; j < n; j++) {
      var cur = P[j], nx = P[(j + 1) % n], m = mid(cur, nx);
      d += " Q" + cur[0].toFixed(1) + " " + cur[1].toFixed(1) + " " + m[0].toFixed(1) + " " + m[1].toFixed(1);
    }
    return d + "Z";
  }

  var api = { samplePerimeter: samplePerimeter, cumulative: cumulative, waveK: waveK, buildPath: buildPath };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Snake = api; }   // DOM-слой задачи 3 расширит root.Snake
})(typeof window !== "undefined" ? window : globalThis);
```

- [ ] **Step 4: Запустить — убедиться, что проходит**

Run: `node --test tests/js/snake.test.js`
Expected: PASS (4 теста).

- [ ] **Step 5: Commit**

```bash
git add assets/js/snake.js tests/js/snake.test.js
git commit -m "Кольцо: чистая геометрия snake-ring с node-тестами (TDD)"
```

---

### Task 3: `snake.js` — DOM-слой + snake/stitch CSS + подключение

**Files:**
- Modify: `assets/js/snake.js` (добавить DOM-слой)
- Modify: `assets/css/styles.css` (порт `snake.css` + `stitch.css`)
- Modify: 5 HTML (`<script src="assets/js/snake.js">` перед `app.js`)

**Interfaces:**
- Consumes: `samplePerimeter/cumulative/waveK/buildPath` из задачи 2.
- Produces: `window.Snake.refresh()` (привязывает кольцо к новым `.snake-host:not([data-snake])`); авто-инициализация на `DOMContentLoaded` + `MutationObserver` на `#app`. Хост-контракт для задач 4–7: элемент с классом `snake-host` и атрибутом `data-shape="pill"|"round"|"circle"`.

- [ ] **Step 1: Добавить DOM-слой в `snake.js`**

Внутри IIFE, **перед** сборкой `api`, добавить (браузер-only — обращается к `document`):

```js
  var NS = "http://www.w3.org/2000/svg";
  function hasDoc() { return typeof document !== "undefined"; }
  function reduced() { return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function num(el, prop, fb) { var v = parseFloat(getComputedStyle(el).getPropertyValue(prop)); return isNaN(v) ? fb : v; }

  function attachSnake(host) {
    if (host.getAttribute("data-snake")) return;
    host.setAttribute("data-snake", "1");
    var shape = host.getAttribute("data-shape") || "pill";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "snake-svg"); svg.setAttribute("data-shape", shape);
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "none");
    var path = document.createElementNS(NS, "path");
    path.setAttribute("class", "snake-path"); path.setAttribute("pathLength", "100");
    svg.appendChild(path); host.appendChild(svg);

    var base = [], cum = [], total = 0, amp = 4, K = 0, raf = 0, phase = 0, running = false;
    function measure() {
      var rootEl = document.documentElement;
      var gap = num(svg, "--snake-gap", 14), sw = num(rootEl, "--snake-sw", 3);
      amp = num(rootEl, "--snake-amp", 4);
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      var W = Math.round(r.width) + gap * 2, H = Math.round(r.height) + gap * 2;
      var rad = shape === "round" ? num(rootEl, "--radius", 20) + gap : Math.min(W, H) / 2;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
      base = api.samplePerimeter(W, H, rad, sw / 2 + amp + 0.5, 5);
      var c = api.cumulative(base); cum = c.cum; total = c.total;
      K = api.waveK(total, num(rootEl, "--snake-wavelen", 13));
      return true;
    }
    function draw() { if (base.length) path.setAttribute("d", api.buildPath(base, cum, K, amp, phase)); }
    function loop() { phase += 0.1; draw(); raf = requestAnimationFrame(loop); }
    function start() { if (running) return; running = true; measure(); draw(); if (!reduced()) raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    phase = 0; measure(); draw();
    host.addEventListener("mouseenter", start); host.addEventListener("mouseleave", stop);
    host.addEventListener("focusin", start); host.addEventListener("focusout", stop);
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(function () { if (measure() && !running) draw(); }).observe(host);
  }

  function refresh() {
    if (!hasDoc()) return;
    var hosts = document.querySelectorAll(".snake-host:not([data-snake])");
    for (var i = 0; i < hosts.length; i++) attachSnake(hosts[i]);
  }

  function init() {
    if (!hasDoc()) return;
    refresh();
    var appEl = document.getElementById("app");
    if (appEl && typeof MutationObserver !== "undefined")
      new MutationObserver(function () { refresh(); }).observe(appEl, { childList: true, subtree: true });
  }
  if (hasDoc()) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
```

И расширить экспорт-объект:

```js
  var api = { samplePerimeter: samplePerimeter, cumulative: cumulative, waveK: waveK, buildPath: buildPath, refresh: refresh, attachSnake: attachSnake };
```

> `phase` стартует с 0 (детерминизм для проверки), а не `Math.random()` — кольца всё равно расходятся за счёт независимых `mouseenter`.

- [ ] **Step 2: Запустить чистые тесты — не должны сломаться**

Run: `node --test tests/js/snake.test.js`
Expected: PASS (DOM-код не исполняется в node: `hasDoc()` ложно, экспорт — те же чистые функции).

- [ ] **Step 3: Порт `snake.css` + `stitch.css` в `styles.css`**

Добавить в конец `styles.css` **verbatim из `preview/snake2-preview.html`** блок «SNAKE RING» (правила `.snake-host`, `.snake-svg`, `.snake-svg[data-shape=...]`, `.snake-path`, reveal-селекторы `.snakes .snake-host:hover/focus-within > .snake-svg`, `.stitch` overrides) — он не зависит от имён классов приложения. Добавить `overflow:visible` для реальных хостов:

```css
.btn.snake-host, .btn-back.snake-host, .complete-btn.snake-host, .lcard.snake-host { overflow:visible; }
.lcard.snake-host .ltile { border-radius:var(--radius); }
```

- [ ] **Step 4: Подключить `snake.js` в 5 HTML**

В каждой странице добавить `<script>` **перед** `app.js` (после `logic.js`):

```html
<script src="assets/js/snake.js"></script>
```

Порядок в `index.html`: `data.js` → `logic.js` → `snake.js` → `app.js`. (В `lesson.html`/`transcription.html` — аналогично их текущему набору скриптов.)

- [ ] **Step 5: Интеграционная проверка движка в браузере**

Сервер запущен, открыть `http://localhost:8123/index.html`. Через preview_eval:

```js
(function(){
  var d=document.createElement('div'); d.className='snake-host'; d.setAttribute('data-shape','pill');
  d.style.cssText='position:absolute;left:-9999px;width:140px;height:44px';
  document.body.appendChild(d); window.Snake.refresh();
  d.dispatchEvent(new MouseEvent('mouseenter'));
  var dd=d.querySelector('.snake-path').getAttribute('d')||'';
  return { hasApi: typeof window.Snake.refresh==='function', built: dd.length>200 && dd.trim().slice(-1)==='Z' };
})()
```

Expected: `{ hasApi:true, built:true }`.

- [ ] **Step 6: Commit**

```bash
git add assets/js/snake.js assets/css/styles.css index.html transcription.html lesson.html anki.html decks.html
git commit -m "Кольцо: DOM-слой snake-ring (MutationObserver) + порт snake/stitch CSS, подключение"
```

---

### Task 4: Главная (`renderProgram`) — masthead, прогресс, ритм, карточки уроков

**Files:**
- Modify: `assets/js/app.js` (функция `renderProgram`, ~строки 65–86)
- Modify: `assets/css/styles.css` (компоненты главной)

**Interfaces:**
- Consumes: токены/`.card`/`.btn`/`.mh`/`.wave` (задача 1); хост-контракт `snake-host`+`data-shape` (задача 3).
- Produces: разметку главной с карточками уроков `.lcard` (ссылки `<a href="lesson.html#id">` сохранены).

- [ ] **Step 1: Добавить CSS компонентов главной**

В `styles.css` добавить (`.rhythm/.rchip`, `.lcard/.ltile/.lbody/.ltitle/.lmeta`, прогресс) — **из превью**, плюс mono-прогресс:

```css
.prog-row { display:flex; align-items:baseline; justify-content:space-between; margin-bottom:12px; }
.progress { height:8px; background:var(--line-2); border-radius:999px; overflow:hidden; }
.progress > i { display:block; height:100%; background:var(--ink); border-radius:999px; }
.rhythm { display:flex; gap:10px; flex-wrap:wrap; margin-top:6px; }
.rchip { border:1.5px solid var(--line-2); border-radius:999px; padding:8px 16px; display:flex; align-items:baseline; gap:8px; }
.rchip .rk { font-size:14px; font-weight:500; } .rchip .rv { font-family:var(--fs-mono); font-size:12px; color:var(--ink-2); }
.week { padding:0 36px; margin-top:28px; }
.week-head { display:flex; align-items:baseline; gap:12px; }
.week-cando { margin:6px 0 14px; font-size:13.5px; color:var(--ink-2); font-style:italic; }
.lesson-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:18px; }
.lcard { position:relative; display:flex; flex-direction:column; text-decoration:none; color:var(--ink);
  border-radius:var(--radius); overflow:hidden; opacity:1; animation:cardrise .5s var(--spring) both;
  transition:transform .35s var(--spring), box-shadow .35s var(--ease); cursor:pointer; }
.lcard:hover { transform:translateY(-4px); box-shadow:0 22px 40px -24px rgba(0,0,0,0.4); }
.ltile { position:relative; aspect-ratio:16/7; background:radial-gradient(130% 130% at 50% 30%, #1c1c1c 0%, #0a0a0a 80%);
  border-radius:var(--radius); display:flex; align-items:center; justify-content:center; }
.ltile .lcode { font-family:var(--fs-mono); font-size:13px; letter-spacing:0.18em; color:rgba(255,255,255,0.82); }
.ltile .ldone { position:absolute; right:12px; bottom:10px; color:rgba(255,255,255,0.9); font-size:13px; }
.lbody { padding:13px 6px 6px; }
.ltitle { font-size:14.5px; font-weight:500; line-height:1.3; letter-spacing:-0.01em; margin:0 0 5px; }
.lmeta { font-size:12.5px; color:var(--ink-3); }
```

- [ ] **Step 2: Переписать `renderProgram` в `app.js`**

Заменить тело функции (сохранив вычисления `ordered/done/pct/nxt/r`) на разметку с masthead, mono-прогрессом, чипами ритма и карточками уроков. Лесон-код формируем как `"У" + w.id + "·" + (порядковый, 2 знака)`:

```js
  function renderProgram() {
    var ordered = L.orderedLessonIds(DATA), done = loadDone();
    var pct = L.progressPercent(done, ordered);
    var nxt = L.nextLessonId(done, ordered);
    var r = DATA.dailyRoutine;
    app.innerHTML =
      '<div class="mh"><h1>' + L.escapeHtml(DATA.meta.title) + '</h1>' +
      '<p class="mh-tag">0 → A1 за месяц · коммуникативная методика</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><div class="prog-row"><span class="mono">Прогресс</span><span class="idx" style="font-size:15px;color:var(--ink-2)">' + pct + '%</span></div>' +
      '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
      (nxt ? '<div style="margin-top:18px"><a class="btn snake-host" data-shape="pill" href="lesson.html#' + nxt + '">Продолжить <span>→</span></a></div>'
           : '<p style="margin-top:14px">Все уроки пройдены 🎉</p>') + '</div>' +
      '<div class="card"><div class="mono clabel">Ежедневный ритм · ~1 час</div><div class="rhythm">' +
      '<span class="rchip"><span class="rk">Anki</span><span class="rv">~' + r.ankiMin + ' мин</span></span>' +
      '<span class="rchip"><span class="rk">Урок</span><span class="rv">~' + r.lessonMin + ' мин</span></span>' +
      '<span class="rchip"><span class="rk">Разговор</span><span class="rv">~' + r.speakMin + ' мин</span></span></div></div>' +
      DATA.weeks.map(function (w) {
        return '<section class="week"><div class="week-head"><span class="mono">Неделя ' + w.id + '</span><h3>' + L.escapeHtml(w.title) + '</h3></div>' +
          '<p class="week-cando">' + L.escapeHtml(w.canDo) + '</p><div class="lesson-grid">' +
          w.lessons.map(function (l, i) {
            var isDone = done.indexOf(l.id) !== -1;
            var code = 'У' + w.id + '·' + (i + 1 < 10 ? '0' + (i + 1) : (i + 1));
            return '<a class="lcard snake-host" data-shape="round" href="lesson.html#' + l.id + '">' +
              '<div class="ltile"><span class="lcode">' + code + '</span>' + (isDone ? '<span class="ldone">✓</span>' : '') + '</div>' +
              '<div class="lbody"><div class="ltitle">' + L.escapeHtml(l.title) + '</div>' +
              '<div class="lmeta">' + L.escapeHtml(l.canDo) + '</div></div></a>';
          }).join('') + '</div></section>';
      }).join('');
  }
```

- [ ] **Step 3: Инвариантные тесты**

Run: `python -m pytest -q && node --test tests/js`
Expected: PASS.

- [ ] **Step 4: Визуальная + функциональная проверка**

Открыть `http://localhost:8123/index.html`. Проверить через preview_eval:

```js
(function(){
  var card=document.querySelector('.lcard');
  return {
    lessonLinkIntact: !!card && card.getAttribute('href').indexOf('lesson.html#')===0,
    cardIsHost: card.classList.contains('snake-host') && card.getAttribute('data-shape')==='round',
    ringOnContinue: !!document.querySelector('a.btn.snake-host[href^="lesson.html#"]'),
    progressMono: getComputedStyle(document.querySelector('.progress>i')).backgroundColor // rgb(12,12,12)
  };
})()
```

Expected: ссылки уроков ведут на `lesson.html#…`, карточки — round-хосты, прогресс монохромный. Навести мышь на карточку и «Продолжить» — появляется кольцо.

- [ ] **Step 5: Commit**

```bash
git add assets/js/app.js assets/css/styles.css
git commit -m "Главная: masthead, монохром-прогресс, чипы ритма, карточки уроков с snake-ring"
```

---

### Task 5: Урок (`renderLesson`) — фразы, квиз-монохром, завершение, конфетти

**Files:**
- Modify: `assets/js/app.js` (`renderLesson` ~143–177, `completeBtn` ~110–114, `navBtns` ~133–141, `spawnConfetti` ~116–131, `phraseRow` ~59–63)
- Modify: `assets/css/styles.css` (фразы, квиз, завершение)

**Interfaces:**
- Consumes: `.btn`/`.btn-back`/`.mono`/`.embed` (задачи 1,3); хост-контракт.
- Produces: монохромную разметку урока. **Якоря сохранены**: `.play`, `.quiz`/`.quiz-opt`/`.quiz-ok-tag`/`.quiz-why`/`.quiz-exp`, `.complete-btn`/`.done`/`.cb-label`, `.yt-facade`.

- [ ] **Step 1: CSS урока (монохромные состояния)**

```css
.crumb { margin:18px 36px 0; }
.crumb a { color:var(--ink); text-decoration:none; border-bottom:1px solid var(--line-2); }
.lesson-body { padding:0 36px; }
.block-label { margin:26px 0 12px; }
.phrase { display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid var(--line); }
.phrase .en { font-size:15px; font-weight:500; } .phrase .ru { color:var(--ink-2); }
.play { width:36px; height:36px; flex:0 0 36px; border-radius:50%; border:1.5px solid var(--line-2);
  background:var(--paper); color:var(--ink); display:flex; align-items:center; justify-content:center;
  transition:background .18s var(--ease), color .18s, border-color .18s, transform .3s var(--spring); }
.play:hover { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.play:active { transform:scale(0.9); }
.play.big { width:48px; height:48px; flex:0 0 48px; font-size:1.1rem; }
.speak .you { color:var(--ink); font-weight:500; } .speak .tolya { color:var(--ink-2); }
/* квиз — монохром */
.quiz { margin:14px 0 0; }
.quiz-opt { display:block; width:100%; text-align:left; margin:8px 0; padding:12px 16px; border:1.5px solid var(--line-2);
  border-radius:14px; background:var(--paper); color:var(--ink); font-size:14.5px;
  transition:border-color .18s, background .18s; }
.quiz-opt:hover { border-color:var(--ink); }
.quiz-opt.ok { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.quiz-opt.bad { color:var(--ink-3); border-color:var(--line); text-decoration:line-through; }
.quiz-ok-tag { font-family:var(--fs-mono); font-size:10.5px; letter-spacing:0.08em; text-transform:uppercase; color:inherit; margin-left:8px; }
.quiz-why { display:inline-block; margin:4px 2px 8px; padding:7px 14px; border:1.5px solid var(--line-2); border-radius:999px; background:var(--paper); color:var(--ink-2); font-size:13px; }
.quiz-why:hover { border-color:var(--ink); color:var(--ink); }
.quiz-exp { margin:4px 0 10px; padding:12px 16px; border:1.5px solid var(--line-2); border-radius:14px; background:var(--paper-2); color:var(--ink-2); font-size:14px; line-height:1.5; }
/* завершение */
.complete-wrap { position:relative; display:flex; justify-content:center; margin-top:28px; }
.complete-btn { display:inline-flex; align-items:center; gap:10px; border:0; background:var(--ink); color:var(--paper);
  padding:13px 26px; border-radius:999px; font-size:14px; font-weight:500; transition:transform .3s var(--spring), background .2s, color .2s; }
.complete-btn:active { transform:scale(0.97); }
.complete-btn.done { background:var(--paper-2); color:var(--ink); box-shadow:inset 0 0 0 1.5px var(--line-2); }
.lesson-nav { display:flex; justify-content:space-between; gap:12px; margin:26px 36px 0; }
.confetti-piece { position:absolute; top:6px; left:50%; width:8px; height:8px; border-radius:2px; pointer-events:none; animation:confettiFly .9s ease-out forwards; }
@keyframes confettiFly { to { transform:translate(var(--dx), var(--dy)) rotate(var(--rot)); opacity:0; } }
```

- [ ] **Step 2: Монохромные конфетти в `spawnConfetti`**

Заменить массив цветов (строка ~118):

```js
    var colors = ["#0c0c0c", "#707070", "#a8a8a8", "#dcdcdc", "#0a0a0a"];
```

- [ ] **Step 3: `snake-host` на кнопке завершения и оборачивание тела урока**

В `completeBtn` (строка ~111) добавить хост-атрибуты:

```js
  function completeBtn(id, isDone) {
    return '<div class="complete-wrap"><button type="button" class="complete-btn snake-host' + (isDone ? " done" : "") +
      '" data-shape="pill" data-id="' + id + '"><span class="cb-label">' +
      (isDone ? "Урок пройден!" : "Отметить урок пройденным") + "</span></button></div>";
  }
```

В `navBtns` (строки ~133–141) заменить класс `btn` на `btn-back snake-host` и добавить `data-shape="pill"` (ссылки-href сохранить). В `renderLesson` обернуть контент после крошки в `<div class="lesson-body">…</div>` и заменить «голые» `<b>…</b>`-подписи на `<div class="mono block-label">…</div>`; крошку оставить с классом `crumb` (добавить `mono`). `phraseRow` оставить как есть (класс `.play` стилизован).

> Конкретно в `renderLesson` строки `"<b>Диалог</b>"`, `"<b>Ключевые фразы</b>"`, `"<b>Грамматика: …</b>"`, `"<b>Разговор…</b>"`, `"<b>Самопроверка</b>"` заменить на `'<div class="mono block-label">Диалог</div>'` и т.д. (текст подписи сохранить).

- [ ] **Step 4: Инвариантные тесты**

Run: `python -m pytest -q && node --test tests/js`
Expected: PASS.

- [ ] **Step 5: Проверка делегации (поведение не сломано)**

Открыть `http://localhost:8123/lesson.html` (первый урок). Через preview_eval сымитировать клики и проверить, что обработчики живы:

```js
(function(){
  var opt=document.querySelector('.quiz .quiz-opt'); opt.click();
  var cls=opt.className; // получит ok или bad
  var cb=document.querySelector('.complete-btn'); var before=cb.classList.contains('done');
  cb.click(); var after=cb.classList.contains('done');
  return { quizReacted:/\b(ok|bad)\b/.test(cls), completeToggled: before!==after, hostOnComplete: cb.classList.contains('snake-host') };
})()
```

Expected: `{ quizReacted:true, completeToggled:true, hostOnComplete:true }`. Визуально: верный ответ — чёрная плашка, неверный — зачёркнут; «Отметить пройденным» — чёрная пилюля с кольцом на hover; конфетти серо-чёрные.

- [ ] **Step 6: Commit**

```bash
git add assets/js/app.js assets/css/styles.css
git commit -m "Урок: монохром-квиз, фразы, кнопка завершения с snake-ring, серо-чёрные конфетти"
```

---

### Task 6: Транскрипция (`renderTranscription` + тренажёр)

**Files:**
- Modify: `assets/js/app.js` (`renderTranscription` ~235–259, `renderTrainer` ~211–233, `chip` ~239–246)
- Modify: `assets/css/styles.css` (звуки, тренажёр)

**Interfaces:**
- Consumes: `.mh`/`.wave`/`.embed`/`.play` (задачи 1,5); хост-контракт.
- Produces: монохром-транскрипцию. **Якоря сохранены**: `.tmode`/`.topt`/`.tnext`, `.play`, `.sound-chip`, `.ipa`.

- [ ] **Step 1: CSS звуков и тренажёра**

```css
.sound-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:14px; margin:6px 36px 8px; }
.sound-chip { border:1px solid var(--line); border-radius:var(--r-sm); padding:14px; background:var(--paper);
  transition:transform .3s var(--spring), box-shadow .3s var(--ease), border-color .2s; }
.sound-chip:hover { transform:translateY(-2px); box-shadow:0 14px 30px -20px rgba(0,0,0,0.4); border-color:var(--line-2); }
.sound-chip .play { margin-bottom:10px; }
.sound-chip .symbol { font-size:26px; font-weight:600; margin-left:.3rem; vertical-align:middle; }
.sound-chip .sw { display:block; margin:8px 0 4px; font-size:14.5px; }
.sound-chip .hint { font-size:12.5px; color:var(--ink-3); }
.ipa { font-family:var(--fs-mono); color:var(--ink-2); }
.tprompt.ipa, .tprompt { font-size:34px; }
.trainer { background:var(--paper-2); border-radius:var(--radius); padding:22px; margin:6px 36px 0; }
.trainer-modes { display:flex; gap:8px; margin-bottom:18px; flex-wrap:wrap; }
.tmode { padding:8px 16px; border:1.5px solid var(--line-2); border-radius:999px; background:var(--paper); color:var(--ink-2); font-size:13px; font-weight:500; transition:border-color .2s, color .2s, background .2s; }
.tmode:hover { border-color:var(--ink); color:var(--ink); }
.tmode.on { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.trainer-prompt { display:flex; gap:12px; align-items:center; justify-content:center; margin:26px 0; min-height:3rem; }
.tword { font-size:1.5rem; font-weight:500; }
.trainer-opts { display:flex; flex-wrap:wrap; gap:10px; justify-content:center; }
.topt { padding:10px 18px; border:1.5px solid var(--line-2); border-radius:14px; background:var(--paper); font-size:16px; transition:border-color .18s, background .18s; }
.topt:hover { border-color:var(--ink); }
.topt.ok { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.topt.bad { color:var(--ink-3); border-color:var(--line); text-decoration:line-through; }
.trainer-foot { display:flex; justify-content:space-between; align-items:center; margin-top:24px; }
.trainer-foot .score { font-family:var(--fs-mono); font-size:12px; color:var(--ink-2); }
```

- [ ] **Step 2: masthead + секции в `renderTranscription`**

Заменить финальную сборку `app.innerHTML` (строки ~252–257), сохранив `table`/`embed`/`#trainer`:

```js
    app.innerHTML =
      '<div class="mh"><h1>Транскрипция</h1><p class="mh-tag">Читать звуки английского по IPA</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><p style="margin:0;line-height:1.6">' + L.escapeHtml(tr.intro || "") + '</p></div>' +
      '<h2>Видео</h2><div style="padding:0 36px">' + embed(tr.video || {}) + '</div>' +
      '<h2>Разбор</h2>' + table +
      '<h2>Тренировки</h2><div style="padding:0 36px"><div id="trainer"></div></div>';
    nextRound();
```

> `chip(s)` (строки ~239–246) оставить как есть — классы `.sound-chip/.play/.symbol/.sw/.ipa/.hint` уже стилизованы. `table` оборачивает группы в `.sound-grid` — уже так.

- [ ] **Step 3: `snake-host` на кнопке «Дальше» тренажёра**

В `renderTrainer` (строка ~232) заменить кнопку «Дальше»:

```js
      '<button class="btn tnext snake-host" data-shape="pill" type="button">Дальше →</button>';
```

(класс `btn` теперь даёт чёрную пилюлю; `tnext` — якорь делегации; высота `.btn` 44px.)

- [ ] **Step 4: Инвариантные тесты**

Run: `python -m pytest -q && node --test tests/js`
Expected: PASS.

- [ ] **Step 5: Проверка тренажёра (делегация)**

Открыть `http://localhost:8123/transcription.html`. Через preview_eval:

```js
(function(){
  var m=document.querySelectorAll('.tmode'); m[1].click(); var switched=m[1].classList.contains('on');
  var opt=document.querySelector('.topt'); opt.click(); var reacted=/\b(ok|bad)\b/.test(opt.className);
  document.querySelector('.tnext').click(); var advanced=!document.querySelector('.topt.ok, .topt.bad');
  return { modeSwitched:switched, optReacted:reacted, nextAdvanced:advanced, nextIsHost: document.querySelector('.tnext').classList.contains('snake-host') };
})()
```

Expected: `{ modeSwitched:true, optReacted:true, nextAdvanced:true, nextIsHost:true }`.

- [ ] **Step 6: Commit**

```bash
git add assets/js/app.js assets/css/styles.css
git commit -m "Транскрипция: masthead, монохром-звуки и тренажёр, snake-ring на «Дальше»"
```

---

### Task 7: Anki (`renderAnki`) и Колоды (`renderDecks`)

**Files:**
- Modify: `assets/js/app.js` (`renderAnki` ~88–96, `renderDecks` ~98–108)
- Modify: `assets/css/styles.css` (mono-ссылки, простые списки)

**Interfaces:**
- Consumes: `.mh`/`.wave`/`.card`/`.btn`/`.embed`/`.mono` (задачи 1,3); хост-контракт.
- Produces: монохром-страницы Anki и Колоды (ссылки `download`/внешние сохранены).

- [ ] **Step 1: CSS для списков и mono-ссылок**

```css
.simple-list { list-style:none; margin:8px 0 0; padding:0; }
.simple-list li { padding:10px 0; border-top:1px solid var(--line); font-size:14.5px; }
.simple-list li:first-child { border-top:0; }
.link-mono { color:var(--ink); text-decoration:none; font-family:var(--fs-mono); font-size:11px; letter-spacing:0.06em; text-transform:uppercase; border-bottom:1px solid var(--line-2); }
.link-mono:hover { border-color:var(--ink); }
```

- [ ] **Step 2: Переписать `renderAnki`**

```js
  function renderAnki() {
    var g = DATA.ankiGuide;
    app.innerHTML =
      '<div class="mh"><h1>Anki — как учить</h1><p class="mh-tag">Интервальные повторения</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><p style="margin:0;line-height:1.6">Anki — программа интервальных повторений: она сама показывает карточку именно тогда, когда ты вот-вот её забудешь. Так слова уходят в долгую память за минимум времени.</p></div>' +
      '<h2>Видео-объяснение</h2><div style="padding:0 36px">' + embed(g) + '</div>' +
      '<div class="card"><div class="mono clabel">Шаги установки</div><ul class="simple-list">' +
      g.steps.map(function (s) { return '<li>' + L.escapeHtml(s) + '</li>'; }).join('') + '</ul>' +
      '<div style="margin-top:16px"><a class="btn snake-host" data-shape="pill" href="decks.html">Перейти к колодам <span>→</span></a></div></div>';
  }
```

- [ ] **Step 3: Переписать `renderDecks`**

```js
  function renderDecks() {
    var d = DATA.decks;
    app.innerHTML =
      '<div class="mh"><h1>Колоды</h1><p class="mh-tag">375 заметок · 816 карточек</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><div class="mono clabel">Основная</div><h3>' + L.escapeHtml(d.custom.title) + '</h3>' +
      '<p style="margin:6px 0 16px;color:var(--ink-2);line-height:1.6">' + L.escapeHtml(d.custom.desc) + '</p>' +
      '<a class="btn snake-host" data-shape="pill" href="' + L.escapeHtml(d.custom.file) + '" download>Скачать .apkg <span>↓</span></a></div>' +
      '<div class="card"><div class="mono clabel">Готовые колоды</div><ul class="simple-list">' +
      d.recommended.map(function (x) {
        return '<li><a class="link-mono" href="' + L.escapeHtml(x.url) + '" target="_blank" rel="noopener">' + L.escapeHtml(x.title) + ' →</a></li>';
      }).join('') + '</ul></div>';
  }
```

- [ ] **Step 4: Инвариантные тесты**

Run: `python -m pytest -q && node --test tests/js`
Expected: PASS.

- [ ] **Step 5: Проверка Anki/Колод**

Открыть `http://localhost:8123/anki.html` и `decks.html`. Через preview_eval на `decks.html`:

```js
(function(){
  var dl=document.querySelector('a.btn[download]');
  return { downloadIntact: !!dl && /\.apkg$/.test(dl.getAttribute('href')), downloadIsHost: dl.classList.contains('snake-host') };
})()
```

Expected: `{ downloadIntact:true, downloadIsHost:true }`. Кнопка скачивания — чёрная пилюля с кольцом; ссылки колод — mono.

- [ ] **Step 6: Commit**

```bash
git add assets/js/app.js assets/css/styles.css
git commit -m "Anki и Колоды: masthead, монохром-карточки, чёрные пилюли, mono-ссылки"
```

---

### Task 8: Сквозная проверка и финал

**Files:**
- (Проверка; правки только если что-то всплыло)

- [ ] **Step 1: Полный прогон всех тестов**

Run: `python -m pytest -q && node --test tests/js && python -m tools.check_links`
Expected: всё PASS, ссылки без регрессий.

- [ ] **Step 2: Визуальный обход 5 страниц**

При запущенном сервере открыть по очереди `index.html`, `transcription.html`, `lesson.html`, `anki.html`, `decks.html`. На каждой убедиться: IBM Plex подхватился, монохром, волны идут, активный пункт меню чёрный, snake-ring появляется на hover **и** на `:focus-visible` (Tab) у кнопок/карточек.

- [ ] **Step 3: Мобильный размер и reduced-motion**

`preview_resize` preset `mobile` (375×812) на `index.html`: меню-пилюли переносятся, карточки уроков читаемы (сетка 2 кол. может ужиматься — допустимо). Проверить, что при эмуляции `prefers-reduced-motion: reduce` волны статичны и кольцо не вращается (рисуется статично).

- [ ] **Step 4: Финальный коммит (если были правки) и завершение ветки**

```bash
git add -A
git commit -m "Рестайл «Змейка 2»: сквозная проверка 5 страниц"
```

Затем — навык `superpowers:finishing-a-development-branch` для решения merge/PR. Решить судьбу `preview/snake2-preview.html` (оставить как design-референс или удалить) — спросить пользователя.

---

## Self-Review

**Spec coverage:**
- §2 решения: монохром (все задачи), без фрейма (Task 1), монохром-квиз (Task 5), карточки-плитки (Task 4), sticky-пилюли (Task 1), snake-ring на кнопках/карточках (Tasks 3–7). ✓
- §3 контракт классов: явные «Interfaces/якоря» в Tasks 4–7 + проверки делегации (Tasks 5,6). ✓
- §4 токены: Task 1 Step 2. ✓
- §5 файлы: покрыты (styles.css — 1,3,4,5,6,7; snake.js — 2,3; app.js — 4,5,6,7; HTML — 1,3). ✓
- §6 snake.js (чистое+DOM, MutationObserver): Tasks 2,3. ✓
- §7 постранично: Tasks 4 (Главная), 5 (Урок), 6 (Транскрипция), 7 (Anki/Колоды). ✓
- §8 шрифты: Task 1 Step 1 + фолбэк в токенах. ✓
- §9 доступность: reduced-motion (Task 1 CSS, snake.js `reduced()`), aria-hidden (Task 3), focus-visible (snake reveal-селекторы из превью + Task 8 Step 2). ✓
- §10 вне охвата: не реализуем — соблюдено. ✓
- §11 тестирование: инвариантные прогоны в каждой задаче + check_links (Task 8). ✓

**Placeholder scan:** код приведён во всех шагах; verbatim-блоки указывают точный committed-источник (`preview/snake2-preview.html`) — это конкретная ссылка, не «TODO». ✓

**Type/имя-consistency:** `samplePerimeter/cumulative/waveK/buildPath` определены в Task 2 и вызываются с теми же сигнатурами в Task 3. `window.Snake.refresh()` объявлен (Task 3) и используется (Tasks 3 проверка, авто через observer). Классы-якоря (`.quiz-opt/.tmode/.topt/.tnext/.complete-btn/.play/.yt-facade`) сохранены и совпадают с делегацией в `app.js`. ✓
