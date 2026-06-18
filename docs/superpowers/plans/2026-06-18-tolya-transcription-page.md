# Страница «Транскрипция» — План реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить страницу `transcription.html`, обучающую читать английскую транскрипцию IPA: видео, справочник на ~44 звука с озвучкой и интерактивный тренажёр с двумя режимами.

**Architecture:** Контент живёт в едином источнике правды `content/curriculum.json` (новый top-level блок `transcription`), валидируется `tools/curriculum.py`, утекает в `assets/js/data.js` через `tools/gen_data_js.py`. Рендер — `renderTranscription()` в `assets/js/app.js`, читающий `window.DATA`; вся «чистая» логика (пути аудио, группировка, генерация раундов тренажёра) — в `assets/js/logic.js` и тестируется через `node --test`. Озвучка слов-примеров — реальные mp3 из существующего `edge-tts`-пайплайна `deck/build_deck.py` с фоллбэком на `speechSynthesis`.

**Tech Stack:** Статический HTML/CSS/JS (без сборки, classic scripts, работает на `file://` и GitHub Pages), Python 3 + pytest + genanki + edge-tts, Node.js `node --test`.

## Global Constraints

- Сайт без сборки: classic `<script>`, должен работать с `file://` (никаких ES-модулей, fetch, import). — verbatim из конвенций проекта.
- Единый источник правды — `content/curriculum.json`; `assets/js/data.js` генерируется, не правится руками.
- Озвучка генерируется `edge-tts` (нужен интернет на пересборку); при сбое сети — BLOCKED, заглушками не подменять.
- Голос выбирается детерминированно `voice_for(id)` из существующего `VOICE_POOL` (6 en-US голосов); один id → один голос стабильно.
- Имя аудио: `tolya_<id>.mp3` в `assets/audio/` (через `audio_filename`); id звуков — с префиксом `snd-`, не пересекаются с id фраз.
- Категории звука: ровно `vowel | diphthong | consonant`.
- Видео — фасад `L.videoFacade({videoId, videoUrl})`; на `file://` открывает вкладку, на http встраивает iframe.
- Коммиты на русском, кратко, с трейлером `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

---

### Task 1: Чистые функции справочника и тренажёра в `logic.js`

**Files:**
- Modify: `assets/js/logic.js`
- Test: `tests/js/logic.test.js`

**Interfaces:**
- Produces:
  - `soundAudioSrc(sound)` → `string` (`"assets/audio/tolya_" + sound.id + ".mp3"`)
  - `soundsByCategory(data)` → `{ vowel: Sound[], diphthong: Sound[], consonant: Sound[] }`
  - `buildTrainerRound(sounds, mode, targetIndex, distractorIndices, answerPos)` → `{ mode, prompt, promptAudio, options, answerIndex, answerAudio, answerWord }`
  - `isTrainerAnswerCorrect(round, choiceIndex)` → `boolean`
  - где `Sound = { id, category, symbol, word, ipa, hint, examples? }`, `mode ∈ {"read","listen"}`.

- [ ] **Step 1: Написать падающие тесты**

В конец `tests/js/logic.test.js` добавить:

```js
test("soundAudioSrc builds the sound mp3 path", () => {
  assert.strictEqual(L.soundAudioSrc({ id: "snd-ae" }), "assets/audio/tolya_snd-ae.mp3");
  assert.strictEqual(L.soundAudioSrc({ id: "snd-th" }), "assets/audio/tolya_snd-th.mp3");
});

test("soundsByCategory groups sounds preserving order, tolerates empty", () => {
  const data = { transcription: { sounds: [
    { id: "snd-ae", category: "vowel" },
    { id: "snd-p", category: "consonant" },
    { id: "snd-ai", category: "diphthong" },
    { id: "snd-i", category: "vowel" }
  ] } };
  const g = L.soundsByCategory(data);
  assert.deepStrictEqual(g.vowel.map(s => s.id), ["snd-ae", "snd-i"]);
  assert.deepStrictEqual(g.consonant.map(s => s.id), ["snd-p"]);
  assert.deepStrictEqual(g.diphthong.map(s => s.id), ["snd-ai"]);
  assert.deepStrictEqual(L.soundsByCategory({}), { vowel: [], diphthong: [], consonant: [] });
});

const SND = [
  { id: "snd-ae", category: "vowel", symbol: "æ", word: "cat", ipa: "kæt" },
  { id: "snd-i", category: "vowel", symbol: "ɪ", word: "sit", ipa: "sɪt" },
  { id: "snd-e", category: "vowel", symbol: "e", word: "bed", ipa: "bed" }
];

test("buildTrainerRound read mode: prompt is ipa, options are words", () => {
  const r = L.buildTrainerRound(SND, "read", 0, [1, 2], 1);
  assert.strictEqual(r.mode, "read");
  assert.strictEqual(r.prompt, "kæt");
  assert.strictEqual(r.promptAudio, null);
  assert.deepStrictEqual(r.options, ["sit", "cat", "bed"]);
  assert.strictEqual(r.answerIndex, 1);
  assert.strictEqual(r.options[r.answerIndex], "cat");
  assert.strictEqual(r.answerAudio, "assets/audio/tolya_snd-ae.mp3");
  assert.strictEqual(r.answerWord, "cat");
});

test("buildTrainerRound listen mode: prompt is word + audio, options are ipa", () => {
  const r = L.buildTrainerRound(SND, "listen", 0, [1, 2], 0);
  assert.strictEqual(r.mode, "listen");
  assert.strictEqual(r.prompt, "cat");
  assert.strictEqual(r.promptAudio, "assets/audio/tolya_snd-ae.mp3");
  assert.deepStrictEqual(r.options, ["kæt", "sɪt", "bed"]);
  assert.strictEqual(r.answerIndex, 0);
  assert.strictEqual(r.answerWord, "cat");
});

