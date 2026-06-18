# Дизайн: Anki-карточки по звукам транскрипции в общей колоде

Дата: 2026-06-18
Статус: согласован (дизайн одобрен), готов к написанию плана реализации.

## 1. Цель

Добавить в общую Anki-колоду (`dist/tolya_a1.apkg`) карточки по 44 звукам транскрипции — отдельной саб-колодой `Толя · Английский A1::Транскрипция`, рядом с «Неделя 1–4». На каждый звук — **2 карточки** (как два режима тренажёра на сайте): «транскрипция → слово» и «аудио → транскрипция». Итого 44 заметки / 88 карточек.

## 2. Контекст и ограничения

- Данные звуков уже есть в `content/curriculum.json` → `transcription.sounds` (`id`, `category`, `symbol`, `word`, `ipa`, `hint`), валидируются `tools/curriculum.py`.
- Озвучка слов-примеров уже сгенерирована: `assets/audio/tolya_<id>.mp3`, единый американский голос `en-US-JennyNeural` (`SOUND_VOICE`); генерится циклом в `deck/build_deck.py` (`sound_audio_jobs` + синтез недостающих).
- Сборщик `deck/build_deck.py` уже строит колоду недель 1–4: модель `MODEL` (`MODEL_ID`, поля `ru/en/audio/image/example`, шаблоны Recall/Listening/Picture), `week_deck(week)` под общим деком `Толя · Английский A1`, медиа в `pkg.media_files`.
- genanki поддерживает несколько моделей и деков в одном `.apkg`.
- Чисто колода: сайт, `assets/js/data.js`, страница транскрипции — НЕ меняются.

## 3. Модель звуков (genanki)

Вторая модель, рядом с существующей (существующую `MODEL` не трогаем):

```python
SOUND_MODEL = genanki.Model(
    SOUND_MODEL_ID, "Толя · Звуки (транскрипция)",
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
        ".sym{font-size:34px;font-weight:600;margin-top:6px}.ex{font-size:16px;color:#888;margin-top:8px}")
```

- `SOUND_MODEL_ID` — фиксированная целая константа, **отличная** от `MODEL_ID` (1607392319).
- Поля: `symbol` (фонема, напр. `æ`), `word` (`cat`), `ipa` (`kæt`), `hint` (рус. подсказка), `audio` (`[sound:tolya_<id>.mp3]`).

**Карточки на звук (2 шт.):**
- **Reading** — фронт `[kæt]`; бэк: `cat` крупно + ▶автопроигрывание mp3 + крупный символ `æ` + подсказка. Тренирует чтение значков.
- **Listening** — фронт ▶mp3 (звучит «cat»); бэк: `cat` + `[kæt]` + символ + подсказка. Тренирует слух → запись.

`{{audio}}` в Anki рендерится как звук с автоплеем: на Reading-фронте аудио нет (только текст — читаешь сам), на Listening-фронте аудио и есть вопрос. Оба шаблона всегда генерируют карточку: `qfmt` Reading рендерит непустой `[{{ipa}}]`, `qfmt` Listening — непустой `{{audio}}` (у всех звуков mp3 есть).

## 4. Заметка и саб-колода

```python
SOUND_DECK_ID = DECK_BASE_ID + 5  # 1980000005, отдельный от недель (DECK_BASE_ID+1..4)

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

- Порядок полей заметки совпадает с порядком полей модели: `symbol, word, ipa, hint, audio`.
- `guid_for(sound["id"])` (напр. `snd-ae`) — стабильный guid: переимпорт обновляет, не дублирует. Пространство id (`snd-*`) не пересекается с id фраз (`w1-*`).
- Саб-колода под тем же общим деком `Толя · Английский A1`, рядом с «Неделя N».

## 5. Интеграция в `build()`

После цикла по фразам и существующего цикла синтеза mp3 звуков (`sound_audio_jobs`), перед `pkg = genanki.Package(...)`:

```python
    snd_deck = sound_deck()
    for s in data["transcription"]["sounds"]:
        snd_deck.add_note(sound_to_note(s))
        media_files.append(os.path.join(AUDIO_DIR, audio_filename(s["id"])))
