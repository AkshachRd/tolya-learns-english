# Quiz Explanations + Completion Button Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add reveal-on-demand explanations for each wrong quiz option (the learner thinks first, then taps to see why it's wrong) and replace the lesson-done checkbox with a prominent button that fires a confetti celebration.

**Architecture:** Quiz explanations are authored into `content/curriculum.json` (`explanations` object per quiz), enforced by the `tools/curriculum.py` validator, and rendered by `assets/js/app.js` (`renderLesson` + the delegated click handler). The completion button and a dependency-free JS/CSS confetti burst also live in `app.js`/`styles.css`. Content is regenerated into `assets/js/data.js`; the Anki deck is unaffected.

**Tech Stack:** vanilla HTML/CSS/JS (no build), Python `pytest` for the validator, `python -m http.server` + preview tooling for browser smoke.

---

## File Structure

- `content/curriculum.json` — add `explanations` to every `quiz` item (Tasks 1–2).
- `assets/js/data.js` — regenerated from curriculum (Tasks 1–2).
- `tools/curriculum.py` — new validation rule (Task 3).
- `tests/python/test_curriculum.py` + `tests/python/fixtures/minimal_valid.json` — validator tests + fixture (Task 3).
- `assets/js/app.js` — quiz reveal flow, completion button, `spawnConfetti` (Task 4).
- `assets/css/styles.css` — `.quiz-why`, `.quiz-exp`, `.quiz-ok-tag`, `.complete-wrap`, `.complete-btn`, `.confetti-piece` (Task 4).

**Quiz `explanations` schema:** an object on each `quiz` item, keys are stringified option indices, values are non-empty Russian strings. There MUST be an entry for every option index except `answer` (the correct option has no explanation). Example:

```json
{ "prompt": "Как сказать «Меня зовут Толя»?",
  "options": ["My name is Tolya.", "I name Tolya.", "Me Tolya."],
  "answer": 0,
  "explanations": {
    "1": "«name» здесь стоит как глагол, но нужна конструкция с «to be»: My name IS Tolya.",
    "2": "Пропущен глагол «to be» — без него фразы нет: My name IS Tolya или I AM Tolya." } }
```