test("isTrainerAnswerCorrect checks answerIndex", () => {
  const r = { answerIndex: 2 };
  assert.strictEqual(L.isTrainerAnswerCorrect(r, 2), true);
  assert.strictEqual(L.isTrainerAnswerCorrect(r, 0), false);
});
```

- [ ] **Step 2: Запустить тесты — убедиться, что падают**

Run: `node --test tests/js`
Expected: FAIL (`L.soundAudioSrc is not a function` и т.п.)

- [ ] **Step 3: Реализовать функции**

В `assets/js/logic.js`, после функции `audioSrc` (перед объявлением `var api = {`), добавить:

```js
  function soundAudioSrc(sound) {
    return "assets/audio/tolya_" + sound.id + ".mp3";
  }

  function soundsByCategory(data) {
    var groups = { vowel: [], diphthong: [], consonant: [] };
    (((data || {}).transcription || {}).sounds || []).forEach(function (s) {
      if (groups[s.category]) groups[s.category].push(s);
    });
    return groups;
  }

  function buildTrainerRound(sounds, mode, targetIndex, distractorIndices, answerPos) {
    var target = sounds[targetIndex];
    var valueOf = mode === "listen"
      ? function (s) { return s.ipa; }
      : function (s) { return s.word; };
    var options = distractorIndices.map(function (i) { return valueOf(sounds[i]); });
    options.splice(answerPos, 0, valueOf(target));
    return {
      mode: mode,
      prompt: mode === "listen" ? target.word : target.ipa,
      promptAudio: mode === "listen" ? soundAudioSrc(target) : null,
      options: options,
      answerIndex: answerPos,
      answerAudio: soundAudioSrc(target),
      answerWord: target.word
    };
  }

  function isTrainerAnswerCorrect(round, choiceIndex) {
    return choiceIndex === round.answerIndex;
  }
```

В объект `var api = { ... }` добавить ключи (после `audioSrc: audioSrc`):

```js
    audioSrc: audioSrc,
    soundAudioSrc: soundAudioSrc,
    soundsByCategory: soundsByCategory,
    buildTrainerRound: buildTrainerRound,
    isTrainerAnswerCorrect: isTrainerAnswerCorrect
```

(не забудь запятую после `audioSrc: audioSrc`).

- [ ] **Step 4: Запустить тесты — убедиться, что проходят**

Run: `node --test tests/js`
Expected: PASS (все тесты, включая существующие).

- [ ] **Step 5: Коммит**

```bash
git add assets/js/logic.js tests/js/logic.test.js
git commit -m "$(printf 'logic.js: функции справочника и тренажёра транскрипции (TDD)\n\nsoundAudioSrc/soundsByCategory/buildTrainerRound/isTrainerAnswerCorrect — чистые, вся случайность вынесена в аргументы для детерминированного теста.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 2: Контент транскрипции в `curriculum.json` + регенерация `data.js`

**Files:**
- Modify: `content/curriculum.json` (новый top-level ключ `transcription`)
- Modify: `assets/js/data.js` (регенерируется командой, не руками)
- Test: `tests/python/test_real_content.py`

**Interfaces:**
- Produces: `data["transcription"] = { intro, video:{videoId,videoUrl}, sounds:[{id,category,symbol,word,ipa,hint,examples?}] }` — 44 звука (12 vowel + 8 diphthong + 24 consonant). Используется Task 3 (валидация), Task 5 (озвучка), Task 6/7 (рендер).

- [ ] **Step 1: Написать падающий тест на реальный контент**

В конец `tests/python/test_real_content.py` добавить:

```python
def test_transcription_block_authored():
    data = load_curriculum("content/curriculum.json")
    tr = data["transcription"]
    assert tr["video"]["videoId"]
    assert tr["intro"].strip()
    sounds = tr["sounds"]
    assert len(sounds) >= 44
    cats = {s["category"] for s in sounds}
    assert cats == {"vowel", "diphthong", "consonant"}
    for s in sounds:
        for k in ("id", "symbol", "word", "ipa", "hint"):
            assert isinstance(s[k], str) and s[k].strip(), f"sound {s.get('id')} bad {k}"
    ids = [s["id"] for s in sounds]
    assert len(ids) == len(set(ids))
```

- [ ] **Step 2: Запустить тест — убедиться, что падает**

Run: `python -m pytest tests/python/test_real_content.py::test_transcription_block_authored -v`
Expected: FAIL (`KeyError: 'transcription'`).

- [ ] **Step 3: Добавить блок `transcription` в `content/curriculum.json`**

Добавить как новый top-level ключ (например, после `"ankiGuide": {...}` — поставь запятую после закрывающей скобки `ankiGuide`). Вставить целиком:

```json
"transcription": {
  "intro": "Транскрипция — это значки в [квадратных скобках], которыми в словаре записано, как слово звучит. Зная их, ты прочитаешь и произнесёшь любое новое слово, даже не слыша его. Ниже — все звуки английского с примером и озвучкой, а потом — тренажёр.",
  "video": { "videoId": "wpulXyoMik8", "videoUrl": "https://www.youtube.com/watch?v=wpulXyoMik8" },
  "sounds": [
    { "id": "snd-i",  "category": "vowel", "symbol": "ɪ",  "word": "sit",  "ipa": "sɪt",  "hint": "Краткое расслабленное «и»" },
    { "id": "snd-ii", "category": "vowel", "symbol": "iː", "word": "see",  "ipa": "siː",  "hint": "Долгое «и-и»" },
    { "id": "snd-e",  "category": "vowel", "symbol": "e",  "word": "bed",  "ipa": "bed",  "hint": "Звук «э» как в «эти»" },
    { "id": "snd-ae", "category": "vowel", "symbol": "æ",  "word": "cat",  "ipa": "kæt",  "hint": "Среднее между «э» и «а», широкий рот" },
    { "id": "snd-uh", "category": "vowel", "symbol": "ʌ",  "word": "cup",  "ipa": "kʌp",  "hint": "Короткое «а» под ударением" },
    { "id": "snd-aa", "category": "vowel", "symbol": "ɑː", "word": "arm",  "ipa": "ɑːm",  "hint": "Долгое заднее «а-а», рот широко открыт" },
    { "id": "snd-o",  "category": "vowel", "symbol": "ɒ",  "word": "hot",  "ipa": "hɒt",  "hint": "Короткое «о» с округлёнными губами (брит.)" },
    { "id": "snd-oo", "category": "vowel", "symbol": "ɔː", "word": "saw",  "ipa": "sɔː",  "hint": "Долгое «о-о», губы округлены" },
    { "id": "snd-u",  "category": "vowel", "symbol": "ʊ",  "word": "book", "ipa": "bʊk",  "hint": "Краткое «у»" },
    { "id": "snd-uu", "category": "vowel", "symbol": "uː", "word": "blue", "ipa": "bluː", "hint": "Долгое «у-у», губы трубочкой" },
    { "id": "snd-er", "category": "vowel", "symbol": "ɜː", "word": "bird", "ipa": "bɜːd", "hint": "Долгий «ё»-образный звук без «р» (брит.)" },
    { "id": "snd-schwa", "category": "vowel", "symbol": "ə", "word": "ago", "ipa": "əgəʊ", "hint": "Нейтральный безударный «э» — самый частый звук" },

    { "id": "snd-ei", "category": "diphthong", "symbol": "eɪ", "word": "day", "ipa": "deɪ", "hint": "«эй» — скольжение от «э» к «и»" },
    { "id": "snd-ai", "category": "diphthong", "symbol": "aɪ", "word": "my",  "ipa": "maɪ", "hint": "«ай»" },
    { "id": "snd-oi", "category": "diphthong", "symbol": "ɔɪ", "word": "boy", "ipa": "bɔɪ", "hint": "«ой»" },
    { "id": "snd-au", "category": "diphthong", "symbol": "aʊ", "word": "now", "ipa": "naʊ", "hint": "«ау»" },
    { "id": "snd-ou", "category": "diphthong", "symbol": "əʊ", "word": "go",  "ipa": "gəʊ", "hint": "«эу» — от нейтрального к «у» (брит.)" },
    { "id": "snd-ia", "category": "diphthong", "symbol": "ɪə", "word": "ear", "ipa": "ɪə",  "hint": "«иэ» с лёгким скольжением" },
    { "id": "snd-ea", "category": "diphthong", "symbol": "eə", "word": "air", "ipa": "eə",  "hint": "«эа», открытый звук" },
    { "id": "snd-ua", "category": "diphthong", "symbol": "ʊə", "word": "tour","ipa": "tʊə", "hint": "«уэ»" },

    { "id": "snd-p",  "category": "consonant", "symbol": "p",  "word": "pen",   "ipa": "pen",   "hint": "«п» с придыханием в начале слова" },
    { "id": "snd-b",  "category": "consonant", "symbol": "b",  "word": "bad",   "ipa": "bæd",   "hint": "«б», звонкий" },
    { "id": "snd-t",  "category": "consonant", "symbol": "t",  "word": "tea",   "ipa": "tiː",   "hint": "«т», кончик языка у бугорков за зубами" },
    { "id": "snd-d",  "category": "consonant", "symbol": "d",  "word": "dog",   "ipa": "dɒg",   "hint": "«д», звонкий" },
    { "id": "snd-k",  "category": "consonant", "symbol": "k",  "word": "key",   "ipa": "kiː",   "hint": "«к» с придыханием" },
    { "id": "snd-g",  "category": "consonant", "symbol": "g",  "word": "gas",   "ipa": "gæs",   "hint": "«г», звонкий" },
    { "id": "snd-ch", "category": "consonant", "symbol": "tʃ", "word": "cheese","ipa": "tʃiːz", "hint": "«ч»" },
    { "id": "snd-dzh","category": "consonant", "symbol": "dʒ", "word": "jam",   "ipa": "dʒæm",  "hint": "«дж», звонкий" },
    { "id": "snd-f",  "category": "consonant", "symbol": "f",  "word": "fish",  "ipa": "fɪʃ",   "hint": "«ф»" },
    { "id": "snd-v",  "category": "consonant", "symbol": "v",  "word": "van",   "ipa": "væn",   "hint": "«в»" },
    { "id": "snd-th", "category": "consonant", "symbol": "θ",  "word": "thin",  "ipa": "θɪn",   "hint": "Глухой межзубный: язык между зубами, «с»-образно" },
    { "id": "snd-dh", "category": "consonant", "symbol": "ð",  "word": "this",  "ipa": "ðɪs",   "hint": "Звонкий межзубный: язык между зубами, «з»-образно" },
    { "id": "snd-s",  "category": "consonant", "symbol": "s",  "word": "sun",   "ipa": "sʌn",   "hint": "«с»" },
    { "id": "snd-z",  "category": "consonant", "symbol": "z",  "word": "zoo",   "ipa": "zuː",   "hint": "«з»" },
    { "id": "snd-sh", "category": "consonant", "symbol": "ʃ",  "word": "shop",  "ipa": "ʃɒp",   "hint": "«ш», мягче русского" },
    { "id": "snd-zh", "category": "consonant", "symbol": "ʒ",  "word": "vision","ipa": "vɪʒən", "hint": "«ж», мягкий" },
    { "id": "snd-h",  "category": "consonant", "symbol": "h",  "word": "hat",   "ipa": "hæt",   "hint": "Лёгкий выдох «х»" },
    { "id": "snd-m",  "category": "consonant", "symbol": "m",  "word": "man",   "ipa": "mæn",   "hint": "«м»" },
    { "id": "snd-n",  "category": "consonant", "symbol": "n",  "word": "no",    "ipa": "nəʊ",   "hint": "«н»" },
    { "id": "snd-ng", "category": "consonant", "symbol": "ŋ",  "word": "sing",  "ipa": "sɪŋ",   "hint": "Носовой «н» задней частью языка (как «нг»)" },
    { "id": "snd-l",  "category": "consonant", "symbol": "l",  "word": "leg",   "ipa": "leg",   "hint": "«л»" },
    { "id": "snd-r",  "category": "consonant", "symbol": "r",  "word": "red",   "ipa": "red",   "hint": "«р» без вибрации, язык назад" },
    { "id": "snd-w",  "category": "consonant", "symbol": "w",  "word": "wet",   "ipa": "wet",   "hint": "«у»-образный согласный, губы трубочкой" },
    { "id": "snd-y",  "category": "consonant", "symbol": "j",  "word": "yes",   "ipa": "jes",   "hint": "«й»" }
  ]
}
```

- [ ] **Step 4: Регенерировать `data.js` и прогнать тест**

Run:
```bash
python -m tools.gen_data_js && python -m pytest tests/python/test_real_content.py -v
```
Expected: `wrote assets/js/data.js` в stderr; все тесты PASS. (На этом шаге `validate_curriculum` ещё не требует `transcription`, но игнорирует лишний ключ — существующие проверки проходят.)

- [ ] **Step 5: Коммит**

```bash
git add content/curriculum.json assets/js/data.js tests/python/test_real_content.py
git commit -m "$(printf 'Контент: блок transcription — 44 звука IPA, видео, интро (TDD)\n\n12 гласных + 8 дифтонгов + 24 согласных, у каждого symbol/word/ipa/hint; видео wpulXyoMik8. data.js регенерирован из единого источника правды.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 3: Валидация блока `transcription` в `curriculum.py`

**Files:**
- Modify: `tools/curriculum.py`
- Modify: `tests/python/fixtures/minimal_valid.json`
- Test: `tests/python/test_curriculum.py`

**Interfaces:**
- Consumes: структуру `transcription` из Task 2.
- Produces: `validate_curriculum` теперь требует валидный блок `transcription` (бросает `ValueError` при нарушении).

- [ ] **Step 1: Добавить блок `transcription` в фикстуру**

В `tests/python/fixtures/minimal_valid.json` добавить top-level ключ (после `"ankiGuide": {...}`, не забудь запятую):

```json
"transcription": {
  "intro": "Транскрипция — значки в [скобках].",
  "video": { "videoId": "dummy", "videoUrl": "https://www.youtube.com/watch?v=dummy" },
  "sounds": [
    { "id": "snd-ae", "category": "vowel", "symbol": "æ", "word": "cat", "ipa": "kæt", "hint": "Короткое «э»" },
    { "id": "snd-ai", "category": "diphthong", "symbol": "aɪ", "word": "my", "ipa": "maɪ", "hint": "«ай»" },
    { "id": "snd-p", "category": "consonant", "symbol": "p", "word": "pen", "ipa": "pen", "hint": "«п»" }
  ]
}
```

- [ ] **Step 2: Написать падающие тесты валидации**

В конец `tests/python/test_curriculum.py` добавить:

```python
def test_transcription_block_required():
    data = load_fix()
    del data["transcription"]
    with pytest.raises(ValueError, match="transcription"):
        validate_curriculum(data)


def test_transcription_bad_category_fails():
    data = load_fix()
    data["transcription"]["sounds"][0]["category"] = "nope"
    with pytest.raises(ValueError, match="category"):
        validate_curriculum(data)


def test_transcription_sound_missing_field_fails():
    data = load_fix()
    del data["transcription"]["sounds"][0]["ipa"]
    with pytest.raises(ValueError, match="ipa"):
        validate_curriculum(data)


def test_duplicate_transcription_sound_id_fails():
    data = load_fix()
    dup = dict(data["transcription"]["sounds"][0])
    data["transcription"]["sounds"].append(dup)
    with pytest.raises(ValueError, match="duplicate transcription sound id"):
        validate_curriculum(data)
```

- [ ] **Step 3: Запустить — убедиться, что падают**

Run: `python -m pytest tests/python/test_curriculum.py -v`
Expected: 4 новых теста FAIL (ValueError не бросается, т.к. валидации ещё нет); существующие — PASS.

- [ ] **Step 4: Реализовать валидацию**

В `tools/curriculum.py`:

1. В список `TOP_LEVEL_KEYS` добавить `"transcription"`:
```python
TOP_LEVEL_KEYS = ["meta", "dailyRoutine", "weeks", "phrases", "grammarTopics", "decks", "ankiGuide", "transcription"]
```

2. В функции `validate_curriculum`, перед финальным `return True`, добавить:
```python
    tr = data["transcription"]
    for k in ("video", "sounds"):
        _require(k in tr, f"transcription missing {k}")
    for k in ("videoId", "videoUrl"):
        _require(k in tr["video"], f"transcription.video missing {k}")
    _require(len(tr["sounds"]) >= 1, "transcription needs at least 1 sound")
    valid_categories = {"vowel", "diphthong", "consonant"}
    sound_ids = set()
    for s in tr["sounds"]:
        for k in ("id", "category", "symbol", "word", "ipa", "hint"):
            _require(k in s, f"transcription sound missing {k}")
        _require(s["category"] in valid_categories,
                 f"transcription sound {s['id']} bad category: {s['category']}")
        _require(s["id"] not in sound_ids, f"duplicate transcription sound id: {s['id']}")
        sound_ids.add(s["id"])
        if "examples" in s:
            _require(isinstance(s["examples"], list) and all(isinstance(x, str) for x in s["examples"]),
                     f"transcription sound {s['id']} examples must be a list of strings")
```

- [ ] **Step 5: Запустить все Python-тесты — убедиться, что проходят**

Run: `python -m pytest -q`
Expected: PASS (включая `test_minimal_fixture_is_valid`, `test_real_content_validates` и 4 новых).

- [ ] **Step 6: Коммит**

```bash
git add tools/curriculum.py tests/python/fixtures/minimal_valid.json tests/python/test_curriculum.py
git commit -m "$(printf 'Валидатор: проверка блока transcription (TDD)\n\nTOP_LEVEL_KEYS += transcription; требуем video{videoId,videoUrl} и sounds с id/category(vowel|diphthong|consonant)/symbol/word/ipa/hint, уникальные id, examples — список строк. Фикстура дополнена блоком.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 4: Линк-чекер видит видео транскрипции

**Files:**
- Modify: `tools/check_links.py`
- Test: `tests/python/test_check_links.py`

**Interfaces:**
- Consumes: `data["transcription"]["video"]["videoUrl"]`.
- Produces: `extract_urls(data)` включает URL видео транскрипции.

- [ ] **Step 1: Написать падающий тест**

В конец `tests/python/test_check_links.py` добавить:

```python
def test_extract_urls_includes_transcription_video():
    data = {"transcription": {"video": {"videoUrl": "https://youtu.be/t"}}}
    assert "https://youtu.be/t" in extract_urls(data)
```

- [ ] **Step 2: Запустить — убедиться, что падает**

Run: `python -m pytest tests/python/test_check_links.py::test_extract_urls_includes_transcription_video -v`
Expected: FAIL (URL не собирается).

- [ ] **Step 3: Реализовать**

В `tools/check_links.py`, в функции `extract_urls`, после блока с `ankiGuide` (перед циклом по `decks`/перед дедупликацией) добавить:

```python
    tr = data.get("transcription", {})
    if tr.get("video", {}).get("videoUrl"):
        urls.append(tr["video"]["videoUrl"])
```

- [ ] **Step 4: Запустить — убедиться, что проходят (включая старый тест)**

Run: `python -m pytest tests/python/test_check_links.py -v`
Expected: PASS (старый `test_extract_urls_collects_all_external_links` тоже зелёный — он без `transcription`, `.get()` отдаёт `{}`).

- [ ] **Step 5: Проверить реальную ссылку видео**

Run: `python -m tools.check_links`
Expected: в stderr `OK 200 https://www.youtube.com/watch?v=wpulXyoMik8` среди прочих, exit 0.
Если видео отдаёт не 200 — заменить в `content/curriculum.json` на запасное `y7nvDHSDTqk` (`https://www.youtube.com/watch?v=y7nvDHSDTqk`), перегенерировать `data.js` (`python -m tools.gen_data_js`) и повторить.

- [ ] **Step 6: Коммит**

```bash
git add tools/check_links.py tests/python/test_check_links.py
git commit -m "$(printf 'Линк-чекер: проверяет видео транскрипции (TDD)\n\nextract_urls добавляет transcription.video.videoUrl через .get(), чтобы протухшее видео ловилось check_links; старый тест без блока остаётся зелёным.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 5: Озвучка слов-примеров в `build_deck.py`

**Files:**
- Modify: `deck/build_deck.py`
- Test: `tests/python/test_build_deck.py`

**Interfaces:**
- Consumes: `data["transcription"]["sounds"]`, существующие `audio_filename`, `voice_for`, `AUDIO_DIR`, `synthesize`.
- Produces: `sound_audio_jobs(data)` → `list[{"word": str, "out": str, "voice": str}]`; `build()` синтезирует недостающие mp3 звуков в `assets/audio/`.

- [ ] **Step 1: Написать падающие тесты (чистая логика, без сети)**

В конец `tests/python/test_build_deck.py` добавить:

```python
def test_sound_audio_filename_is_stable():
    assert bd.audio_filename("snd-ae") == "tolya_snd-ae.mp3"


def test_sound_audio_jobs_map_words_to_paths_and_voices():
    data = {"transcription": {"sounds": [
        {"id": "snd-ae", "category": "vowel", "symbol": "æ", "word": "cat", "ipa": "kæt", "hint": "x"},
        {"id": "snd-p", "category": "consonant", "symbol": "p", "word": "pen", "ipa": "pen", "hint": "y"}
    ]}}
    jobs = bd.sound_audio_jobs(data)
    assert [j["word"] for j in jobs] == ["cat", "pen"]
    assert jobs[0]["out"].endswith("tolya_snd-ae.mp3")
    assert "assets/audio" in jobs[0]["out"].replace("\\", "/")
    assert all(j["voice"] in bd.VOICE_POOL for j in jobs)


def test_sound_audio_jobs_empty_without_transcription():
    assert bd.sound_audio_jobs({}) == []
```

- [ ] **Step 2: Запустить — убедиться, что падают**

Run: `python -m pytest tests/python/test_build_deck.py -v`
Expected: `test_sound_audio_jobs_*` FAIL (`AttributeError: module 'deck.build_deck' has no attribute 'sound_audio_jobs'`); `test_sound_audio_filename_is_stable` PASS (имя уже стабильно).

- [ ] **Step 3: Реализовать планировщик и подключить к сборке**

В `deck/build_deck.py`:

1. После функции `voice_for` (перед `week_deck`) добавить:
```python
def sound_audio_jobs(data):
    jobs = []
    for s in data.get("transcription", {}).get("sounds", []):
        out = os.path.join(AUDIO_DIR, audio_filename(s["id"]))
        jobs.append({"word": s["word"], "out": out, "voice": voice_for(s["id"])})
    return jobs
```

2. В функции `build()`, после цикла `for p in data["phrases"]:` и перед `pkg = genanki.Package(...)`, добавить:
```python
    for job in sound_audio_jobs(data):
        if not os.path.exists(job["out"]):
            asyncio.run(synthesize(job["word"], job["out"], job["voice"]))
```
(Эти mp3 — ассеты сайта, в колоду как заметки не добавляются.)

- [ ] **Step 4: Запустить — убедиться, что проходят**

Run: `python -m pytest tests/python/test_build_deck.py -v`
Expected: PASS (все, включая существующие).

- [ ] **Step 5: Коммит**

```bash
git add deck/build_deck.py tests/python/test_build_deck.py
git commit -m "$(printf 'Сборщик: озвучка слов-примеров транскрипции (TDD)\n\nЧистый sound_audio_jobs(data) маппит звук→{word,out,voice}; build() досинтезирует недостающие tolya_snd-*.mp3 в assets/audio. Тесты — без сети. Сами mp3 генерируются отдельной задачей.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 6: Страница, навигация и блок «Разбор»

**Files:**
- Create: `transcription.html`
- Modify: `index.html`, `lesson.html`, `anki.html`, `decks.html` (навигация)
- Modify: `assets/js/app.js` (рендерер `renderTranscription`, регистрация в `renderers`)
- Modify: `assets/css/styles.css` (стили таблицы звуков)

**Interfaces:**
- Consumes: `DATA.transcription`, `L.soundsByCategory`, `L.soundAudioSrc`, `L.videoFacade`, существующие `embed`, `.play`-обработчик.
- Produces: страница `data-page="transcription"` с интро, видео и таблицей «Разбор»; пустой контейнер `<div id="trainer"></div>` для Task 7.

- [ ] **Step 1: Создать `transcription.html`**

Создать файл `transcription.html` (копия `anki.html` с новой навигацией и `data-page`):

```html
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Транскрипция · Толя учит английский</title>
<link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
<nav>
  <a href="index.html">Главная</a>
  <a href="transcription.html" class="active">Транскрипция</a>
  <a href="anki.html">Anki</a>
  <a href="decks.html">Колоды</a>
</nav>
<main id="app" data-page="transcription"></main>
<script src="assets/js/data.js"></script>
<script src="assets/js/logic.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Добавить пункт «Транскрипция» в навигацию остальных страниц**

В каждом из `index.html`, `lesson.html`, `anki.html`, `decks.html` — внутри `<nav>`, сразу после строки `<a href="index.html"...>Главная</a>`, добавить строку:
```html
  <a href="transcription.html">Транскрипция</a>
```
(на этих страницах — без `class="active"`; класс `active` у «Транскрипции» только в самом `transcription.html`).

- [ ] **Step 3: Реализовать `renderTranscription` и зарегистрировать рендерер**

В `assets/js/app.js`:

1. Добавить функцию (например, после `renderDecks`):
```js
  function renderTranscription() {
    var tr = DATA.transcription || {};
    var groups = L.soundsByCategory(DATA);
    var labels = { vowel: "Гласные", diphthong: "Дифтонги", consonant: "Согласные" };
    function chip(s) {
      return '<div class="sound-chip">' +
        '<button class="play" data-audio="' + L.escapeHtml(L.soundAudioSrc(s)) +
        '" data-say="' + L.escapeHtml(s.word) + '" aria-label="Произнести">▶</button>' +
        '<span class="symbol">' + L.escapeHtml(s.symbol) + '</span>' +
        '<span class="sw">' + L.escapeHtml(s.word) + ' <span class="ipa">[' + L.escapeHtml(s.ipa) + ']</span></span>' +
        '<span class="hint">' + L.escapeHtml(s.hint) + '</span></div>';
    }
    var table = ["vowel", "diphthong", "consonant"].map(function (cat) {
      if (!groups[cat].length) return "";
      return '<h3>' + labels[cat] + '</h3><div class="sound-grid">' +
        groups[cat].map(chip).join("") + '</div>';
    }).join("");
    app.innerHTML =
      "<h1>Транскрипция</h1>" +
      '<div class="card"><p>' + L.escapeHtml(tr.intro || "") + "</p></div>" +
      '<section class="card"><h3>Видео</h3>' + embed(tr.video || {}) + "</section>" +
      '<section class="card"><h2>Разбор</h2>' + table + "</section>" +
      '<section class="card"><h2>Тренировки</h2><div id="trainer"></div></section>';
  }
```

2. В объект `renderers` добавить ветку `transcription`:
```js
  var renderers = { home: renderProgram, anki: renderAnki, decks: renderDecks, lesson: renderLesson, transcription: renderTranscription };
```

- [ ] **Step 4: Добавить стили таблицы звуков**

В конец `assets/css/styles.css` добавить:
```css
.sound-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:.5rem; margin:.4rem 0 1rem; }
.sound-chip { border:1px solid var(--line); border-radius:10px; padding:.6rem; }
.sound-chip .play { margin-bottom:.35rem; }
.sound-chip .symbol { font-size:1.5rem; font-weight:600; margin-left:.3rem; vertical-align:middle; }
.sound-chip .sw { display:block; margin:.25rem 0; }
.ipa { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; color:var(--accent); }
.sound-chip .hint { font-size:.85rem; color:var(--muted); }
```

- [ ] **Step 5: Браузерный смоук**

Открыть `transcription.html` (через dev-сервер или `file://`). Проверить:
- видео-фасад показывает превью и по клику открывает вкладку (на `file://`) / встраивает (на http);
- три группы (Гласные / Дифтонги / Согласные) со всеми звуками, символ + слово + `[ipa]` + подсказка;
- кнопка ▶ на чипе играет mp3, а при отсутствии файла — фоллбэк `speechSynthesis` (звук есть в любом случае);
- в консоли нет ошибок.

