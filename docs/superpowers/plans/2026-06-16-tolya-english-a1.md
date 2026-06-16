# Tolya English A1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a no-build static-site English textbook that takes Tolya (A0, Russian L1) to A1 in ~1 month using Communicative Language Teaching, plus a custom Languages-on-Fire-style Anki deck.

**Architecture:** All content lives in one source of truth, `content/curriculum.json`. Python tooling validates it, generates the browser data file `assets/js/data.js` (`window.DATA = {...}`, classic script so it works over `file://`), and builds the Anki `.apkg` with `genanki` + `edge-tts`. The site is plain HTML/CSS/JS with no build step: pure logic lives in a UMD-style `assets/js/logic.js` (exposes `window.Logic` in the browser and `module.exports` in Node) so it is unit-tested with `node --test` without a bundler; DOM wiring lives in `assets/js/app.js`.

**Tech Stack:** HTML/CSS/vanilla JS (no framework, no build), Web Speech API, `youtube-nocookie.com` embeds, Python 3 + `genanki` + `edge-tts`, `pytest`, Node `node:test`, `python -m http.server` for local serving.

---

## File Structure

- `content/curriculum.json` — single source of truth (meta, weeks, lessons, phrases, grammarTopics, decks, ankiGuide).
- `tools/curriculum.py` — `load_curriculum()` + `validate_curriculum()`.
- `tools/gen_data_js.py` — `render_data_js()`; writes `assets/js/data.js`.
- `tools/check_links.py` — `extract_urls()` + `check_url()` + CLI.
- `tools/__init__.py` — makes `tools` importable in tests.
- `deck/build_deck.py` — genanki model, `audio_filename()`, `phrase_to_note()`, `week_deck()`, `synthesize()`, `build()`.
- `deck/requirements.txt` — `genanki`, `edge-tts`.
- `assets/js/data.js` — generated (`window.DATA = ...`). Committed.
- `assets/js/logic.js` — pure, testable functions (UMD).
- `assets/js/app.js` — DOM wiring (progress, audio, quiz, embeds).
- `assets/css/styles.css` — shared styles + nav.
- `index.html`, `lessons.html`, `grammar.html`, `anki.html`, `decks.html` — pages.
- `tests/python/` — pytest tests. `tests/js/` — node:test tests.
- `dist/tolya_a1.apkg` — built deck (committed).
- `README.md` — how to open/deploy/rebuild.

**Conventions for every commit message (per project rules):** Russian, short title, short body, no artificial line breaks inside a sentence, end with `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.

---

## Phase 0 — Scaffolding & validation tooling

### Task 1: Repo scaffolding

**Files:**
- Create: `.gitignore`
- Create: `tools/__init__.py` (empty)
- Create: `deck/requirements.txt`
- Create: `README.md`

- [ ] **Step 1: Create `.gitignore`**

```
__pycache__/
*.pyc
.pytest_cache/
deck/media/
.DS_Store
node_modules/
```

- [ ] **Step 2: Create empty `tools/__init__.py`**

(Empty file — makes `from tools.curriculum import ...` work in tests.)

- [ ] **Step 3: Create `deck/requirements.txt`**

```
genanki==0.13.1
edge-tts==6.1.12
```

- [ ] **Step 4: Create `README.md` skeleton**

```markdown
# Толя учит английский (0 → A1 за месяц)

Интерактивный учебник для подготовки к A1 по коммуникативной методике (CLT).

## Как открыть
Открой `index.html` в браузере (работает и локально, и на GitHub Pages).

## Как пересобрать колоду и данные сайта
```bash
pip install -r deck/requirements.txt
python deck/build_deck.py
```
Это создаёт `dist/tolya_a1.apkg` и пересобирает `assets/js/data.js` из `content/curriculum.json`.

## Тесты
```bash
pytest
node --test tests/js
```
```

- [ ] **Step 5: Commit**

```bash
git add .gitignore tools/__init__.py deck/requirements.txt README.md
git commit -m "Каркас проекта: структура папок и README"
```

---

### Task 2: Curriculum loader + validator (TDD)

**Files:**
- Create: `tools/curriculum.py`
- Test: `tests/python/test_curriculum.py`
- Create: `tests/python/__init__.py` (empty)
- Create: `tests/python/fixtures/minimal_valid.json`

- [ ] **Step 1: Create a minimal valid fixture `tests/python/fixtures/minimal_valid.json`**

```json
{
  "meta": { "title": "Толя · A1", "targetLevel": "A1", "weeks": 4 },
  "dailyRoutine": { "ankiMin": 25, "lessonMin": 25, "speakMin": 10 },
  "grammarTopics": [
    { "id": "to-be", "title": "Глагол to be", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 1 }
  ],
  "phrases": [
    { "id": "p001", "week": 1, "ru": "Привет!", "en": "Hi!", "example": "Hi! How are you?" }
  ],
  "weeks": [
    { "id": 1, "title": "Я и знакомство", "canDo": "Могу представиться",
      "lessons": [
        { "id": "1-1", "title": "Привет", "canDo": "Могу поздороваться",
          "intro": { "dialogue": [ { "en": "Hi!", "ru": "Привет!" } ] },
          "phraseIds": ["p001"],
          "grammar": { "topicId": "to-be", "note": "Заметь I'm в фразах" },
          "speakingTask": { "title": "Знакомство", "context": "...", "you": ["Hi!"], "tolya": ["Hi!"] },
          "quiz": [ { "prompt": "Как сказать «Привет»?", "options": ["Hi!", "Bye!"], "answer": 0 } ]
        }
      ]
    },
    { "id": 2, "title": "Моя жизнь", "canDo": "...", "lessons": [
        { "id": "2-1", "title": "Семья", "canDo": "...",
          "intro": { "dialogue": [ { "en": "This is my mum.", "ru": "Это моя мама." } ] },
          "phraseIds": ["p001"],
          "grammar": { "topicId": "to-be", "note": "..." },
          "speakingTask": { "title": "Семья", "context": "...", "you": ["..."], "tolya": ["..."] },
          "quiz": [ { "prompt": "...", "options": ["a", "b"], "answer": 1 } ] } ] },
    { "id": 3, "title": "Еда и город", "canDo": "...", "lessons": [
        { "id": "3-1", "title": "Кафе", "canDo": "...",
          "intro": { "dialogue": [ { "en": "A coffee, please.", "ru": "Кофе, пожалуйста." } ] },
          "phraseIds": ["p001"],
          "grammar": { "topicId": "to-be", "note": "..." },
          "speakingTask": { "title": "Кафе", "context": "...", "you": ["..."], "tolya": ["..."] },
          "quiz": [ { "prompt": "...", "options": ["a", "b"], "answer": 0 } ] } ] },
    { "id": 4, "title": "Планы", "canDo": "...", "lessons": [
        { "id": "4-1", "title": "Хобби", "canDo": "...",
          "intro": { "dialogue": [ { "en": "I like music.", "ru": "Я люблю музыку." } ] },
          "phraseIds": ["p001"],
          "grammar": { "topicId": "to-be", "note": "..." },
          "speakingTask": { "title": "Выходные", "context": "...", "you": ["..."], "tolya": ["..."] },
          "quiz": [ { "prompt": "...", "options": ["a", "b"], "answer": 1 } ] } ] }
  ],
  "decks": {
    "custom": { "file": "dist/tolya_a1.apkg", "title": "Толя · A1", "desc": "Костяк месяца" },
    "recommended": [
      { "title": "Refold 1000 Words in English", "url": "https://ankiweb.net/shared/info/1296580445", "note": "en-en, позже" }
    ]
  },
  "ankiGuide": { "videoId": "dummy", "videoUrl": "https://www.youtube.com/watch?v=dummy", "steps": ["Скачать Anki", "Импортировать колоду"] }
}
```

- [ ] **Step 2: Write the failing test `tests/python/test_curriculum.py`**

```python
import json
import pathlib
import pytest
from tools.curriculum import load_curriculum, validate_curriculum

