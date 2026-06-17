# Multi-Voice Audio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Voice each phrase with a different en-US voice (deterministically chosen from a 6-voice pool) and play those pre-generated mp3s both in the Anki deck and on the site's ▶ buttons (replacing the browser `speechSynthesis` voice).

**Architecture:** `deck/build_deck.py` assigns each phrase a voice via `voice_for(id)` (stable `hashlib.md5` over the id) from `VOICE_POOL`, synthesizes one mp3 per phrase into the committed `assets/audio/` directory, and embeds those same files in the `.apkg`. The site plays `assets/audio/tolya_<id>.mp3` on ▶ (pure path helper `Logic.audioSrc`), falling back to `speechSynthesis` if the file can't play.

**Tech Stack:** Python + `edge-tts` + `genanki`; vanilla JS (`new Audio`); `pytest`, Node `node:test`; `python -m http.server` + preview for smoke.

## Global Constraints

- No-build static site; everything must work when opened via `file://` AND on GitHub Pages.
- TTS is `edge-tts` (free, requires internet to regenerate); voices are en-US only.
- Audio files live in `assets/audio/tolya_<id>.mp3` (committed). OpenMoji images stay in `deck/media/img` (gitignored). `.gitignore` is unchanged.
- Voice assignment must be deterministic and stable (use `hashlib.md5`, never Python's salted `hash()`).
- Commit messages: Russian, short title + short body, no artificial line breaks inside a sentence, end with `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.

---

## Task 1: Voice pool + per-phrase voice in build_deck.py (TDD)

**Files:**
- Modify: `deck/build_deck.py`
- Test: `tests/python/test_build_deck.py`

**Interfaces:**
- Produces: `VOICE_POOL` (list of 6 en-US voice strings); `voice_for(phrase_id) -> str` (stable, in pool); `AUDIO_DIR = "assets/audio"`; `synthesize(text, out_path, voice)` (now takes a voice); `build()` writes audio to `AUDIO_DIR` using `voice_for`.
- Consumes: existing `audio_filename(id)`, `week_deck`, `phrase_to_note`, `image_files_for`, `MEDIA_DIR` (deck/media, for images), `load_curriculum`, `validate_curriculum`, `write_data_js`.

- [ ] **Step 1: Write the failing tests** — append to `tests/python/test_build_deck.py`:

```python
def test_voice_for_is_stable_and_in_pool():
    assert bd.voice_for("w1-001") == bd.voice_for("w1-001")
    assert bd.voice_for("w1-001") in bd.VOICE_POOL
    assert len(bd.VOICE_POOL) == 6
    assert "en-US-AriaNeural" not in bd.VOICE_POOL


def test_voice_for_spreads_across_pool():
    from tools.curriculum import load_curriculum
    ids = [p["id"] for p in load_curriculum("content/curriculum.json")["phrases"]]
    used = {bd.voice_for(i) for i in ids}
    assert used <= set(bd.VOICE_POOL)
    assert len(used) >= 4
```

(`tests/python/test_build_deck.py` already starts with `from deck import build_deck as bd`.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `python -m pytest tests/python/test_build_deck.py -k voice -v`
Expected: FAIL — `AttributeError: module 'deck.build_deck' has no attribute 'voice_for'` / `VOICE_POOL`.

- [ ] **Step 3: Edit `deck/build_deck.py`** — replace the `VOICE = "en-US-AriaNeural"` constant with the pool + helper + audio dir, and update `synthesize`/`build`.

Replace the constant line:
```python
VOICE = "en-US-AriaNeural"
```
with:
```python
import hashlib

VOICE_POOL = [
    "en-US-AvaMultilingualNeural",
    "en-US-AndrewMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "en-US-BrianMultilingualNeural",
    "en-US-JennyNeural",
    "en-US-GuyNeural",
]
AUDIO_DIR = "assets/audio"


def voice_for(phrase_id):
    h = int(hashlib.md5(phrase_id.encode("utf-8")).hexdigest(), 16)
    return VOICE_POOL[h % len(VOICE_POOL)]
```

Replace the `synthesize` function:
```python
async def synthesize(text, out_path):
    import edge_tts
    await edge_tts.Communicate(text, VOICE).save(out_path)
```
with:
```python
async def synthesize(text, out_path, voice):
    import edge_tts
    await edge_tts.Communicate(text, voice).save(out_path)
```

In `build()`, change the audio directory creation and the phrase loop. Replace the audio-path + synth lines so the loop reads:
```python
    os.makedirs(AUDIO_DIR, exist_ok=True)
    os.makedirs(MEDIA_DIR, exist_ok=True)
    os.makedirs("dist", exist_ok=True)
    ...
    for p in data["phrases"]:
        out = os.path.join(AUDIO_DIR, audio_filename(p["id"]))
        if not os.path.exists(out):
            asyncio.run(synthesize(p["en"], out, voice_for(p["id"])))
        media_files.append(out)
        decks[p["week"]].add_note(phrase_to_note(p, audio=True))
        media_files.extend(f for f in image_files_for(p) if os.path.exists(f))
```
(Only the `out = ...` path and the `synthesize(...)` call change versus the current code, plus the added `os.makedirs(AUDIO_DIR, ...)`. Leave the genanki packaging, `write_data_js`, and image handling as-is. `MEDIA_DIR` keeps pointing at `deck/media` for the `deck/media/img` OpenMoji files.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `python -m pytest tests/python/test_build_deck.py -v`
Expected: PASS (the previous deck tests + the 2 new voice tests). Then `python -m pytest -q` → all pass (changing `synthesize`/`build`/constants does not touch the other tests).

- [ ] **Step 5: Commit**

```bash
git add deck/build_deck.py tests/python/test_build_deck.py
git commit -m "Сборщик колоды: пул из 6 en-US голосов и voice_for по hashlib.md5 (TDD)"
```

---

## Task 2: `Logic.audioSrc` path helper (TDD)

**Files:**
- Modify: `assets/js/logic.js`
- Test: `tests/js/logic.test.js`

**Interfaces:**
- Produces: `audioSrc(phrase) -> string` returning `"assets/audio/tolya_" + phrase.id + ".mp3"`. Exported on the `Logic` api.

- [ ] **Step 1: Append the failing test to `tests/js/logic.test.js`**

```javascript
test("audioSrc builds the phrase mp3 path", () => {
  assert.strictEqual(L.audioSrc({ id: "w1-001" }), "assets/audio/tolya_w1-001.mp3");
  assert.strictEqual(L.audioSrc({ id: "w3-042" }), "assets/audio/tolya_w3-042.mp3");
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `node --test tests/js`
Expected: FAIL — `L.audioSrc is not a function`. The other tests still pass.

- [ ] **Step 3: Implement in `assets/js/logic.js`** — add the function after `videoFacade` (before `var api = {`):

```javascript
  function audioSrc(phrase) {
    return "assets/audio/tolya_" + phrase.id + ".mp3";
  }
```

and add it to the `api` object:

```javascript
    videoFacade: videoFacade,
    lessonNeighbors: lessonNeighbors,
    lessonLocation: lessonLocation,
    audioSrc: audioSrc
  };
```

- [ ] **Step 4: Run to verify it passes**

Run: `node --test tests/js`
Expected: `# pass 11`, `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git add assets/js/logic.js tests/js/logic.test.js
git commit -m "logic.js: audioSrc — путь к фразовому mp3 (TDD)"
```

---

## Task 3: Generate per-voice audio + rebuild the deck

**Files:**
- Create (generated, committed): `assets/audio/tolya_*.mp3` (~331 files)
- Modify (generated): `dist/tolya_a1.apkg`, `assets/js/data.js`

**Interfaces:**
- Consumes: Task 1's `build()` (writes `assets/audio` via `voice_for`, embeds them in the apkg).

- [ ] **Step 1: Remove the orphaned old audio cache** (Aria mp3s in the gitignored deck cache, so they don't linger on disk):

PowerShell: `Remove-Item deck/media/tolya_*.mp3 -ErrorAction SilentlyContinue`
(They are gitignored and no longer used; images under `deck/media/img` stay.)

- [ ] **Step 2: Build** — `python deck/build_deck.py`.
Expected: stderr `wrote dist/tolya_a1.apkg`; ~331 mp3 created in `assets/audio/` (each synthesized with its `voice_for` voice — this makes ~331 edge-tts calls, takes a few minutes, needs internet). If edge-tts cannot connect, STOP and report BLOCKED (do not stub audio).

- [ ] **Step 3: Verify audio variety + deck** — run a throwaway python check (do not commit it):

```bash
python -c "import os,glob,hashlib,collections; from deck.build_deck import voice_for; \
files=glob.glob('assets/audio/tolya_*.mp3'); print('files:',len(files)); \
import json; ids=[p['id'] for p in json.load(open('content/curriculum.json',encoding='utf-8'))['phrases']]; \
print('voices used:', collections.Counter(voice_for(i) for i in ids)); \
print('distinct file hashes:', len({hashlib.md5(open(f,'rb').read()).hexdigest() for f in files[:30]}))"
```
Expected: `files: 331`; the voices-used Counter shows ≥4 voices each with a nonzero count; the distinct-hash count over a sample is > 1 (audio actually differs). Also confirm the apkg embeds 331 mp3 (open `dist/tolya_a1.apkg` as a zip and count `.mp3` media entries — same approach as before; expect 331 audio + 66 images).

- [ ] **Step 4: Commit** the generated audio, the rebuilt deck, and the refreshed data.js:

```bash
git add assets/audio dist/tolya_a1.apkg assets/js/data.js
git commit -m "Озвучка разными голосами: сгенерированы assets/audio и пересобрана колода"
```
(Confirm `git status` shows `assets/audio/` tracked and `deck/media/` still ignored.)

---

## Task 4: Site plays the mp3 on ▶ (with speechSynthesis fallback)

**Files:**
- Modify: `assets/js/app.js`

**Interfaces:**
- Consumes: `Logic.audioSrc(phrase)` (Task 2); `assets/audio/*.mp3` (Task 3); existing `speak(text)`.

- [ ] **Step 1: Update `phraseRow` to always render ▶ with both the audio path and a fallback** — replace the current `phraseRow` in `assets/js/app.js`:

```javascript
  function phraseRow(p) {
    return '<div class="phrase">' +
      (canSpeak ? '<button class="play" data-say="' + L.escapeHtml(p.en) + '" aria-label="Произнести">▶</button>' : "") +
      '<span><span class="en">' + L.escapeHtml(p.en) + '</span> — <span class="ru">' + L.escapeHtml(p.ru) + '</span></span></div>';
  }
```

with (the ▶ button now always renders, carries `data-audio` for the mp3 and `data-say` for the fallback):

```javascript
  function phraseRow(p) {
    return '<div class="phrase">' +
      '<button class="play" data-audio="' + L.escapeHtml(L.audioSrc(p)) + '" data-say="' + L.escapeHtml(p.en) + '" aria-label="Произнести">▶</button>' +
      '<span><span class="en">' + L.escapeHtml(p.en) + '</span> — <span class="ru">' + L.escapeHtml(p.ru) + '</span></span></div>';
  }
```

- [ ] **Step 2: Add a `playPhrase` helper** — add near `speak` in `assets/js/app.js`:

```javascript
  var currentAudio = null;
  function playPhrase(src, fallback) {
    if (currentAudio) { try { currentAudio.pause(); } catch (e) {} }
    if (src) {
      currentAudio = new Audio(src);
      currentAudio.play().catch(function () { speak(fallback); });
    } else {
      speak(fallback);
    }
  }
```

- [ ] **Step 3: Route the ▶ click through `playPhrase`** — in the delegated click handler, replace the existing play branch:

```javascript
    var play = e.target.closest("[data-say]");
    if (play) { speak(play.getAttribute("data-say")); return; }
```

with (match the play button by class so it carries the audio path):

```javascript
    var play = e.target.closest(".play");
    if (play) { playPhrase(play.getAttribute("data-audio"), play.getAttribute("data-say")); return; }
```

- [ ] **Step 4: Syntax + node tests**

Run: `node --check assets/js/app.js` (OK) and `node --test tests/js` (`# pass 11`).

- [ ] **Step 5: Browser smoke** — `python -m http.server 8123`, open `http://localhost:8123/lesson.html#1-1`:
  - Click a phrase ▶ → audio plays from `assets/audio/tolya_<id>.mp3` (check the Network tab / `preview_network` shows the mp3 fetched with 200). Different phrases fetch different files; the voices audibly differ.
  - Temporarily point one button at a missing file (or test a phrase whose file you renamed) → it falls back to `speechSynthesis` without error. (Optional; the `.catch` path is the fallback.)
  - No console errors.

- [ ] **Step 6: Commit**

```bash
git add assets/js/app.js
git commit -m "Сайт: кнопка ▶ играет mp3 из assets/audio с фоллбэком на speechSynthesis"
```

---

## Task 5: Verification

**Files:** none (verification; `data.js` sync check)

- [ ] **Step 1: Suites** — `python -m pytest -q` (all pass, incl. the 2 voice tests) and `node --test tests/js` (`# pass 11`).

- [ ] **Step 2: data.js in sync** — `python -m tools.gen_data_js` then `git status --porcelain assets/js/data.js` → expect empty.

- [ ] **Step 3: End-to-end browser smoke** — `python -m http.server 8123`; on `lesson.html#1-1`, `#2-3`, `#4-2`:
  - ▶ on several phrases plays mp3s (preview_network shows `assets/audio/tolya_*.mp3` 200s); confirm at least two different phrases map to different voice files (their bytes differ).
  - Anki page / decks page still work; the «Скачать колоду» link points at `dist/tolya_a1.apkg`.
  - No console errors.

- [ ] **Step 4: Deck spot-check** — confirm `dist/tolya_a1.apkg` is a valid zip with 331 notes / 728 cards and 331 `.mp3` + 66 `.png` media (same check used previously), and that the embedded mp3 set matches `assets/audio` (same filenames).

- [ ] **Step 5: Final report** — pytest + node counts, data.js in sync, the voices-used spread (≥4 of 6), confirmation ▶ plays mp3 with fallback, and that deck + site share the same audio files.

---

## Self-Review (completed by plan author)

- **Spec coverage:** Voice pool + exclude Aria (§3) → Task 1 (`VOICE_POOL`, test asserts no Aria, len 6). Deterministic `voice_for` via md5 (§3) → Task 1 (+ stability/in-pool/spread tests). Shared `assets/audio` for deck+site (§4) → Task 1 `AUDIO_DIR` + Task 3 generation + Task 4 site playback. Site ▶ plays mp3 with speechSynthesis fallback (§5) → Task 4 (`playPhrase`, `.catch`→`speak`). `audioSrc` helper (§5) → Task 2. `.gitignore` unchanged / images stay in deck/media/img (§4) → Tasks 1,3. Testing (§7) → Task 1 (pytest), Task 2 (node), Tasks 3–5 (variety + browser smoke + deck). Error handling (§6) → Task 4 `.catch` fallback; Task 3 BLOCKED on network. All spec sections map to a task.
- **Placeholder scan:** No TBD/TODO; full code for the build_deck edits, `audioSrc`, `phraseRow`, `playPhrase`, and the click branch; Task 3 is generation with a concrete verification one-liner.
- **Type consistency:** `voice_for(id)->str` and `VOICE_POOL` (Task 1) used by Task 3 verification; `synthesize(text,out,voice)` matches its one call site in `build()`; `audioSrc(phrase)` (Task 2) consumed by `phraseRow`/`playPhrase` (Task 4); audio filename `tolya_<id>.mp3` is consistent between `audio_filename` (Python), `AUDIO_DIR` files, and `audioSrc` (JS). The play button keeps `data-say` so `closest(".play")` + `data-audio` + fallback all line up.