(Если используешь preview-инструменты: `preview_start`, затем `preview_snapshot` для структуры и `preview_console_logs` для ошибок.)

- [ ] **Step 6: Коммит**

```bash
git add transcription.html index.html lesson.html anki.html decks.html assets/js/app.js assets/css/styles.css
git commit -m "$(printf 'Страница «Транскрипция»: навигация, видео и блок «Разбор»\n\nНовая transcription.html + пункт меню во всех страницах; renderTranscription рисует интро, видео-фасад и таблицу ~44 звуков с ▶-озвучкой (.play). Контейнер #trainer — под тренажёр следующей задачи.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 7: Интерактивный тренажёр (два режима)

**Files:**
- Modify: `assets/js/app.js` (состояние, `renderTrainer`, `nextRound`, обработчики, вызов из `renderTranscription`)
- Modify: `assets/css/styles.css` (стили тренажёра)

**Interfaces:**
- Consumes: `L.buildTrainerRound`, `L.isTrainerAnswerCorrect`, `DATA.transcription.sounds`, существующие `playPhrase`, `L.escapeHtml`.
- Produces: рабочий тренажёр в `#trainer` с тумблером режима, вариантами, счётом и кнопкой «Дальше».

- [ ] **Step 1: Добавить состояние и функции тренажёра в `app.js`**