FIX = pathlib.Path(__file__).parent / "fixtures" / "minimal_valid.json"


def load_fix():
    return json.loads(FIX.read_text(encoding="utf-8"))


def test_minimal_fixture_is_valid():
    assert validate_curriculum(load_fix()) is True


def test_load_curriculum_reads_file():
    data = load_curriculum(str(FIX))
    assert data["meta"]["targetLevel"] == "A1"


def test_missing_top_level_key_fails():
    data = load_fix()
    del data["phrases"]
    with pytest.raises(ValueError, match="phrases"):
        validate_curriculum(data)


def test_weeks_count_must_match_meta():
    data = load_fix()
    data["weeks"] = data["weeks"][:3]
    with pytest.raises(ValueError, match="weeks"):
        validate_curriculum(data)


def test_lesson_phraseid_must_exist():
    data = load_fix()
    data["weeks"][0]["lessons"][0]["phraseIds"] = ["does-not-exist"]
    with pytest.raises(ValueError, match="does-not-exist"):
        validate_curriculum(data)


def test_lesson_grammar_topicid_must_exist():
    data = load_fix()
    data["weeks"][0]["lessons"][0]["grammar"]["topicId"] = "nope"
    with pytest.raises(ValueError, match="nope"):
        validate_curriculum(data)


def test_quiz_answer_index_in_range():
    data = load_fix()
    data["weeks"][0]["lessons"][0]["quiz"][0]["answer"] = 9
    with pytest.raises(ValueError, match="answer"):
        validate_curriculum(data)


def test_duplicate_phrase_id_fails():
    data = load_fix()
    data["phrases"].append({"id": "p001", "week": 1, "ru": "x", "en": "y"})
    with pytest.raises(ValueError, match="duplicate"):
        validate_curriculum(data)
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pytest tests/python/test_curriculum.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'tools.curriculum'`.

- [ ] **Step 4: Implement `tools/curriculum.py`**

```python
"""Загрузка и проверка единого источника правды content/curriculum.json."""
import json

TOP_LEVEL_KEYS = ["meta", "dailyRoutine", "weeks", "phrases", "grammarTopics", "decks", "ankiGuide"]


