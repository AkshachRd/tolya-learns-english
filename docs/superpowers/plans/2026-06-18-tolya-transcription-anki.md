# Anki-карточки по звукам транскрипции — План реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить в общую Anki-колоду `dist/tolya_a1.apkg` саб-колоду «Транскрипция» — 44 звука × 2 карточки (Reading + Listening) = 88 карточек.

**Architecture:** В `deck/build_deck.py` добавляется вторая genanki-модель `SOUND_MODEL` (поля `symbol/word/ipa/hint/audio`, шаблоны Reading и Listening) с отдельными `SOUND_MODEL_ID`/`SOUND_DECK_ID`; функции `sound_to_note`/`sound_deck`; `build()` строит саб-колоду из `transcription.sounds`, кладёт готовые mp3 в медиа и включает дек в пакет. Озвучка (голос Jenny) и данные звуков уже существуют.

**Tech Stack:** Python 3 + genanki + edge-tts; pytest. Сайт не затрагивается.

## Global Constraints

- Существующую модель `MODEL` (MODEL_ID 1607392319, поля ru/en/audio/image/example, шаблоны Recall/Listening/Picture) и карточки фраз НЕ трогать.
- `SOUND_MODEL_ID` — фиксированная константа, отличная от `MODEL_ID`. `SOUND_DECK_ID = DECK_BASE_ID + 5` (DECK_BASE_ID = 1980000000).
- Порядок полей заметки строго: `symbol, word, ipa, hint, audio`.
- Саб-колода: имя ровно `Толя · Английский A1::Транскрипция` (под общим деком, рядом с «Неделя N»).
- Аудио заметки: `[sound:tolya_<id>.mp3]` через существующий `audio_filename(id)`; mp3 уже сгенерированы (голос `SOUND_VOICE = en-US-JennyNeural`).
- Стабильный guid: `genanki.guid_for(sound["id"])` (id вида `snd-*`, не пересекается с фразами `w*`).
- Коммиты на русском, кратко, с трейлером `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

---

### Task 1: Модель, заметка и дек звуков (чистые функции)

**Files:**
- Modify: `deck/build_deck.py`
- Test: `tests/python/test_build_deck.py`

**Interfaces:**
- Produces:
  - `SOUND_MODEL_ID` (int), `SOUND_DECK_ID` (int)
  - `SOUND_MODEL` (genanki.Model) — поля `[symbol, word, ipa, hint, audio]`, шаблоны `[Reading, Listening]`
  - `sound_to_note(sound: dict) -> genanki.Note`
  - `sound_deck() -> genanki.Deck`

- [ ] **Step 1: Написать падающие тесты**

В конец `tests/python/test_build_deck.py` добавить:

```python
def test_sound_model_distinct_with_reading_and_listening():
    assert bd.SOUND_MODEL_ID != bd.MODEL_ID
    assert [t["name"] for t in bd.SOUND_MODEL.templates] == ["Reading", "Listening"]
    assert [f["name"] for f in bd.SOUND_MODEL.fields] == ["symbol", "word", "ipa", "hint", "audio"]


def test_sound_to_note_fields_and_stable_guid():
    s = {"id": "snd-ae", "category": "vowel", "symbol": "æ", "word": "cat", "ipa": "kæt", "hint": "Среднее «э»/«а»"}
    note = bd.sound_to_note(s)
    assert note.fields == ["æ", "cat", "kæt", "Среднее «э»/«а»", "[sound:tolya_snd-ae.mp3]"]
    assert bd.sound_to_note(s).guid == note.guid  # детерминированный guid


def test_sound_deck_name_and_stable_id():
    d = bd.sound_deck()
    assert "Транскрипция" in d.name
    assert d.deck_id == bd.SOUND_DECK_ID == bd.DECK_BASE_ID + 5
    assert d.deck_id != bd.week_deck(1).deck_id