В `assets/js/app.js`, внутри IIFE (например, сразу перед `renderTranscription`), добавить:

```js
  var trainerState = { mode: "read", correct: 0, total: 0, round: null };

  function randInt(n) { return Math.floor(Math.random() * n); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = randInt(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pickDistractorIndices(sounds, targetIndex, count) {
    var target = sounds[targetIndex], same = [], other = [];
    sounds.forEach(function (s, i) {
      if (i === targetIndex) return;
      (s.category === target.category ? same : other).push(i);
    });
    return shuffle(same).concat(shuffle(other)).slice(0, count);
  }

  function nextRound() {
    var sounds = (DATA.transcription || {}).sounds || [];
    if (sounds.length < 2) { trainerState.round = null; renderTrainer(); return; }
    var targetIndex = randInt(sounds.length);
    var distractors = pickDistractorIndices(sounds, targetIndex, 2);
    var answerPos = randInt(distractors.length + 1);
    trainerState.round = L.buildTrainerRound(sounds, trainerState.mode, targetIndex, distractors, answerPos);
    renderTrainer();
  }

  function renderTrainer() {
    var host = document.getElementById("trainer");
    if (!host) return;
    var r = trainerState.round;
    var modes =
      '<div class="trainer-modes">' +
      '<button class="tmode' + (trainerState.mode === "read" ? " on" : "") + '" data-mode="read">Транскрипция → слово</button>' +
      '<button class="tmode' + (trainerState.mode === "listen" ? " on" : "") + '" data-mode="listen">Слово → транскрипция</button>' +
      '</div>';
    if (!r) { host.innerHTML = modes + "<p>Недостаточно звуков для тренировки.</p>"; return; }
    var prompt = r.mode === "listen"
      ? '<button class="play big" data-audio="' + L.escapeHtml(r.promptAudio) + '" data-say="' + L.escapeHtml(r.prompt) +
        '" aria-label="Послушать">▶</button><span class="tword">' + L.escapeHtml(r.prompt) + "</span>"
      : '<span class="tprompt ipa">[' + L.escapeHtml(r.prompt) + "]</span>";
    var opts = r.options.map(function (o, i) {
      return '<button class="topt" data-i="' + i + '">' + L.escapeHtml(o) + "</button>";
    }).join("");
    host.innerHTML = modes +
      '<div class="trainer-prompt">' + prompt + "</div>" +
      '<div class="trainer-opts">' + opts + "</div>" +
      '<div class="trainer-foot"><span class="score">Верно: ' + trainerState.correct + " из " + trainerState.total + "</span>" +
      '<button class="btn tnext" type="button">Дальше →</button></div>';
  }
```