**Commit convention (project rule):** Russian, short title + short body, no artificial line breaks inside a sentence, end with `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.

---

## Task 1: Author quiz explanations — Weeks 1–2

**Files:**
- Modify: `content/curriculum.json`
- Modify (generated): `assets/js/data.js`

Author `explanations` for every quiz in weeks 1 and 2 (lessons `1-1`..`1-4`, `2-1`..`2-4`). The validator is NOT yet strict (Task 3), so partial content stays valid during this task.

- [ ] **Step 1: Add `explanations` to each quiz in weeks 1–2.** For every `quiz` item under `weeks[0]` and `weeks[1]`, add an `explanations` object with one entry per WRONG option index (every index except `answer`). Each value is a concise Russian explanation of why THAT specific English option is wrong (grammar, meaning, or wrong tense). Follow the schema/example in the File Structure section. Quality bar:
  - Address the specific mistake in that option (e.g. «пропущен глагол to be», «это Present Continuous, а нужно Simple», «“dive” значит “нырять”, а не “плавать”»).
  - Correct, natural Russian; reference the correct English form where helpful.
  - Short (1–2 sentences). Do not add an entry for the `answer` index.

- [ ] **Step 2: Validate and check completeness.** Run:

```bash
python -c "import json; d=json.load(open('content/curriculum.json',encoding='utf-8')); from tools.curriculum import validate_curriculum; print(validate_curriculum(d))"
```
Expected: `True`. Then verify every weeks-1–2 quiz is fully covered:

```bash
python -c "import json; d=json.load(open('content/curriculum.json',encoding='utf-8'));
miss=[(l['id'],qi,oi) for w in d['weeks'][:2] for l in w['lessons'] for qi,q in enumerate(l['quiz']) for oi in range(len(q['options'])) if oi!=q['answer'] and not (q.get('explanations',{}).get(str(oi)) or '').strip()];
print('missing:', miss); assert not miss"
```
Expected: `missing: []` and no assertion error.

- [ ] **Step 3: Regenerate site data**

Run: `python -m tools.gen_data_js`
Expected: `assets/js/data.js` rewritten (still starts with `window.DATA = `).

- [ ] **Step 4: Run the suite**

Run: `python -m pytest -q`
Expected: all pass (the strict rule is not added yet, so existing real-content validation still passes).

- [ ] **Step 5: Commit**

```bash
git add content/curriculum.json assets/js/data.js
git commit -m "Пояснения к неверным ответам: недели 1-2"
```

---

## Task 2: Author quiz explanations — Weeks 3–4

**Files:**
- Modify: `content/curriculum.json`
- Modify (generated): `assets/js/data.js`

- [ ] **Step 1: Add `explanations` to each quiz in weeks 3–4** (lessons `3-1`..`3-4`, `4-1`..`4-4`), same schema and quality bar as Task 1. For week-4 quizzes that test Present Simple vs Present Continuous, make the explanation point at the tense cue explicitly (e.g. «здесь действие сейчас → нужен Present Continuous: I'm reading»).

- [ ] **Step 2: Validate and check completeness (whole file).** Run:

```bash
python -c "import json; d=json.load(open('content/curriculum.json',encoding='utf-8')); from tools.curriculum import validate_curriculum; print(validate_curriculum(d))"
```
Expected: `True`. Then check ALL quizzes (all 4 weeks) are now covered:

```bash
python -c "import json; d=json.load(open('content/curriculum.json',encoding='utf-8'));
miss=[(l['id'],qi,oi) for w in d['weeks'] for l in w['lessons'] for qi,q in enumerate(l['quiz']) for oi in range(len(q['options'])) if oi!=q['answer'] and not (q.get('explanations',{}).get(str(oi)) or '').strip()];
print('missing:', miss); assert not miss"
```
Expected: `missing: []`.

- [ ] **Step 3: Regenerate data + run suite**

Run: `python -m tools.gen_data_js` then `python -m pytest -q` (all pass).

- [ ] **Step 4: Commit**

```bash
git add content/curriculum.json assets/js/data.js
git commit -m "Пояснения к неверным ответам: недели 3-4"
```

---

## Task 3: Validator rule for explanations (TDD)

**Files:**
- Modify: `tools/curriculum.py`
- Modify: `tests/python/test_curriculum.py`
- Modify: `tests/python/fixtures/minimal_valid.json`

- [ ] **Step 1: Update the fixture so it stays valid under the new rule.** In `tests/python/fixtures/minimal_valid.json`, add an `explanations` object to EVERY `quiz` item, covering each option index except `answer`. For the `1-1` quiz `{"prompt":"Как сказать «Привет»?","options":["Hi!","Bye!"],"answer":0}` add `"explanations": {"1": "Bye! значит «пока», а не «привет»."}`. For each stub-week quiz `{"options":["a","b"],"answer":0}` add `"explanations": {"1": "вариант b неверный"}`; for `answer:1` quizzes add `"explanations": {"0": "вариант a неверный"}`. (Match each quiz's actual wrong index.)

- [ ] **Step 2: Write failing tests** — append to `tests/python/test_curriculum.py`:

```python
def test_quiz_missing_explanations_fails():
    data = load_fix()
    data["weeks"][0]["lessons"][0]["quiz"][0].pop("explanations", None)
    with pytest.raises(ValueError, match="explanation"):
        validate_curriculum(data)


def test_quiz_empty_explanation_for_wrong_option_fails():
    data = load_fix()
    q = data["weeks"][0]["lessons"][0]["quiz"][0]
    wrong = next(i for i in range(len(q["options"])) if i != q["answer"])
    q["explanations"] = {str(wrong): "   "}
    with pytest.raises(ValueError, match="explanation"):
        validate_curriculum(data)


def test_quiz_with_full_explanations_passes():
    assert validate_curriculum(load_fix()) is True
```

- [ ] **Step 3: Run tests to verify the first two fail**

Run: `python -m pytest tests/python/test_curriculum.py -k explanation -v`
Expected: `test_quiz_missing_explanations_fails` and `test_quiz_empty_explanation_for_wrong_option_fails` FAIL (no rule yet); `test_quiz_with_full_explanations_passes` passes.

- [ ] **Step 4: Add the rule in `tools/curriculum.py`** — inside the `for q in lesson["quiz"]:` loop, after the existing `answer` range check, add:

```python
                exps = q.get("explanations", {})
                _require(isinstance(exps, dict), f"lesson {lesson['id']} quiz needs an explanations object")
                for oi in range(len(q["options"])):
                    if oi == q["answer"]:
                        continue
                    val = exps.get(str(oi))
                    _require(isinstance(val, str) and val.strip(),
                             f"lesson {lesson['id']} quiz needs explanation for wrong option {oi}")
```

- [ ] **Step 5: Run tests to verify all pass**

Run: `python -m pytest -q`
Expected: all pass (the real `content/curriculum.json` now satisfies the rule because Tasks 1–2 added all explanations). Report the count.

- [ ] **Step 6: Commit**

```bash
git add tools/curriculum.py tests/python/test_curriculum.py tests/python/fixtures/minimal_valid.json
git commit -m "Валидатор: пояснения обязательны для всех неверных вариантов (TDD)"
```

---

## Task 4: Frontend — reveal flow, completion button, confetti

**Files:**
- Modify: `assets/js/app.js`
- Modify: `assets/css/styles.css`

- [ ] **Step 1: Replace the done-checkbox markup with a completion button.** In `assets/js/app.js`, add a `completeBtn` helper just before `renderLesson` (next to `navBtns`):

```javascript
  function completeBtn(id, isDone) {
    return '<div class="complete-wrap"><button type="button" class="complete-btn' + (isDone ? " done" : "") +
      '" data-id="' + id + '"><span class="cb-label">' +
      (isDone ? "Урок пройден!" : "Отметить урок пройденным") + "</span></button></div>";
  }