def load_curriculum(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_curriculum(data):
    for key in TOP_LEVEL_KEYS:
        _require(key in data, f"missing top-level key: {key}")

    _require(data["meta"].get("targetLevel") == "A1", "meta.targetLevel must be A1")
    weeks = data["weeks"]
    _require(data["meta"].get("weeks") == len(weeks), "meta.weeks must equal number of weeks")
    _require(len(weeks) == 4, "there must be exactly 4 weeks")

    topic_ids = set()
    for t in data["grammarTopics"]:
        for k in ("id", "title", "videoId", "videoUrl", "week"):
            _require(k in t, f"grammar topic missing {k}")
        _require(t["id"] not in topic_ids, f"duplicate grammar topic id: {t['id']}")
        topic_ids.add(t["id"])

    phrase_ids = set()
    for p in data["phrases"]:
        for k in ("id", "week", "ru", "en"):
            _require(k in p, f"phrase missing {k}")
        _require(p["id"] not in phrase_ids, f"duplicate phrase id: {p['id']}")
        _require(p["week"] in (1, 2, 3, 4), f"phrase {p['id']} has bad week")
        phrase_ids.add(p["id"])

    for w in weeks:
        for k in ("id", "title", "canDo", "lessons"):
            _require(k in w, f"week missing {k}")
        _require(3 <= len(w["lessons"]) <= 5, f"week {w['id']} must have 3..5 lessons")
        for lesson in w["lessons"]:
            for k in ("id", "title", "canDo", "intro", "phraseIds", "grammar", "speakingTask", "quiz"):
                _require(k in lesson, f"lesson {lesson.get('id')} missing {k}")
            _require(len(lesson["intro"].get("dialogue", [])) >= 1, f"lesson {lesson['id']} needs dialogue")
            for line in lesson["intro"]["dialogue"]:
                _require("en" in line and "ru" in line, f"lesson {lesson['id']} dialogue line needs en+ru")
            _require(len(lesson["phraseIds"]) >= 1, f"lesson {lesson['id']} needs phraseIds")
            for pid in lesson["phraseIds"]:
                _require(pid in phrase_ids, f"lesson {lesson['id']} references missing phrase: {pid}")
            g = lesson["grammar"]
            _require("note" in g, f"lesson {lesson['id']} grammar needs note")
            _require(g.get("topicId") in topic_ids, f"lesson {lesson['id']} grammar.topicId missing: {g.get('topicId')}")
            st = lesson["speakingTask"]
            for k in ("title", "context", "you", "tolya"):
                _require(k in st, f"lesson {lesson['id']} speakingTask missing {k}")
            _require(len(st["you"]) >= 1 and len(st["tolya"]) >= 1, f"lesson {lesson['id']} speakingTask needs prompts")
            _require(len(lesson["quiz"]) >= 1, f"lesson {lesson['id']} needs quiz")
            for q in lesson["quiz"]:
                _require("prompt" in q and len(q.get("options", [])) >= 2, f"lesson {lesson['id']} quiz needs prompt+options")
                _require(isinstance(q.get("answer"), int) and 0 <= q["answer"] < len(q["options"]),
                         f"lesson {lesson['id']} quiz answer out of range")

    decks = data["decks"]
    for k in ("file", "title", "desc"):
        _require(k in decks.get("custom", {}), f"decks.custom missing {k}")
    for d in decks.get("recommended", []):
        for k in ("title", "url", "note"):
            _require(k in d, f"recommended deck missing {k}")

    ag = data["ankiGuide"]
    for k in ("videoId", "videoUrl", "steps"):
        _require(k in ag, f"ankiGuide missing {k}")
    _require(len(ag["steps"]) >= 1, "ankiGuide needs steps")

    return True
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pytest tests/python/test_curriculum.py -v`
Expected: PASS (8 passed).

- [ ] **Step 6: Commit**

```bash
git add tools/curriculum.py tests/python
git commit -m "Валидатор curriculum.json: проверка целостности данных"
```

---

## Phase 1 — Content foundation (Week 1)

### Task 3: Author `content/curriculum.json` skeleton + Week 1

**Files:**
- Create: `content/curriculum.json`
- Test: `tests/python/test_real_content.py`

This task fills `meta`, `dailyRoutine`, `grammarTopics` (all A1 topics from the spec), `decks`, `ankiGuide`, the full `phrases` list for Week 1, and all Week-1 lessons. Weeks 2–4 are added later (Tasks 16–18); for now they may contain a single placeholder lesson so the structure validates, but Week 1 must be complete real content.

- [ ] **Step 1: Write the worked-example content** using this exact schema. Below is a complete Week-1 lesson and sample phrases — author the rest of Week 1 the same way (target Week 1: 4 lessons, ~80 phrases). Grammar videos: leave each `videoUrl` pointing at the verified umbrella video `https://www.youtube.com/watch?v=0RHucGBZOxM` for now; per-topic links are swapped in and verified in Task 15.

```json
{
  "meta": { "title": "Толя · Английский A1", "targetLevel": "A1", "weeks": 4 },
  "dailyRoutine": { "ankiMin": 25, "lessonMin": 25, "speakMin": 10 },
  "grammarTopics": [
    { "id": "to-be", "title": "Глагол to be и местоимения", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 1 },
    { "id": "articles", "title": "Артикли a / an", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 1 },
    { "id": "have-got", "title": "have got и притяжательные", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 2 },
    { "id": "present-simple", "title": "Present Simple", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 2 },
    { "id": "there-is-are", "title": "there is / there are", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 3 },
    { "id": "would-like", "title": "would like / can I have", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 3 },
    { "id": "like-ing", "title": "like + -ing и can (умение)", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 4 },
    { "id": "present-continuous", "title": "Present Continuous и going to", "videoId": "0RHucGBZOxM", "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM", "week": 4 }
  ],
  "phrases": [
    { "id": "w1-001", "week": 1, "ru": "Привет!", "en": "Hi!", "example": "Hi! How are you?" },
    { "id": "w1-002", "week": 1, "ru": "Меня зовут Толя.", "en": "My name is Tolya.", "example": "Hello, my name is Tolya." },
    { "id": "w1-003", "week": 1, "ru": "Я из России.", "en": "I'm from Russia.", "example": "Nice to meet you. I'm from Russia." }
  ],
  "weeks": [
    {
      "id": 1, "title": "Я и знакомство",
      "canDo": "Могу представиться и расспросить нового человека",
      "lessons": [
        {
          "id": "1-1", "title": "Привет и знакомство",
          "canDo": "Могу поздороваться и назвать своё имя",
          "intro": { "dialogue": [
            { "en": "Hi! I'm Anna. What's your name?", "ru": "Привет! Я Анна. Как тебя зовут?" },
            { "en": "Hello! My name is Tolya.", "ru": "Здравствуй! Меня зовут Толя." }
          ] },
          "phraseIds": ["w1-001", "w1-002", "w1-003"],
          "grammar": { "topicId": "to-be", "note": "Заметь I'm, you are, what's в фразах — это формы глагола to be." },
          "speakingTask": {
            "title": "Знакомство на вечеринке",
            "context": "Ты (девушка) играешь нового человека на вечеринке. Толя подходит знакомиться.",
            "you": ["Hi! What's your name?", "Where are you from?", "Nice to meet you!"],
            "tolya": ["Hi! My name is Tolya.", "I'm from Russia. And you?", "Nice to meet you too!"]
          },
          "quiz": [
            { "prompt": "Как сказать «Меня зовут Толя»?", "options": ["My name is Tolya.", "I name Tolya.", "Me Tolya."], "answer": 0 },
            { "prompt": "Выбери приветствие:", "options": ["Bye!", "Hi!", "Thanks!"], "answer": 1 }
          ]
        }
      ]
    },
    { "id": 2, "title": "Моя жизнь", "canDo": "Могу рассказать о семье и своём дне", "lessons": [
      { "id": "2-1", "title": "Заглушка", "canDo": "...", "intro": { "dialogue": [ { "en": "...", "ru": "..." } ] },
        "phraseIds": ["w1-001"], "grammar": { "topicId": "have-got", "note": "..." },
        "speakingTask": { "title": "...", "context": "...", "you": ["..."], "tolya": ["..."] },
        "quiz": [ { "prompt": "...", "options": ["a", "b"], "answer": 0 } ] } ] },
    { "id": 3, "title": "Еда и город", "canDo": "Могу заказать еду и сделать покупку", "lessons": [
      { "id": "3-1", "title": "Заглушка", "canDo": "...", "intro": { "dialogue": [ { "en": "...", "ru": "..." } ] },
        "phraseIds": ["w1-001"], "grammar": { "topicId": "there-is-are", "note": "..." },
        "speakingTask": { "title": "...", "context": "...", "you": ["..."], "tolya": ["..."] },
        "quiz": [ { "prompt": "...", "options": ["a", "b"], "answer": 0 } ] } ] },
    { "id": 4, "title": "Планы и предпочтения", "canDo": "Могу говорить о том, что люблю, и договариваться о встрече", "lessons": [
      { "id": "4-1", "title": "Заглушка", "canDo": "...", "intro": { "dialogue": [ { "en": "...", "ru": "..." } ] },
        "phraseIds": ["w1-001"], "grammar": { "topicId": "like-ing", "note": "..." },
        "speakingTask": { "title": "...", "context": "...", "you": ["..."], "tolya": ["..."] },
        "quiz": [ { "prompt": "...", "options": ["a", "b"], "answer": 0 } ] } ] }
  ],
  "decks": {
    "custom": { "file": "dist/tolya_a1.apkg", "title": "Толя · Английский A1", "desc": "Кастомный костяк месяца: RU→EN recall + звук, темы совпадают с уроками." },
    "recommended": [
      { "title": "Refold 1000 Words in English", "url": "https://ankiweb.net/shared/info/1296580445", "note": "Картинки + аудио, карточки en-en. Подключать позже, как иммерсию." },
      { "title": "4000 Essential English Words", "url": "https://ankiweb.net/shared/info/1104981491", "note": "Для уровня A2+." }
    ]
  },
  "ankiGuide": {
    "videoId": "0RHucGBZOxM",
    "videoUrl": "https://www.youtube.com/watch?v=0RHucGBZOxM",
    "steps": [
      "Скачай Anki Desktop с apps.ankiweb.net и установи.",
      "Скачай нашу колоду tolya_a1.apkg со вкладки «Колоды».",
      "В Anki: File → Import → выбери tolya_a1.apkg.",
      "Открой саб-колоду «Неделя 1» и нажми «Учить».",
      "Каждый день: сначала повторения, потом новые карточки. Не копи долги."
    ]
  }
}
```

- [ ] **Step 2: Author the rest of Week 1.** Add ~80 Week-1 phrases (`w1-xxx`) covering greetings, introductions, jobs, countries, numbers 0–20, and 3 more lessons (`1-2`, `1-3`, `1-4`) following the `1-1` shape. Each lesson references real `phraseIds`. The `ankiGuide.videoId` for Anki gets a real "как работает Anki" video in Task 15.

- [ ] **Step 3: Write a real-content guard test `tests/python/test_real_content.py`**

```python
from tools.curriculum import load_curriculum, validate_curriculum


def test_real_content_validates():
    data = load_curriculum("content/curriculum.json")
    assert validate_curriculum(data) is True


def test_week1_is_authored():
    data = load_curriculum("content/curriculum.json")
    week1 = next(w for w in data["weeks"] if w["id"] == 1)
    assert len(week1["lessons"]) >= 4
    w1_phrases = [p for p in data["phrases"] if p["week"] == 1]
    assert len(w1_phrases) >= 50
```

- [ ] **Step 4: Run the tests**

Run: `pytest tests/python/test_real_content.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add content/curriculum.json tests/python/test_real_content.py
git commit -m "Контент Недели 1 и каркас curriculum.json"
```

---

## Phase 2 — Site data + JS logic

### Task 4: Generate `assets/js/data.js` (TDD)

**Files:**
- Create: `tools/gen_data_js.py`
- Test: `tests/python/test_gen_data_js.py`
- Create (generated): `assets/js/data.js`

- [ ] **Step 1: Write the failing test `tests/python/test_gen_data_js.py`**

```python
import json
from tools.gen_data_js import render_data_js


def test_render_wraps_json_in_window_data():
    data = {"meta": {"targetLevel": "A1"}, "x": [1, 2]}
    out = render_data_js(data)
    assert out.startswith("window.DATA = ")
    assert out.rstrip().endswith(";")


def test_render_roundtrips_payload():
    data = {"meta": {"targetLevel": "A1"}, "ru": "Привет"}
    out = render_data_js(data)
    payload = out[len("window.DATA = "):].rstrip().rstrip(";")
    assert json.loads(payload) == data
    assert "Привет" in out  # ensure_ascii=False keeps Cyrillic readable
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pytest tests/python/test_gen_data_js.py -v`
Expected: FAIL with `ModuleNotFoundError`.

- [ ] **Step 3: Implement `tools/gen_data_js.py`**

```python
"""Генерация assets/js/data.js из curriculum.json (classic script, работает с file://)."""
import json
import sys

from tools.curriculum import load_curriculum, validate_curriculum

OUT_PATH = "assets/js/data.js"


def render_data_js(data):
    return "window.DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"


def write_data_js(curriculum_path="content/curriculum.json", out_path=OUT_PATH):
    data = load_curriculum(curriculum_path)
    validate_curriculum(data)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(render_data_js(data))
    return out_path


if __name__ == "__main__":
    path = write_data_js()
    print(f"wrote {path}", file=sys.stderr)
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pytest tests/python/test_gen_data_js.py -v`
Expected: PASS.

- [ ] **Step 5: Generate the real data file**

Run: `python -m tools.gen_data_js`
Expected: stderr `wrote assets/js/data.js`; file exists and starts with `window.DATA = `.

- [ ] **Step 6: Commit**

```bash
git add tools/gen_data_js.py tests/python/test_gen_data_js.py assets/js/data.js
git commit -m "Генерация data.js из curriculum.json"
```

---

### Task 5: Pure JS logic `assets/js/logic.js` (TDD with node:test)

**Files:**
- Create: `assets/js/logic.js`
- Test: `tests/js/logic.test.js`

- [ ] **Step 1: Write the failing test `tests/js/logic.test.js`**

```javascript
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/js`
Expected: FAIL — cannot find module `logic.js`.

- [ ] **Step 3: Implement `assets/js/logic.js` (UMD: browser `window.Logic` + Node `module.exports`)**

```javascript
(function (root) {
  function progressPercent(completedIds, allIds) {
    if (!allIds.length) return 0;
    var done = allIds.filter(function (id) { return completedIds.indexOf(id) !== -1; }).length;
    return Math.round((done / allIds.length) * 100);
  }

  function orderedLessonIds(data) {
    var ids = [];
    (data.weeks || []).forEach(function (w) {
      (w.lessons || []).forEach(function (l) { ids.push(l.id); });
    });
    return ids;
  }

  function nextLessonId(completedIds, orderedIds) {
    for (var i = 0; i < orderedIds.length; i++) {
      if (completedIds.indexOf(orderedIds[i]) === -1) return orderedIds[i];
    }
    return null;
  }

  function isQuizCorrect(quizItem, choiceIndex) {
    return choiceIndex === quizItem.answer;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function phrasesById(data) {
    var map = {};
    (data.phrases || []).forEach(function (p) { map[p.id] = p; });
    return map;
  }

  function topicById(data) {
    var map = {};
    (data.grammarTopics || []).forEach(function (t) { map[t.id] = t; });
    return map;
  }

  var api = {
    progressPercent: progressPercent,
    orderedLessonIds: orderedLessonIds,
    nextLessonId: nextLessonId,
    isQuizCorrect: isQuizCorrect,
    escapeHtml: escapeHtml,
    phrasesById: phrasesById,
    topicById: topicById
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Logic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test tests/js`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add assets/js/logic.js tests/js/logic.test.js
git commit -m "Чистая JS-логика прогресса, квиза и индексов (UMD, node:test)"
```

---

### Task 6: Shared styles + page shells + nav

**Files:**
- Create: `assets/css/styles.css`
- Create: `index.html`, `lessons.html`, `grammar.html`, `anki.html`, `decks.html`

Each page is a thin shell: shared `<head>`, a `<nav>`, an empty `<main id="app" data-page="...">`, then `<script src="assets/js/data.js">`, `<script src="assets/js/logic.js">`, `<script src="assets/js/app.js">`. `app.js` reads `data-page` and renders. This task verifies via browser smoke (no unit test) — there is no logic here.

- [ ] **Step 1: Create `assets/css/styles.css`**

```css
:root { --bg:#fff; --fg:#1b1b1b; --muted:#666; --line:#e3e3e3; --accent:#c2410c; --ok:#0a7d33; --bad:#b91c1c; }
* { box-sizing: border-box; }
body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color:var(--fg); background:var(--bg); line-height:1.6; }
nav { display:flex; gap:.25rem; flex-wrap:wrap; padding:.75rem 1rem; border-bottom:1px solid var(--line); position:sticky; top:0; background:var(--bg); }
nav a { padding:.4rem .7rem; border-radius:8px; text-decoration:none; color:var(--fg); font-weight:500; }
nav a.active, nav a:hover { background:#f3f3f3; }
main { max-width: 820px; margin:0 auto; padding:1.25rem 1rem 4rem; }
h1 { font-size:1.6rem; } h2 { font-size:1.25rem; margin-top:2rem; }
.card { border:1px solid var(--line); border-radius:12px; padding:1rem; margin:.75rem 0; }
.phrase { display:flex; align-items:center; gap:.6rem; padding:.4rem 0; border-bottom:1px solid var(--line); }
.phrase .en { font-weight:500; } .phrase .ru { color:var(--muted); }
.play { cursor:pointer; border:1px solid var(--line); background:#fafafa; border-radius:50%; width:34px; height:34px; flex:0 0 34px; }
.progress { height:10px; background:#f0f0f0; border-radius:999px; overflow:hidden; }
.progress > i { display:block; height:100%; background:var(--accent); }
.btn { display:inline-block; padding:.55rem .9rem; border-radius:10px; background:var(--accent); color:#fff; text-decoration:none; border:0; cursor:pointer; font-weight:500; }
.quiz-opt { display:block; width:100%; text-align:left; margin:.3rem 0; padding:.5rem .7rem; border:1px solid var(--line); border-radius:10px; background:#fff; cursor:pointer; }
.quiz-opt.ok { border-color:var(--ok); background:#eaf7ee; }
.quiz-opt.bad { border-color:var(--bad); background:#fdeaea; }
.embed { position:relative; padding-top:56.25%; } .embed iframe { position:absolute; inset:0; width:100%; height:100%; border:0; border-radius:12px; }
.speak .you { color:var(--accent); } .speak .tolya { color:var(--fg); }
label.done { display:flex; gap:.5rem; align-items:center; margin-top:1rem; }
```

- [ ] **Step 2: Create the page shell** — use this template for each of the 5 pages, changing only `<title>`, the active nav link, and `data-page`. Example for `lessons.html` (`data-page="lessons"`):

```html
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Уроки · Толя учит английский</title>
<link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
<nav>
  <a href="index.html">Главная</a>
  <a href="lessons.html" class="active">Уроки</a>
  <a href="grammar.html">Грамматика</a>
  <a href="anki.html">Anki</a>
  <a href="decks.html">Колоды</a>
</nav>
<main id="app" data-page="lessons"></main>
<script src="assets/js/data.js"></script>
<script src="assets/js/logic.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
```

`data-page` values: `index.html` → `home`, `lessons.html` → `lessons`, `grammar.html` → `grammar`, `anki.html` → `anki`, `decks.html` → `decks`. The active nav link is the page's own link.

- [ ] **Step 3: Smoke-verify shells load**

Run: `python -m http.server 8000` then open `http://localhost:8000/lessons.html`.
Expected: nav renders; no JS console errors except (temporarily) `app.js` 404 until Task 7. Empty `<main>` is fine.

- [ ] **Step 4: Commit**

```bash
git add assets/css/styles.css index.html lessons.html grammar.html anki.html decks.html
git commit -m "Каркас страниц, общий стиль и навигация"
```

---

### Task 7: DOM wiring `assets/js/app.js`

**Files:**
- Create: `assets/js/app.js`

`app.js` is the only page-aware renderer. It reads `window.DATA`, dispatches on `main[data-page]`, renders HTML via `window.Logic` helpers, and wires interactivity: progress checkboxes (localStorage, try/catch), phrase audio (`speechSynthesis`, feature-detected), quiz feedback, and `youtube-nocookie` embeds with link fallback. Verified by browser smoke (Task 20), not unit tests.

- [ ] **Step 1: Implement `assets/js/app.js`**

```javascript
(function () {
  var DATA = window.DATA, L = window.Logic;
  var app = document.getElementById("app");
  if (!app || !DATA) return;
  var page = app.getAttribute("data-page");

  var STORE_KEY = "tolya_progress_v1";
  function loadDone() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); }
    catch (e) { return []; }
  }
  function saveDone(ids) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(ids)); } catch (e) {}
  }
  function toggleDone(id, on) {
    var ids = loadDone();
    var i = ids.indexOf(id);
    if (on && i === -1) ids.push(id);
    if (!on && i !== -1) ids.splice(i, 1);
    saveDone(ids);
  }

  var canSpeak = "speechSynthesis" in window;
  function speak(text) {
    if (!canSpeak) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  function embed(topic) {
    return '<div class="embed"><iframe loading="lazy" allowfullscreen ' +
      'src="https://www.youtube-nocookie.com/embed/' + L.escapeHtml(topic.videoId) + '"></iframe></div>' +
      '<p><a href="' + L.escapeHtml(topic.videoUrl) + '" target="_blank" rel="noopener">Открыть видео на YouTube</a></p>';
  }

  function phraseRow(p) {
    return '<div class="phrase">' +
      (canSpeak ? '<button class="play" data-say="' + L.escapeHtml(p.en) + '" aria-label="Произнести">▶</button>' : "") +
      '<span><span class="en">' + L.escapeHtml(p.en) + '</span> — <span class="ru">' + L.escapeHtml(p.ru) + '</span></span></div>';
  }

  function renderHome() {
    var ordered = L.orderedLessonIds(DATA), done = loadDone();
    var pct = L.progressPercent(done, ordered);
    var nxt = L.nextLessonId(done, ordered);
    var r = DATA.dailyRoutine;
    app.innerHTML =
      "<h1>" + L.escapeHtml(DATA.meta.title) + "</h1>" +
      '<div class="card"><b>Прогресс: ' + pct + "%</b><div class=\"progress\"><i style=\"width:" + pct + '%"></i></div>' +
      (nxt ? '<p><a class="btn" href="lessons.html#' + nxt + '">Продолжить</a></p>' : "<p>Все уроки пройдены 🎉</p>") + "</div>" +
      '<div class="card"><b>Ежедневный ритм (~1 час)</b><p>Anki ~' + r.ankiMin + " мин → урок ~" + r.lessonMin + " мин → разговор с партнёром ~" + r.speakMin + " мин</p></div>" +
      "<h2>4 недели</h2>" + DATA.weeks.map(function (w) {
        return '<div class="card"><b>Неделя ' + w.id + ". " + L.escapeHtml(w.title) + "</b><p>" + L.escapeHtml(w.canDo) + "</p></div>";
      }).join("");
  }

  function renderLessons() {
    var byPhrase = L.phrasesById(DATA), byTopic = L.topicById(DATA), done = loadDone();
    app.innerHTML = "<h1>Уроки</h1>" + DATA.weeks.map(function (w) {
      return "<h2>Неделя " + w.id + ". " + L.escapeHtml(w.title) + "</h2>" + w.lessons.map(function (l) {
        var topic = byTopic[l.grammar.topicId] || {};
        var phrases = l.phraseIds.map(function (id) { return byPhrase[id]; }).filter(Boolean);
        return '<section class="card" id="' + l.id + '">' +
          "<h3>" + L.escapeHtml(l.title) + "</h3><p><i>" + L.escapeHtml(l.canDo) + "</i></p>" +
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
          "</section>";
      }).join("");
    }).join("");
  }

  function renderGrammar() {
    app.innerHTML = "<h1>Грамматика</h1><p>Смотри короткое видео по теме, потом замечай это правило в фразах урока.</p>" +
      DATA.grammarTopics.map(function (t) {
        return '<section class="card"><h3>Неделя ' + t.week + " · " + L.escapeHtml(t.title) + "</h3>" + embed(t) + "</section>";
      }).join("");
  }

  function renderAnki() {
    var g = DATA.ankiGuide;
    app.innerHTML = "<h1>Anki — как учить</h1>" +
      '<div class="card"><p>Anki — программа интервальных повторений: она сама показывает карточку именно тогда, когда ты вот-вот её забудешь. Так слова уходят в долгую память за минимум времени.</p></div>' +
      '<section class="card"><h3>Видео-объяснение</h3>' + embed(g) + "</section>" +
      '<section class="card"><h3>Шаги установки</h3><ol>' +
      g.steps.map(function (s) { return "<li>" + L.escapeHtml(s) + "</li>"; }).join("") + "</ol>" +
      '<p><a class="btn" href="decks.html">Перейти к колодам</a></p></section>';
  }

  function renderDecks() {
    var d = DATA.decks;
    app.innerHTML = "<h1>Колоды</h1>" +
      '<section class="card"><h3>' + L.escapeHtml(d.custom.title) + " (основная)</h3><p>" + L.escapeHtml(d.custom.desc) + "</p>" +
      '<p><a class="btn" href="' + L.escapeHtml(d.custom.file) + '" download>Скачать колоду (.apkg)</a></p></section>' +
      "<h2>Готовые колоды (усиление потом)</h2>" +
      d.recommended.map(function (x) {
        return '<section class="card"><h3>' + L.escapeHtml(x.title) + "</h3><p>" + L.escapeHtml(x.note) + "</p>" +
          '<p><a href="' + L.escapeHtml(x.url) + '" target="_blank" rel="noopener">Открыть на AnkiWeb</a></p></section>';
      }).join("");
  }

  var renderers = { home: renderHome, lessons: renderLessons, grammar: renderGrammar, anki: renderAnki, decks: renderDecks };
  (renderers[page] || function () {})();

  app.addEventListener("click", function (e) {
    var play = e.target.closest("[data-say]");
    if (play) { speak(play.getAttribute("data-say")); return; }
    var opt = e.target.closest(".quiz-opt");
    if (opt) {
      var box = opt.closest(".quiz");
      var li = box.getAttribute("data-lesson"), qi = +box.getAttribute("data-q");
      var lesson = null;
      DATA.weeks.forEach(function (w) { w.lessons.forEach(function (l) { if (l.id === li) lesson = l; }); });
      if (!lesson) return;
      var correct = L.isQuizCorrect(lesson.quiz[qi], +opt.getAttribute("data-i"));
      opt.classList.add(correct ? "ok" : "bad");
      return;
    }
  });

  app.addEventListener("change", function (e) {
    var cb = e.target.closest(".done-cb");
    if (cb) toggleDone(cb.getAttribute("data-id"), cb.checked);
  });
})();
```

- [ ] **Step 2: Smoke-verify**

Run: `python -m http.server 8000`; open each page.
Expected: Главная shows progress 0% and a «Продолжить» button; Уроки renders Week-1 lessons with phrases, a video embed, speaking task, quiz, and a checkbox; clicking ▶ speaks (where supported); clicking a quiz option colors it green/red; checking «Урок пройден» then reloading Главная raises the percent.

- [ ] **Step 3: Commit**

```bash
git add assets/js/app.js
git commit -m "Рендер страниц и интерактив: прогресс, аудио, квиз, видео"
```

---

## Phase 3 — Deck builder

### Task 8: Deck builder helpers (TDD)

**Files:**
- Create: `deck/build_deck.py`
- Test: `tests/python/test_build_deck.py`

- [ ] **Step 1: Write the failing test `tests/python/test_build_deck.py`**

```python
import genanki
from deck import build_deck as bd


def test_audio_filename_is_stable():
    assert bd.audio_filename("w1-001") == "tolya_w1-001.mp3"


def test_week_deck_name_and_stable_id():
    d1 = bd.week_deck(1)
    d1b = bd.week_deck(1)
    assert "Неделя 1" in d1.name
    assert d1.deck_id == d1b.deck_id  # deterministic


def test_phrase_to_note_fields_with_audio():
    p = {"id": "w1-001", "week": 1, "ru": "Привет!", "en": "Hi!", "example": "Hi! How are you?"}
    note = bd.phrase_to_note(p, audio=True)
    assert note.fields[0] == "Привет!"
    assert note.fields[1] == "Hi!"
    assert note.fields[2] == "[sound:tolya_w1-001.mp3]"
    assert note.fields[4] == "Hi! How are you?"


def test_phrase_to_note_without_audio_or_example():
    p = {"id": "w1-002", "week": 1, "ru": "Пока!", "en": "Bye!"}
    note = bd.phrase_to_note(p, audio=False)
    assert note.fields[2] == ""
    assert note.fields[4] == ""


def test_model_has_three_card_templates():
    assert len(bd.MODEL.templates) == 3
    names = [t["name"] for t in bd.MODEL.templates]
    assert names == ["Recall", "Listening", "Picture"]
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pytest tests/python/test_build_deck.py -v`
Expected: FAIL with `ModuleNotFoundError` (after `pip install -r deck/requirements.txt`).

- [ ] **Step 3: Implement `deck/build_deck.py`**

```python
"""Сборка кастомной колоды Anki (стиль Languages on Fire) + регенерация data.js."""
import asyncio
import os
import sys

import genanki

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from tools.curriculum import load_curriculum, validate_curriculum  # noqa: E402
from tools.gen_data_js import write_data_js  # noqa: E402

MODEL_ID = 1607392319
DECK_BASE_ID = 1980000000
VOICE = "en-US-AriaNeural"
MEDIA_DIR = os.path.join(os.path.dirname(__file__), "media")
OUT_APKG = "dist/tolya_a1.apkg"

MODEL = genanki.Model(
    MODEL_ID,
    "Толя A1 (LoF-стиль)",
    fields=[{"name": "ru"}, {"name": "en"}, {"name": "audio"}, {"name": "image"}, {"name": "example"}],
    templates=[
        {"name": "Recall",
         "qfmt": '<div class="ru">{{ru}}</div>',
         "afmt": '{{FrontSide}}<hr><div class="en">{{en}}</div>{{audio}}<div class="ex">{{example}}</div>{{#image}}<div>{{image}}</div>{{/image}}'},
        {"name": "Listening",
         "qfmt": '{{#audio}}{{audio}}{{/audio}}{{^audio}}{{en}}{{/audio}}',
         "afmt": '{{FrontSide}}<hr><div class="en">{{en}}</div><div class="ru">{{ru}}</div>'},
        {"name": "Picture",
         "qfmt": '{{#image}}{{image}}{{/image}}',
         "afmt": '{{FrontSide}}<hr><div class="en">{{en}}</div>{{audio}}<div class="ru">{{ru}}</div>'},
    ],
    css=".card{font-family:system-ui,sans-serif;font-size:22px;text-align:center;color:#222}.ru{color:#666}.en{font-weight:600}.ex{font-size:16px;color:#888;margin-top:8px}",
)


def audio_filename(phrase_id):
    return "tolya_" + phrase_id + ".mp3"


def week_deck(week):
    return genanki.Deck(DECK_BASE_ID + week, "Толя · Английский A1::Неделя " + str(week))


def phrase_to_note(phrase, audio):
    audio_field = "[sound:" + audio_filename(phrase["id"]) + "]" if audio else ""
    image_field = phrase.get("image") or ""
    return genanki.Note(
        model=MODEL,
        fields=[phrase["ru"], phrase["en"], audio_field, image_field, phrase.get("example", "")],
        guid=genanki.guid_for(phrase["id"]),
    )


async def synthesize(text, out_path):
    import edge_tts
    await edge_tts.Communicate(text, VOICE).save(out_path)


def build(curriculum_path="content/curriculum.json"):
    data = load_curriculum(curriculum_path)
    validate_curriculum(data)
    os.makedirs(MEDIA_DIR, exist_ok=True)
    os.makedirs("dist", exist_ok=True)

    decks, media_files = {}, []
    for w in (1, 2, 3, 4):
        decks[w] = week_deck(w)

    for p in data["phrases"]:
        out = os.path.join(MEDIA_DIR, audio_filename(p["id"]))
        if not os.path.exists(out):
            asyncio.run(synthesize(p["en"], out))
        media_files.append(out)
        decks[p["week"]].add_note(phrase_to_note(p, audio=True))

    pkg = genanki.Package([decks[w] for w in (1, 2, 3, 4)])
    pkg.media_files = media_files
    pkg.write_to_file(OUT_APKG)

    write_data_js(curriculum_path)  # держим сайт и колоду в синхроне
    return OUT_APKG


if __name__ == "__main__":
    path = build()
    print("wrote " + path, file=sys.stderr)
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pip install -r deck/requirements.txt && pytest tests/python/test_build_deck.py -v`
Expected: PASS (5 tests). These tests do not call `synthesize` (no network).

- [ ] **Step 5: Commit**

```bash
git add deck/build_deck.py tests/python/test_build_deck.py
git commit -m "Сборщик колоды: модель из 3 типов карт и хелперы (TDD)"
```

---

### Task 9: Build the real deck (Week 1) and verify import

**Files:**
- Create (generated): `dist/tolya_a1.apkg`

- [ ] **Step 1: Build the deck**

Run: `python deck/build_deck.py`
Expected: stderr `wrote dist/tolya_a1.apkg`; `deck/media/` fills with `tolya_w1-*.mp3`; `assets/js/data.js` is refreshed. (Requires network for `edge-tts`.)

- [ ] **Step 2: Manually verify the import (one-time)**

Open Anki Desktop → File → Import → `dist/tolya_a1.apkg`.
Expected: deck «Толя · Английский A1 :: Неделя 1» appears; opening a card shows a Russian prompt; the answer side shows English with a working audio play button.

- [ ] **Step 3: Commit**

```bash
git add dist/tolya_a1.apkg assets/js/data.js
git commit -m "Собранная колода Недели 1 (.apkg) и обновлённый data.js"
```

---

## Phase 4 — Link & content tooling

### Task 10: Link checker (TDD)

**Files:**
- Create: `tools/check_links.py`
- Test: `tests/python/test_check_links.py`

- [ ] **Step 1: Write the failing test `tests/python/test_check_links.py`**

```python
from tools.check_links import extract_urls, check_url


def test_extract_urls_collects_all_external_links():
    data = {
        "grammarTopics": [{"videoUrl": "https://youtu.be/a"}, {"videoUrl": "https://youtu.be/b"}],
        "ankiGuide": {"videoUrl": "https://youtu.be/c"},
        "decks": {"custom": {"file": "dist/x.apkg"},
                  "recommended": [{"url": "https://ankiweb.net/shared/info/1"}]},
    }
    urls = extract_urls(data)
    assert set(urls) == {"https://youtu.be/a", "https://youtu.be/b", "https://youtu.be/c", "https://ankiweb.net/shared/info/1"}
    assert "dist/x.apkg" not in urls  # local file is not external


def test_check_url_uses_injected_opener():
    calls = {}
    def fake_opener(url):
        calls["url"] = url
        class R:
            status = 200
        return R()
    assert check_url("https://youtu.be/a", opener=fake_opener) == 200
    assert calls["url"] == "https://youtu.be/a"
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pytest tests/python/test_check_links.py -v`
Expected: FAIL with `ModuleNotFoundError`.

- [ ] **Step 3: Implement `tools/check_links.py`**

```python
"""Проверка внешних ссылок curriculum.json (защита от протухших ссылок)."""
import sys
import urllib.request

from tools.curriculum import load_curriculum


def extract_urls(data):
    urls = []
    for t in data.get("grammarTopics", []):
        if t.get("videoUrl"):
            urls.append(t["videoUrl"])
    if data.get("ankiGuide", {}).get("videoUrl"):
        urls.append(data["ankiGuide"]["videoUrl"])
    for d in data.get("decks", {}).get("recommended", []):
        if d.get("url"):
            urls.append(d["url"])
    seen, out = set(), []
    for u in urls:
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


def _default_opener(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=15)


def check_url(url, opener=_default_opener):
    try:
        return opener(url).status
    except Exception:
        return 0


def main():
    data = load_curriculum("content/curriculum.json")
    bad = []
    for url in extract_urls(data):
        status = check_url(url)
        mark = "OK " if status == 200 else "BAD"
        print(mark + " " + str(status) + " " + url, file=sys.stderr)
        if status != 200:
            bad.append(url)
    if bad:
        print("FAILED links: " + str(len(bad)), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pytest tests/python/test_check_links.py -v`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add tools/check_links.py tests/python/test_check_links.py
git commit -m "Проверка внешних ссылок curriculum.json (TDD)"
```

---

### Task 11: Curate & verify real grammar/Anki videos

**Files:**
- Modify: `content/curriculum.json` (the 8 `grammarTopics[].videoUrl`/`videoId` and `ankiGuide.videoUrl`/`videoId`)

- [ ] **Step 1: Pick one short Russian-explained video per A1 grammar topic** (to-be, articles, have-got, present-simple, there-is-are, would-like, like-ing, present-continuous) and one "как работает Anki" video. Prefer focused beginner clips; the verified umbrella video `0RHucGBZOxM` stays as an acceptable fallback for any topic where a better single clip isn't found. Update both `videoId` (the `v=` id used for embeds) and `videoUrl` consistently.

- [ ] **Step 2: Verify every link resolves**

Run: `python -m tools.check_links`
Expected: every line `OK 200 ...`; exit code 0. If any `BAD`, replace that video and rerun.

- [ ] **Step 3: Regenerate data.js and commit**

```bash
python -m tools.gen_data_js
git add content/curriculum.json assets/js/data.js
git commit -m "Подобраны и проверены видео по грамматике и Anki"
```

---

## Phase 5 — Full content authoring (Weeks 2–4)

> Each authoring task replaces that week's placeholder lesson with real content following the Task 3 schema, adds its phrases (`w2-*`, `w3-*`, `w4-*`), then regenerates data.js and rebuilds the deck. Acceptance is enforced by the validator plus a per-week count guard.

### Task 12: Author Week 2 («Моя жизнь»)

**Files:**
- Modify: `content/curriculum.json`
- Modify: `tests/python/test_real_content.py`

- [ ] **Step 1: Author Week 2** — 4 lessons covering family, possessives (my/your/his/her), `have got`, Present Simple (I/you/we), daily-routine verbs, time & days. Speaking task: partners interview each other about their daily routine. Add ~80 `w2-*` phrases; each lesson references real phraseIds; grammar topics `have-got` and `present-simple`.

- [ ] **Step 2: Extend the content guard test** — add to `tests/python/test_real_content.py`:

```python
def test_week2_authored():
    data = load_curriculum("content/curriculum.json")
    w2 = next(w for w in data["weeks"] if w["id"] == 2)
    assert len(w2["lessons"]) >= 4
    assert all(l["title"] != "Заглушка" for l in w2["lessons"])
    assert len([p for p in data["phrases"] if p["week"] == 2]) >= 50
```

- [ ] **Step 3: Validate, rebuild, verify**

Run: `pytest tests/python/test_real_content.py -v` (PASS), then `python deck/build_deck.py` (rebuilds deck + data.js).

- [ ] **Step 4: Commit**

```bash
git add content/curriculum.json assets/js/data.js dist/tolya_a1.apkg tests/python/test_real_content.py
git commit -m "Контент Недели 2: семья, распорядок дня, Present Simple"
```

---

### Task 13: Author Week 3 («Еда и город»)

**Files:**
- Modify: `content/curriculum.json`, `tests/python/test_real_content.py`

- [ ] **Step 1: Author Week 3** — 4 lessons: food/drinks, ordering in a café (`would like`, `can I have`), shopping & prices (numbers 20–100), `there is/are`, `this/that`. Speaking tasks: café and shop role-plays. Add ~80 `w3-*` phrases; grammar topics `there-is-are`, `would-like`.

- [ ] **Step 2: Add guard test** (mirror Task 12 Step 2 for week id 3, `w3`).

- [ ] **Step 3: Validate + rebuild** — `pytest tests/python/test_real_content.py -v`; `python deck/build_deck.py`.

- [ ] **Step 4: Commit**

```bash
git add content/curriculum.json assets/js/data.js dist/tolya_a1.apkg tests/python/test_real_content.py
git commit -m "Контент Недели 3: еда, кафе, покупки, there is/are"
```

---

### Task 14: Author Week 4 («Планы и предпочтения»)

**Files:**
- Modify: `content/curriculum.json`, `tests/python/test_real_content.py`

- [ ] **Step 1: Author Week 4** — 4 lessons: likes/dislikes (`like + -ing`), `can` (ability), Present Continuous (now), `going to` (light), free-time activities, making plans/invitations. Speaking task: plan a weekend together in English. Add ~80 `w4-*` phrases; grammar topics `like-ing`, `present-continuous`.

- [ ] **Step 2: Add guard test** (mirror Task 12 Step 2 for week id 4, `w4`).

- [ ] **Step 3: Validate + rebuild** — `pytest tests/python/test_real_content.py -v`; `python deck/build_deck.py`.

- [ ] **Step 4: Commit**

```bash
git add content/curriculum.json assets/js/data.js dist/tolya_a1.apkg tests/python/test_real_content.py
git commit -m "Контент Недели 4: предпочтения, can, Present Continuous, планы"
```

---

### Task 15: Add pictures where they help (OpenMoji)

**Files:**
- Create: `deck/media/img/` (OpenMoji PNGs)
- Modify: `content/curriculum.json` (`image` field on concrete phrases)

- [ ] **Step 1: For the most concrete ~100 phrases** (objects, food, actions), set `image` to an `<img>` tag referencing an OpenMoji file, e.g. `"image": "<img src='openmoji_2615.png'>"` for «coffee», and copy the matching open-license PNG into `deck/media/img/`. Abstract phrases keep `image: null`. OpenMoji is CC BY-SA 4.0 — record attribution in `deck/README.md`.

- [ ] **Step 2: Include image media in the package** — modify `build()` in `deck/build_deck.py` so images referenced by phrases are appended to `media_files`. Add this helper and call it inside the phrase loop:

```python
def image_files_for(phrase):
    import re
    out = []
    for m in re.findall(r"src=['\"]([^'\"]+)['\"]", phrase.get("image") or ""):
        out.append(os.path.join(MEDIA_DIR, "img", os.path.basename(m)))
    return out
```

In the phrase loop, after adding audio: `media_files.extend(f for f in image_files_for(p) if os.path.exists(f))`. The `Picture` card template already renders only when `image` is non-empty (`{{#image}}`), so phrases without an image generate no Picture card.

- [ ] **Step 3: Rebuild and spot-check** — `python deck/build_deck.py`; re-import in Anki; confirm a concrete card (e.g. «coffee») shows its picture and no card is blank.

- [ ] **Step 4: Commit**

```bash
git add content/curriculum.json deck/build_deck.py deck/media/img deck/README.md assets/js/data.js dist/tolya_a1.apkg
git commit -m "Картинки OpenMoji для конкретных карточек и сборка медиа"
```

---

## Phase 6 — Final verification & docs

### Task 16: Full verification and README finalization

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run the whole test suite**

Run: `pytest -q` then `node --test tests/js`
Expected: all green.

- [ ] **Step 2: Verify all external links**

Run: `python -m tools.check_links`
Expected: every line `OK 200`; exit 0.

- [ ] **Step 3: Browser smoke checklist** — `python -m http.server 8000`, then for every page (`index, lessons, grammar, anki, decks`):
  - page renders with no console errors;
  - navigation between all 5 pages works;
  - a grammar video loads (or its fallback link is present);
  - on Уроки, a phrase ▶ plays audio; a quiz option turns green for the right answer and red for a wrong one;
  - check «Урок пройден» on one lesson, reload Главная — the progress percent increased and «Продолжить» points at the next lesson;
  - on Колоды, «Скачать колоду» downloads `dist/tolya_a1.apkg`.

- [ ] **Step 4: Verify the can-do coverage maps to the spec** — confirm each of the 4 weekly can-do statements from the spec (§17) is the `canDo` of its week in `content/curriculum.json`.

- [ ] **Step 5: Finalize `README.md`** — fill in: one-paragraph overview, the daily routine, how to open the site, how to deploy to GitHub Pages (push, enable Pages on `main`/root), how to rebuild deck+data (`python deck/build_deck.py`), and how to run tests. Mention OpenMoji attribution.

- [ ] **Step 6: Commit**

```bash
git add README.md
git commit -m "Финальная верификация и README"
```

---

## Self-Review (completed by plan author)

- **Spec coverage:** CLT (lesson structure §7 + speaking tasks) → Tasks 3,7,12–14. YouTube grammar links → Tasks 3,10,11, page render Task 7/`renderGrammar`. Separate Anki tab + video → Task 7 `renderAnki`, content Task 3 `ankiGuide`. Recommended ready-made decks + custom LoF-style deck → Tasks 8,9,15 + `renderDecks`. No-build single-source architecture → Tasks 2,4,7. Progress/audio/quiz interactivity → Tasks 5,7. Error handling (feature detection, try/catch, embed fallback) → Task 7. Testing/check_links → Tasks 10,16. All spec §-sections map to a task.
- **Placeholder scan:** The only intentional placeholders are Weeks 2–4 stub lessons created in Task 3 and explicitly replaced in Tasks 12–14; guard tests assert `title != "Заглушка"`. No vague "add error handling" steps — feature detection and fallbacks are shown as concrete code.
- **Type consistency:** Field names align across layers — `grammar.topicId` (validator, `topicById`, `renderLessons`, deck unaffected); `speakingTask.you`/`tolya`; `quiz.answer` (validator + `isQuizCorrect`); phrase fields `ru/en/audio/image/example` match `phrase_to_note` order and the genanki model fields. `audio_filename`, `week_deck`, `phrase_to_note`, `extract_urls`, `check_url`, `render_data_js`, `write_data_js`, `build` are referenced with consistent signatures throughout.