- [ ] **Step 2: Запускать первый раунд из `renderTranscription`**

В `renderTranscription` (Task 6), в самом конце функции, после присваивания `app.innerHTML = ...;`, добавить строку:
```js
    nextRound();
```

- [ ] **Step 3: Добавить обработчики кликов тренажёра**

В `assets/js/app.js`, внутри существующего `app.addEventListener("click", function (e) { ... })`, в самое начало тела обработчика (перед `var facade = ...`) добавить:

```js
    var tmode = e.target.closest(".tmode");
    if (tmode) { trainerState.mode = tmode.getAttribute("data-mode"); nextRound(); return; }
    var tnext = e.target.closest(".tnext");
    if (tnext) { nextRound(); return; }
    var topt = e.target.closest(".topt");
    if (topt) {
      var r = trainerState.round;
      if (!r || r.answered) return;
      r.answered = true;
      trainerState.total += 1;
      var ci = +topt.getAttribute("data-i");
      var host = topt.closest("#trainer");
      var buttons = host.querySelectorAll(".topt");
      if (L.isTrainerAnswerCorrect(r, ci)) {
        trainerState.correct += 1;
        topt.classList.add("ok");
      } else {
        topt.classList.add("bad");
        if (buttons[r.answerIndex]) buttons[r.answerIndex].classList.add("ok");
      }
      playPhrase(r.answerAudio, r.answerWord);
      var sc = host.querySelector(".score");
      if (sc) sc.textContent = "Верно: " + trainerState.correct + " из " + trainerState.total;
      return;
    }
```