```

- [ ] **Step 2: Запустить — убедиться, что падают**

Run: `python -m pytest tests/python/test_build_deck.py -q`
Expected: 3 новых теста FAIL (`AttributeError: ... has no attribute 'SOUND_MODEL_ID'` и т.п.); существующие — PASS.

- [ ] **Step 3: Реализовать модель и константы**

В `deck/build_deck.py`, после блока определения `MODEL = genanki.Model(...)` (после его закрывающей скобки), добавить:

```python
SOUND_MODEL_ID = 1607392320
SOUND_DECK_ID = DECK_BASE_ID + 5

SOUND_MODEL = genanki.Model(
    SOUND_MODEL_ID,
    "Толя · Звуки (транскрипция)",
    fields=[{"name": "symbol"}, {"name": "word"}, {"name": "ipa"}, {"name": "hint"}, {"name": "audio"}],
    templates=[
        {"name": "Reading",
         "qfmt": '<div class="ipa">[{{ipa}}]</div>',
         "afmt": '{{FrontSide}}<hr><div class="en">{{word}}</div>{{audio}}'
                 '<div class="sym">{{symbol}}</div><div class="ex">{{hint}}</div>'},
        {"name": "Listening",
         "qfmt": '{{audio}}',
         "afmt": '{{FrontSide}}<hr><div class="en">{{word}}</div>'
                 '<div class="ipa">[{{ipa}}]</div><div class="sym">{{symbol}}</div>'
                 '<div class="ex">{{hint}}</div>'},
    ],
    css=".card{font-family:system-ui,sans-serif;font-size:22px;text-align:center;color:#222}"
        ".en{font-weight:600}.ipa{font-family:ui-monospace,monospace;color:#c2410c}"
        ".sym{font-size:34px;font-weight:600;margin-top:6px}.ex{font-size:16px;color:#888;margin-top:8px}",
)
```

- [ ] **Step 4: Реализовать `sound_to_note` и `sound_deck`**

В `deck/build_deck.py`, после функции `phrase_to_note` (перед `image_files_for`), добавить:

```python
def sound_to_note(sound):
    audio_field = "[sound:" + audio_filename(sound["id"]) + "]"
    return genanki.Note(
        model=SOUND_MODEL,
        fields=[sound["symbol"], sound["word"], sound["ipa"], sound["hint"], audio_field],
        guid=genanki.guid_for(sound["id"]),
    )


def sound_deck():
    return genanki.Deck(SOUND_DECK_ID, "Толя · Английский A1::Транскрипция")
```

- [ ] **Step 5: Запустить — убедиться, что проходят**

Run: `python -m pytest tests/python/test_build_deck.py -q`
Expected: PASS (все, включая 3 новых и существующие).

- [ ] **Step 6: Коммит**

```bash
git add deck/build_deck.py tests/python/test_build_deck.py
git commit -m "$(printf 'Колода: модель и дек звуков транскрипции (TDD)\n\nВторая genanki-модель SOUND_MODEL (symbol/word/ipa/hint/audio, шаблоны Reading+Listening) с отдельными SOUND_MODEL_ID/SOUND_DECK_ID; sound_to_note со стабильным guid и sound_deck «...::Транскрипция». Существующая MODEL и карточки фраз не тронуты.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 2: Интеграция в `build()`, README, пересборка колоды

**Files:**
- Modify: `deck/build_deck.py` (функция `build`)
- Modify: `README.md`
- Rebuild: `dist/tolya_a1.apkg`

**Interfaces:**
- Consumes: `SOUND_MODEL`, `sound_to_note`, `sound_deck` (Task 1); существующие `sound_audio_jobs`, `synthesize`, `AUDIO_DIR`, `audio_filename`, `decks`, `media_files`.

- [ ] **Step 1: Встроить саб-колоду в `build()`**

В `deck/build_deck.py`, в функции `build()`, найти:

```python
    for job in sound_audio_jobs(data):
        if not os.path.exists(job["out"]):
            asyncio.run(synthesize(job["word"], job["out"], job["voice"]))

    pkg = genanki.Package([decks[w] for w in (1, 2, 3, 4)])
```

и заменить на:

```python
    for job in sound_audio_jobs(data):
        if not os.path.exists(job["out"]):
            asyncio.run(synthesize(job["word"], job["out"], job["voice"]))

    snd_deck = sound_deck()
    for s in data["transcription"]["sounds"]:
        snd_deck.add_note(sound_to_note(s))
        media_files.append(os.path.join(AUDIO_DIR, audio_filename(s["id"])))

    pkg = genanki.Package([decks[w] for w in (1, 2, 3, 4)] + [snd_deck])
```

- [ ] **Step 2: Пересобрать колоду (нужен интернет, но mp3 уже есть → синтез пропускается)**

Run: `python deck/build_deck.py`
Expected: `wrote dist/tolya_a1.apkg` в stderr (шум `ConnectionResetError` на Windows-выходе безобиден). 44 mp3 звуков уже на месте → новый синтез не запускается.

- [ ] **Step 3: Проверить, что в `.apkg` есть саб-колода с 88 карточками**

Run:
```bash
python -c "
import zipfile, sqlite3, json, os, tempfile
d = tempfile.mkdtemp()
with zipfile.ZipFile('dist/tolya_a1.apkg') as z: z.extract('collection.anki2', d)
con = sqlite3.connect(os.path.join(d, 'collection.anki2'))
decks = json.loads(con.execute('SELECT decks FROM col').fetchone()[0])
by_name = {v['name']: k for k, v in decks.items()}
name = 'Толя · Английский A1::Транскрипция'
assert name in by_name, sorted(by_name)
did = int(by_name[name])
n = con.execute('SELECT COUNT(*) FROM cards WHERE did=?', (did,)).fetchone()[0]
print('Транскрипция cards:', n)
assert n == 88, n
print('OK')
"
```
Expected: `Транскрипция cards: 88` и `OK`.

- [ ] **Step 4: Обновить README**

В `README.md` обновить счётчики и описание (всего фразовых: 331 заметка / 728 карточек; + звуки: 44 заметки / 88 карточек → 375 / 816):
- Заменить в файле `331` → `375` и `728` → `816` (по два вхождения каждого — в верхнем абзаце и в разделе «Что внутри»).
- В разделе «Что внутри», после списка трёх типов карточек фраз, добавить абзац:

```markdown
Плюс саб-колода **«Транскрипция»** — 44 звука × 2 карточки (88 шт.): **Reading** (видишь транскрипцию `[kæt]` → вспоминаешь слово + слушаешь озвучку) и **Listening** (слышишь слово → вспоминаешь транскрипцию). Озвучка — голос en-US-JennyNeural.
```

- [ ] **Step 5: Полный прогон тестов**

Run: `python -m pytest -q && node --test tests/js`
Expected: всё PASS (pytest включая тесты колоды, node без регрессий).

- [ ] **Step 6: Коммит**

```bash
git add deck/build_deck.py README.md dist/tolya_a1.apkg
git commit -m "$(printf 'Колода: саб-колода «Транскрипция» (88 карточек) в общей колоде\n\nbuild() добавляет дек звуков из transcription.sounds, кладёт готовые mp3 в media и включает саб-колоду в Package рядом с неделями 1-4. README: счётчики 331/728 → 375/816 и описание карточек Reading/Listening. Колода пересобрана; саб-колода содержит 88 карточек.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Покрытие спецификации (self-review)

- §3 Модель звуков (SOUND_MODEL, шаблоны Reading/Listening, поля, css) → Task 1 (Step 3) + тесты (Step 1).
- §4 Заметка и саб-колода (sound_to_note, sound_deck, guid, ID) → Task 1 (Step 4) + тесты.
- §5 Интеграция в build() (заметки + media + Package) → Task 2 (Step 1).
- §6 Обработка ошибок → стабильные guid/ID (Task 1), mp3 генерятся до заметок (существующий цикл, Task 2 Step 1).
- §7 Тестирование → Task 1 (чистые unit-тесты) + Task 2 (Step 3 проверка 88 карточек, Step 5 полный прогон).
- §8 README → Task 2 (Step 4).
- §10 Файлы → build_deck.py, test_build_deck.py, README.md, пересборка apkg — распределены.
- §11 Критерии успеха → закрываются Task 2 (Step 3 проверкой + пересборкой).