```

Then in `renderLesson`, replace the done-label line:

```javascript
      '<label class="done"><input type="checkbox" class="done-cb" data-id="' + l.id + '"' +
      (done.indexOf(l.id) !== -1 ? " checked" : "") + "> Урок пройден (can-do выполнено)</label>" +
```

with:

```javascript
      completeBtn(l.id, done.indexOf(l.id) !== -1) +
```

- [ ] **Step 2: Add the confetti helper** — add this function in `app.js` (e.g. right after `completeBtn`):

```javascript
  function spawnConfetti(host) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var colors = ["#7F77DD", "#1D9E75", "#D85A30", "#EF9F27", "#D4537E"];
    for (var i = 0; i < 30; i++) {
      var p = document.createElement("span");
      p.className = "confetti-piece";
      var ang = Math.random() * Math.PI * 2, dist = 55 + Math.random() * 75;
      p.style.setProperty("--dx", Math.round(Math.cos(ang) * dist) + "px");
      p.style.setProperty("--dy", Math.round(Math.sin(ang) * dist + 45) + "px");
      p.style.setProperty("--rot", Math.round(Math.random() * 540 - 270) + "deg");
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.round(Math.random() * 60) + "ms";
      host.appendChild(p);
      (function (el) { setTimeout(function () { el.remove(); }, 1000); })(p);
    }
  }
```

- [ ] **Step 3: Extend the delegated click handler.** In the `app.addEventListener("click", ...)` body, add two new branches BEFORE the existing `.quiz-opt` branch, and REPLACE the `.quiz-opt` branch with the answered-once + explanation version. The relevant part becomes:

```javascript
    var cbtn = e.target.closest(".complete-btn");
    if (cbtn) {
      var lid = cbtn.getAttribute("data-id");
      var nowDone = !cbtn.classList.contains("done");
      toggleDone(lid, nowDone);
      cbtn.classList.toggle("done", nowDone);
      cbtn.querySelector(".cb-label").textContent = nowDone ? "Урок пройден!" : "Отметить урок пройденным";
      if (nowDone) spawnConfetti(cbtn.parentNode);
      return;
    }
    var why = e.target.closest(".quiz-why");
    if (why) {
      var ex = document.createElement("div");
      ex.className = "quiz-exp";
      ex.textContent = why.getAttribute("data-exp");
      why.replaceWith(ex);
      return;
    }
    var opt = e.target.closest(".quiz-opt");
    if (opt) {
      if (opt.classList.contains("ok") || opt.classList.contains("bad")) return;
      var box = opt.closest(".quiz");
      if (!box) return;
      var li = box.getAttribute("data-lesson"), qi = +box.getAttribute("data-q");
      var lesson = null;
      DATA.weeks.forEach(function (w) { w.lessons.forEach(function (l) { if (l.id === li) lesson = l; }); });
      if (!lesson || !lesson.quiz[qi]) return;
      var oi = +opt.getAttribute("data-i");
      if (L.isQuizCorrect(lesson.quiz[qi], oi)) {
        opt.classList.add("ok");
        opt.insertAdjacentHTML("beforeend", ' <span class="quiz-ok-tag">верно</span>');
        return;
      }
      opt.classList.add("bad");
      var exp = (lesson.quiz[qi].explanations || {})[String(oi)];
      if (exp) {
        var why2 = document.createElement("button");
        why2.type = "button";
        why2.className = "quiz-why";
        why2.setAttribute("data-exp", exp);
        why2.textContent = "почему неверно?";
        opt.after(why2);
      }
      return;
    }