(Кнопки вариантов имеют класс `topt`, а НЕ `quiz-opt`, поэтому существующий обработчик квиза их не перехватывает. Кнопка ▶ в режиме listen имеет класс `play` и обрабатывается существующей веткой `.play`.)

- [ ] **Step 4: Добавить стили тренажёра**

В конец `assets/css/styles.css` добавить:
```css
.trainer-modes { display:flex; gap:.5rem; margin-bottom:.75rem; flex-wrap:wrap; }
.tmode { padding:.4rem .7rem; border:1px solid var(--line); border-radius:8px; background:#fff; cursor:pointer; }
.tmode.on { background:var(--accent); color:#fff; border-color:var(--accent); }
.trainer-prompt { display:flex; gap:.5rem; align-items:center; justify-content:center; margin:1.25rem 0; min-height:2.5rem; }
.trainer-prompt .tprompt { font-size:2rem; }
.trainer-prompt .tword { font-size:1.5rem; font-weight:500; }
.play.big { width:48px; height:48px; flex:0 0 48px; font-size:1.1rem; }
.trainer-opts { display:flex; flex-wrap:wrap; gap:.5rem; justify-content:center; }
.topt { padding:.5rem .9rem; border:1px solid var(--line); border-radius:10px; background:#fff; cursor:pointer; font-size:1.05rem; }
.topt:hover { background:#f7f7f7; }
.topt.ok { border-color:var(--ok); background:#eaf7ee; }
.topt.bad { border-color:var(--bad); background:#fdeaea; }
.trainer-foot { display:flex; justify-content:space-between; align-items:center; margin-top:1.25rem; }
.trainer-foot .score { color:var(--muted); }
```