```

И включить саб-колоду в пакет:

```python
    pkg = genanki.Package([decks[1], decks[2], decks[3], decks[4], snd_deck])
```

(Сейчас 44 mp3 звуков генерятся, но в `media_files` не добавлялись — теперь добавляем, чтобы они попали в `.apkg`.)

**Поток данных:** `curriculum.json` (валидируется) → цикл досинтезирует недостающие 44 mp3 → новый цикл строит заметки звуков + кладёт mp3 в медиа → один `.apkg` с 5 саб-колодами.

## 6. Обработка ошибок / граничные случаи

- Все 44 mp3 генерятся до добавления заметок → аудио на месте; если файл вдруг отсутствует — заметка всё равно ссылается на `[sound:...]`, Anki покажет «нет аудио», но карточка (текст) работает; сборка не падает.
- Стабильные `guid` + отдельные `SOUND_MODEL_ID`/`SOUND_DECK_ID` → переимпорт обновляет, без дублей и коллизий с существующими картами/деками.
- `validate_curriculum` уже гарантирует наличие `symbol/word/ipa/hint` у каждого звука.
- Синтез требует интернет (`edge-tts`) только если mp3 ещё нет; при наличии файлов сборка офлайн. Логика модели/заметок/дека — без сети.

## 7. Тестирование

- **pytest (`tests/python/test_build_deck.py`, чистые, без сети):**
  - `SOUND_MODEL` имеет 2 шаблона `["Reading", "Listening"]` и 5 полей; `SOUND_MODEL_ID != MODEL_ID`.
  - `sound_to_note(s)` → `note.fields == [symbol, word, ipa, hint, "[sound:tolya_snd-ae.mp3]"]`; `guid` стабилен (повторный вызов даёт тот же).
  - `sound_deck()`: имя содержит «Транскрипция», `deck_id` детерминированный и `== SOUND_DECK_ID`, `!= week_deck(n).deck_id`.
  - Существующие тесты колоды не ломаются.
- **Проверка сборки:** `python deck/build_deck.py` → `wrote dist/tolya_a1.apkg`; в колоде появляется саб-колода «Транскрипция» с 88 карточками (44 заметки × 2). Спот-чек импортом или подсчётом заметок/карточек.

## 8. README

В разделе про Anki-колоду:
- Обновить счётчики: +44 заметки / +88 карточек к текущим (331 / 728) → **375 заметок / 816 карточек** (имплементер сверит с собранной колодой и поставит фактические числа).
- Добавить саб-колоду «Транскрипция» и два типа карточек: **Reading** (транскрипция → слово + озвучка) и **Listening** (аудио → транскрипция).

## 9. Вне рамок (YAGNI)

- Изменения сайта / `data.js` / страницы транскрипции (это только колода).
- Картинки на карточках звуков (только символ + текст + аудио).
- Карточки «символ → слово» или иные направления (только два согласованных: Reading и Listening).
- Изменение существующей модели `MODEL` и карточек фраз.

## 10. Файлы

Правим: `deck/build_deck.py` (модель, заметка, дек, интеграция в `build()`), `tests/python/test_build_deck.py`, `README.md`.
Пересобирается: `dist/tolya_a1.apkg` (запуском `python deck/build_deck.py`).

## 11. Критерии успеха

- В `dist/tolya_a1.apkg` есть саб-колода `Толя · Английский A1::Транскрипция` с 88 карточками (44 заметки × 2: Reading + Listening), рядом с «Неделя 1–4».
- Reading: фронт — транскрипция, бэк — слово + озвучка (голос Jenny) + символ + подсказка. Listening: фронт — озвучка, бэк — слово + транскрипция + символ + подсказка.
- Переимпорт обновляет, не плодит дубли; существующие карточки фраз не затронуты.
- Тесты колоды зелёные; README отражает новые счётчики и саб-колоду.