```

Also DELETE the now-unused done-checkbox handling: remove the `app.addEventListener("change", ...)` block that toggles `.done-cb` (the checkbox no longer exists). Confirm `toggleDone` is still defined (it is reused by the completion button).

- [ ] **Step 4: Add CSS** — append to `assets/css/styles.css`:

```css
.quiz-ok-tag { color:var(--ok); font-weight:500; }
.quiz-why { display:inline-block; margin:.1rem 0 .5rem; padding:.35rem .65rem; border:1px solid var(--line); border-radius:10px; background:#fff; color:var(--muted); cursor:pointer; font-size:.9rem; }
.quiz-why:hover { background:#f7f7f7; }
.quiz-exp { margin:.1rem 0 .6rem; padding:.55rem .7rem; border:1px solid var(--bad); border-radius:10px; background:#fdeaea; color:var(--bad); font-size:.95rem; line-height:1.5; }
.complete-wrap { position:relative; display:flex; justify-content:center; margin-top:1.5rem; }
.complete-btn { display:inline-flex; align-items:center; gap:8px; padding:.7rem 1.2rem; border:0; border-radius:12px; background:var(--accent); color:#fff; font-size:1rem; font-weight:500; cursor:pointer; transition:transform .12s; }
.complete-btn:active { transform:scale(.97); }
.complete-btn.done { background:#eaf7ee; color:var(--ok); border:1px solid var(--ok); }
.confetti-piece { position:absolute; top:6px; left:50%; width:8px; height:8px; border-radius:2px; pointer-events:none; animation:confettiFly .9s ease-out forwards; }
@keyframes confettiFly { to { transform:translate(var(--dx), var(--dy)) rotate(var(--rot)); opacity:0; } }
```

- [ ] **Step 5: Syntax + node tests**

Run: `node --check assets/js/app.js` (OK) and `node --test tests/js` (`# pass 10`).

- [ ] **Step 6: Browser smoke** — `python -m http.server 8123`, open `http://localhost:8123/lesson.html#1-1`:
  - Click a wrong quiz option → it turns red and a «почему неверно?» button appears under it; click the button → it is replaced by the red explanation block with the authored text. Click the correct option → green «верно».
  - Click «Отметить урок пройденным» → confetti bursts and the button turns into the green «Урок пройден!». Return to `index.html` → that lesson shows ✓ and progress rose. Back on the lesson, click the button again → it reverts to «Отметить урок пройденным» (no confetti).
  - No console errors.

- [ ] **Step 7: Commit**

```bash
git add assets/js/app.js assets/css/styles.css
git commit -m "Квиз: пояснение по кнопке + кнопка завершения с конфетти"
```

---

## Task 5: Verification

**Files:** none (verification; `data.js` sync check)

- [ ] **Step 1: Suites** — `python -m pytest -q` (all pass) and `node --test tests/js` (`# pass 10`).

- [ ] **Step 2: data.js in sync** — `python -m tools.gen_data_js` then `git status --porcelain assets/js/data.js`. Expected: no change (data.js already reflects the explanations). If it shows modified, commit the refreshed file.

- [ ] **Step 3: End-to-end browser smoke** — `python -m http.server 8123`, walk several lessons (`#2-1`, `#3-2`, `#4-3`):
  - Each quiz: wrong option → reveal button → correct, sensible explanation; correct option → «верно».
  - Completion button celebrates with confetti, toggles off cleanly, and syncs the ✓ on the Program page.
  - Emulate reduced motion (DevTools rendering → "prefers-reduced-motion: reduce", or set it in OS): the completion button still toggles state but NO confetti spawns.
  - No console errors; the 3-item nav and lesson navigation still work.

- [ ] **Step 4: Final report** — confirm pytest + node counts, data.js in sync, the smoke checklist verified (including reduced-motion), and that every quiz has explanations (the validator guarantees it).

---

## Self-Review (completed by plan author)

- **Spec coverage:** Reveal flow (§3 behavior) → Task 4 Step 3 (why-button + explanation, answered-once). Schema/`explanations` (§3 data) → schema block + Tasks 1–2 (content) + Task 3 (validator). Content scope ~70–100 across 48 quizzes (§3 content) → Tasks 1–2. Completion button + confetti + reduced-motion (§4) → Task 4 Steps 1–4. Validator rule (§6) → Task 3. Testing (§6) → Task 3 (pytest) + Tasks 4–5 (browser smoke incl. reduced-motion). Graceful no-explanation fallback (§7) → Task 4 Step 3 (`if (exp)` guard). data.js regen / deck untouched (§6) → Tasks 1,2,5. All spec sections map to a task.
- **Placeholder scan:** No TBD/TODO; full code for the validator rule, the frontend handler, the confetti helper, and CSS; content tasks give schema + example + a programmatic completeness check (the legitimate "how" for judgement-based content).
- **Type consistency:** `explanations` is an object keyed by stringified index throughout (schema, validator `exps.get(str(oi))`, frontend `(... .explanations || {})[String(oi)]`). `completeBtn(id, isDone)`, `spawnConfetti(host)`, `.complete-btn`/`.cb-label`/`.quiz-why`/`data-exp`/`.quiz-exp`/`.quiz-ok-tag` names are consistent between Task 4's JS and CSS. The removed `.done-cb` change handler is replaced by the `.complete-btn` click branch; `toggleDone`/`loadDone` are reused unchanged.