- [ ] **Step 5: Браузерный смоук**

Открыть `transcription.html`. Проверить:
- виден тумблер режимов; по умолчанию «Транскрипция → слово»: показана `[ipa]`, три варианта-слова;
- клик по правильному → зелёный, по неверному → красный + подсвечивается правильный; после ответа играет озвучка слова; счёт «Верно: N из M» растёт;
- «Дальше →» даёт новый раунд (повторные клики по вариантам того же раунда игнорируются);
- переключение на «Слово → транскрипция»: появляется ▶ + слово, варианты — транскрипции; ▶ играет слово; счёт сохраняется;
- в консоли нет ошибок.

- [ ] **Step 6: Коммит**

```bash
git add assets/js/app.js assets/css/styles.css
git commit -m "$(printf 'Тренажёр транскрипции: два режима, счёт, «Дальше»\n\nrenderTrainer/nextRound + обработчики в app.js: режимы read/listen через тумблер, варианты topt (не пересекаются с обработчиком квиза), подсветка ok/bad, озвучка ответа, эфемерный счёт. Случайность в app.js, чистая логика — в logic.js.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

### Task 8: Генерация mp3, README и полный прогон

**Files:**
- Create (generated): `assets/audio/tolya_snd-*.mp3` (44 файла)
- Modify: `README.md`
- Modify (regenerated): `dist/tolya_a1.apkg`, `assets/js/data.js` (идемпотентно)

**Interfaces:**
- Consumes: всё из Task 2 и Task 5.

- [ ] **Step 1: Сгенерировать аудио (нужен интернет)**

Run: `python deck/build_deck.py`
Expected: `wrote dist/tolya_a1.apkg` в stderr; в `assets/audio/` появились `tolya_snd-*.mp3` (44 файла; существующие фразовые mp3 пропущены). Если сети нет — задача BLOCKED, не подменять заглушками.

Проверка количества:
```bash
ls assets/audio/tolya_snd-*.mp3 | wc -l
```
Expected: `44`.

- [ ] **Step 2: Спот-чек озвучки**

Открыть `transcription.html`, нажать ▶ у нескольких звуков и в тренажёре — играют реальные mp3 (не браузерный голос). Файлы разных звуков различаются (разные слова/голоса).

- [ ] **Step 3: Обновить README**

В `README.md`, в таблице раздела «Структура», добавить строку после «Главная» (или логично рядом с уроками):
```markdown
| **Транскрипция** | `transcription.html` | Чтение IPA: видео-объяснение, справочник ~44 звуков (символ, слово-пример, озвучка, подсказка) и тренажёр с двумя режимами (транскрипция↔слово) |
```
И в навигации в начале раздела «Структура» заменить строку про навигацию на:
```markdown
Навигация: **Главная · Транскрипция · Anki · Колоды**. Уроки открываются отдельным экраном.
```
В раздел «Пересборка колоды и данных» добавить пункт о том, что `python deck/build_deck.py` также генерирует mp3 слов-примеров транскрипции в `assets/audio/`.

- [ ] **Step 4: Полный прогон тестов и линков**

Run:
```bash
python -m pytest -q
node --test tests/js
python -m tools.check_links
```
Expected: pytest — все PASS; node — все PASS; check_links — exit 0, видео транскрипции `OK 200`.

- [ ] **Step 5: Коммит**

```bash
git add assets/audio/tolya_snd-*.mp3 assets/js/data.js dist/tolya_a1.apkg README.md
git commit -m "$(printf 'Озвучка транскрипции: 44 mp3 слов-примеров + README\n\npython deck/build_deck.py сгенерировал tolya_snd-*.mp3 для справочника и тренажёра; README описывает новую страницу и шаг озвучки. Тесты pytest+node и линк-чекер зелёные.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Покрытие спецификации (self-review)

- §3 Модель данных → Task 2 (контент), Task 3 (валидация структуры).
- §4 Валидация → Task 3.
- §5 Страница и «Разбор» (видео, таблица, `soundAudioSrc`/`soundsByCategory`) → Task 1 (функции), Task 6 (рендер, CSS, навигация).
- §6 Тренажёр (`buildTrainerRound`/`isTrainerAnswerCorrect`, два режима) → Task 1 (логика), Task 7 (UI, обработчики, CSS).
- §7 Аудио-пайплайн → Task 5 (код), Task 8 (генерация mp3).
- §8 Навигация / видео-слот / линк-чекер → Task 6 (навигация), Task 2 (видео `wpulXyoMik8`), Task 4 (линк-чекер).
- §9 Обработка ошибок → переиспользование `.play`-фоллбэка и `videoFacade({})` (Task 6/7), устойчивый рендер пустых групп (Task 6), `sounds.length < 2` (Task 7).
- §10 Тестирование → pytest (Task 2/3/4/5), node (Task 1), браузерный смоук (Task 6/7), линк-чекер (Task 4/8).
- §11 Файлы → распределены по задачам.
- §12 Вне рамок → не реализуется (нет задач на Anki-карточки звуков, localStorage счёта, выбор голоса, распознавание речи).
- §13 Критерии успеха → закрываются Task 6/7/8 + полным прогоном.
