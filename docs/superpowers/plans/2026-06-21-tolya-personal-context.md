# Персонализация контента под Толю и Даню — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Переписать контекст и примеры A1-курса под реальную жизнь Толи и Дани, не меняя A1-программу и педагогику.

**Architecture:** Единственный источник правды — `content/curriculum.json`. Правим только контекст-обёртку (поле `example` у фраз, вводные диалоги, сцены `speakingTask`, тексты `quiz`) и добавляем 16 новых A1-фраз. Сайт регенерится из JSON через `python -m tools.gen_data_js` (без интернета); Anki-колода и озвучка пересобираются через `python deck/build_deck.py` (нужен интернет) в финале. Работаем понедельно: каждая неделя — самостоятельный, проверяемый и ревьюимый коммит.

**Tech Stack:** JSON-контент; Python (`tools/curriculum.py` — `validate_curriculum`, `load_curriculum`; `tools/gen_data_js.py`; `deck/build_deck.py` на `genanki` + `edge-tts`); pytest; статический JS-фронтенд (`assets/js/*`).

## Global Constraints

Эти требования действуют в КАЖДОЙ задаче — не повторяются в каждом шаге, но обязательны.

**Карточка фактов (источник правды для всех формулировок):**
- Толя (Tolya): 21, из Краснодара (Krasnodar). Работает в техподдержке Яндекс Маркета, ночные смены → "I work in tech support", "I work at night". Игры: Death Stranding, Dead by Daylight, Hunt: Showdown. Сериал: Euphoria.
- Даня (Danya): 22, фронтенд-разработчик ("I'm a frontend developer" / "I work in IT"), учился на программиста. Есть Nintendo Switch.
- Пара, открыто ("my boyfriend"), без перебора. Живут вместе в Йошкар-Оле (Yoshkar-Ola).
- Совместно: поездка в Новороссийск (Novorossiysk), играли на Switch в дороге; смотрели Backrooms, The Shining, Borat, Mickey 17.
- Имя роли партнёра в заданиях: **Danya** (вместо прежней «Anna»). Города-замены прежнему «Moscow»: Йошкар-Ола / Краснодар по контексту. Названия игр/фильмов/сериалов — английскими именами собственными.

**Правила трансформации:**
- Меняем контекст, НЕ ломаем педагогику: целевая лексика (`en`/`ru` заголовки), грамматика урока, индекс `answer` в квизах и прогрессия A1 сохраняются.
- `example` переписываем под жизнь пары, где звучит естественно; где натяжка — оставляем чистый A1.
- Заголовки `en`/`ru` трогаем только если внутри сидит старая персона (город «Moscow» → ваш; имя).
- В сценах «знакомство с новым человеком» (неделя 1) партнёр — контекстная роль (новый коллега в ночную смену, игрок в войс-чате), которую отыгрывает Даня. Даня как он сам появляется в сценах общей жизни (дом, планы, игры вместе) — в основном недели 2 и 4.
- Квизы: при перефразировании `options` правильный ответ остаётся под индексом `answer`, а `explanations` содержит ключ на КАЖДЫЙ неверный вариант.

**Инварианты (стережёт `validate_curriculum` + тесты — после каждой задачи зелёные):**
- Ровно 4 недели; `meta.weeks` == числу недель.
- У каждого урока есть `id/title/canDo/intro/phraseIds/grammar/speakingTask/quiz`; `intro.dialogue ≥ 1`.
- Каждый `phraseId` ссылается на существующую фразу; ID фраз уникальны.
- `speakingTask.you ≥ 1` и `tolya ≥ 1`; каждый квиз: `options ≥ 2`, `answer` в диапазоне, на каждый неверный вариант — ключ в `explanations`.
- ≥ 50 фраз и ≥ 4 урока на неделю.
- ID существующих фраз НЕ меняем (сохраняет историю повторений Anki: GUID = от ID). Новые фразы — новые ID в namespace `wN-pNN`.
- Если меняем `en` существующей фразы — на этапе пересборки удаляем её старый `assets/audio/tolya_<id>.mp3`, иначе озвучка останется старой.

**Коммиты:** на русском, кратко (заголовок + тело с обоснованием), трейлер `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`. Без искусственных переносов строк внутри предложений.

**Команды проверки (используются в задачах):**
- Полный прогон: `python -m pytest -q`
- Точечно curriculum: `python -m pytest tests/python/test_curriculum.py tests/python/test_real_content.py -q`
- Регенерация сайта: `python -m tools.gen_data_js`
- JS-тесты: `node --test tests/js`
- Внешние ссылки: `python -m tools.check_links`

---

## Карта уроков (справка)

| Неделя | Цель (`canDo`) | Уроки |
|---|---|---|
| 1 — Я и знакомство | представиться и расспросить нового человека | 1-1 Привет и знакомство · 1-2 Откуда ты? Работа и профессия · 1-3 Числа 0–20 · 1-4 Повторение: полное знакомство |
| 2 — Моя жизнь | рассказать о семье и своём дне | 2-1 Моя семья · 2-2 Притяжательные местоимения · 2-3 Мой день: Present Simple · 2-4 Время и дни недели |
| 3 — Еда и город | заказать еду и сделать покупку | 3-1 Еда и напитки · 3-2 В кафе: заказываем еду · 3-3 Покупки: цены и числа 20–100 · 3-4 Город: there is / there are |
| 4 — Планы и предпочтения | говорить о том, что люблю, и договариваться о встрече | 4-1 Хобби и вкусы · 4-2 Умения: I can / I can't · 4-3 Прямо сейчас: Present Continuous · 4-4 Планируем выходные вместе |

---

## Task 1: Новые 16 A1-фраз + структурный тест

**Files:**
- Create: `tests/python/test_personal_content.py`
- Modify: `content/curriculum.json` (массив `phrases` + `phraseIds` девяти уроков)
- Regenerate: `assets/js/data.js` (через команду, вручную не правим)

**Interfaces:**
- Consumes: `tools.curriculum.load_curriculum(path)` → dict с ключами `phrases` (list, каждая `{id, week, ru, en, example}`) и `weeks` (list, каждая `{id, lessons:[{id, phraseIds:[...]}]}`).
- Produces: 16 новых фраз с ID `w1-p01..w1-p03`, `w2-p01..w2-p04`, `w3-p01..w3-p03`, `w4-p01..w4-p06`, привязанных к урокам по таблице WIRING ниже. Последующие задачи опираются на их наличие.

**Новые фразы (точные данные для вставки в конец массива `phrases`):**

```json
{ "id": "w1-p01", "week": 1, "ru": "Я из Краснодара.", "en": "I'm from Krasnodar.", "example": "I'm from Krasnodar. Now I live in Yoshkar-Ola." },
{ "id": "w1-p02", "week": 1, "ru": "Я работаю в техподдержке.", "en": "I work in tech support.", "example": "I work in tech support at night." },
{ "id": "w1-p03", "week": 1, "ru": "Это мой парень, Даня.", "en": "This is my boyfriend, Danya.", "example": "This is my boyfriend, Danya. He's a frontend developer." },
{ "id": "w2-p01", "week": 2, "ru": "Я работаю ночью.", "en": "I work at night.", "example": "I work at night, so I sleep in the day." },
{ "id": "w2-p02", "week": 2, "ru": "Я сплю днём.", "en": "I sleep in the day.", "example": "I work at night and I sleep in the day." },
{ "id": "w2-p03", "week": 2, "ru": "Я устал после работы.", "en": "I'm tired after work.", "example": "I'm tired after work. I want to sleep." },
{ "id": "w2-p04", "week": 2, "ru": "Мы живём вместе.", "en": "We live together.", "example": "Danya and I live together in Yoshkar-Ola." },
{ "id": "w3-p01", "week": 3, "ru": "Можно мне кофе?", "en": "Can I have a coffee, please?", "example": "Can I have a coffee, please? I'm tired." },
{ "id": "w3-p02", "week": 3, "ru": "Я хочу купить новую игру.", "en": "I want to buy a new game.", "example": "I want to buy a new game for the Switch." },
{ "id": "w3-p03", "week": 3, "ru": "Я голодный после ночной смены.", "en": "I'm hungry after the night shift.", "example": "I'm hungry after the night shift. Let's eat." },
{ "id": "w4-p01", "week": 4, "ru": "Я обожаю видеоигры.", "en": "I love video games.", "example": "I love video games. I play every day." },
{ "id": "w4-p02", "week": 4, "ru": "Хочешь поиграть вечером?", "en": "Do you want to play tonight?", "example": "Do you want to play Dead by Daylight tonight?" },
{ "id": "w4-p03", "week": 4, "ru": "Это хоррор-игра.", "en": "It's a horror game.", "example": "Hunt: Showdown is great. It's a horror game." },
{ "id": "w4-p04", "week": 4, "ru": "Давай посмотрим фильм.", "en": "Let's watch a movie.", "example": "Let's watch a movie tonight. The Shining?" },
{ "id": "w4-p05", "week": 4, "ru": "Мне нравится этот сериал.", "en": "I like this show.", "example": "I like this show. It's Euphoria." },
{ "id": "w4-p06", "week": 4, "ru": "Давай поиграем на Switch.", "en": "Let's play on the Switch.", "example": "Let's play on the Switch together." }
```

**WIRING (новый ID → `phraseIds` урока):**
- `1-2`: `w1-p01`, `w1-p02`
- `1-4`: `w1-p03`
- `2-1`: `w2-p04`
- `2-3`: `w2-p01`, `w2-p02`, `w2-p03`
- `3-1`: `w3-p03`
- `3-2`: `w3-p01`
- `3-3`: `w3-p02`
- `4-1`: `w4-p01`, `w4-p03`, `w4-p05`
- `4-4`: `w4-p02`, `w4-p04`, `w4-p06`

- [ ] **Step 1: Написать падающий структурный тест**

Создать `tests/python/test_personal_content.py`:

```python
from tools.curriculum import load_curriculum

NEW_PHRASES = {
    "w1-p01": 1, "w1-p02": 1, "w1-p03": 1,
    "w2-p01": 2, "w2-p02": 2, "w2-p03": 2, "w2-p04": 2,
    "w3-p01": 3, "w3-p02": 3, "w3-p03": 3,
    "w4-p01": 4, "w4-p02": 4, "w4-p03": 4, "w4-p04": 4, "w4-p05": 4, "w4-p06": 4,
}
WIRING = {
    "1-2": ["w1-p01", "w1-p02"],
    "1-4": ["w1-p03"],
    "2-1": ["w2-p04"],
    "2-3": ["w2-p01", "w2-p02", "w2-p03"],
    "3-1": ["w3-p03"],
    "3-2": ["w3-p01"],
    "3-3": ["w3-p02"],
    "4-1": ["w4-p01", "w4-p03", "w4-p05"],
    "4-4": ["w4-p02", "w4-p04", "w4-p06"],
}


def _data():
    return load_curriculum("content/curriculum.json")


def test_new_phrases_exist_with_fields():
    data = _data()
    by_id = {p["id"]: p for p in data["phrases"]}
    for pid, week in NEW_PHRASES.items():
        assert pid in by_id, f"missing new phrase {pid}"
        p = by_id[pid]
        assert p["week"] == week, f"{pid} wrong week"
        for k in ("ru", "en", "example"):
            assert isinstance(p.get(k), str) and p[k].strip(), f"{pid} bad {k}"


def test_new_phrases_wired_to_lessons():
    data = _data()
    lessons = {l["id"]: l for w in data["weeks"] for l in w["lessons"]}
    for lid, pids in WIRING.items():
        assert lid in lessons, f"missing lesson {lid}"
        for pid in pids:
            assert pid in lessons[lid]["phraseIds"], f"{pid} not wired to {lid}"
```

- [ ] **Step 2: Запустить тест — убедиться, что падает**

Run: `python -m pytest tests/python/test_personal_content.py -q`
Expected: FAIL (`missing new phrase w1-p01` — фраз ещё нет).

- [ ] **Step 3: Вставить 16 фраз в массив `phrases`**

В `content/curriculum.json` найти конец массива `phrases` (это `]` непосредственно перед строкой `"weeks": [`). После последнего существующего объекта фразы поставить запятую и вставить 16 объектов из блока «Новые фразы» выше (через запятую, без запятой после последнего).

- [ ] **Step 4: Привязать новые ID к урокам**

Для каждого урока из таблицы WIRING добавить соответствующие новые ID в конец его массива `phraseIds` (id уроков искать как `"id": "1-2"` и т.д. внутри секции `weeks`).

- [ ] **Step 5: Запустить структурный тест + валидацию — убедиться, что зелено**

Run: `python -m pytest tests/python/test_personal_content.py tests/python/test_curriculum.py tests/python/test_real_content.py -q`
Expected: PASS (валидатор подтверждает, что все `phraseId` резолвятся и ID уникальны).

- [ ] **Step 6: Регенерировать сайт**

Run: `python -m tools.gen_data_js`
Expected: stderr `wrote assets/js/data.js`.

- [ ] **Step 7: Коммит**

```bash
git add tests/python/test_personal_content.py content/curriculum.json assets/js/data.js
git commit -m "$(cat <<'EOF'
Контент: добавить 16 личных A1-фраз с привязкой к урокам

Каждая новая фраза попадает в существующую цель недели (гарда против дрейфа от A1): работа/ночь, дом, заказ, игры/планы. Namespace ID wN-pNN не пересекается с существующими, история повторений Anki сохранна. Структурный тест фиксирует наличие фраз и их привязку к урокам.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Ре-скин Недели 1 (знакомство)

**Files:**
- Modify: `content/curriculum.json` — фразы с `"week": 1` (поле `example`; заголовки `en`/`ru` только при наличии старой персоны) и уроки `1-1 … 1-4` (`intro.dialogue`, `speakingTask`, `quiz`).
- Regenerate: `assets/js/data.js`.

**Interfaces:**
- Consumes: фразы и уроки недели 1, новые фразы `w1-p01..w1-p03` из Task 1.
- Produces: персонализированную неделю 1; формат полей не меняется.

**Декорации недели 1 (сцены «нового человека» → контекстная роль, Даня отыгрывает):**
- Замена `Anna` → новый знакомый по контексту (новый коллега в ночную смену в техподдержке, либо игрок в лобби онлайн-игры). Имя роли можно дать (напр. `Max`) или оставить безымянным.
- `I'm from Russia` / `Moscow` в репликах Толи → `I'm from Krasnodar` (+ при необходимости `I live in Yoshkar-Ola`).
- `This is my boyfriend, Danya` (фраза `w1-p03`) уместна в уроке 1-4 (полное знакомство).

**Worked examples (целевой стиль и качество):**

Урок 1-1 `speakingTask` (было → стало):
- `context`: «Ты (девушка) играешь нового человека на вечеринке. Толя подходит знакомиться по-английски.» → «Ты играешь нового коллегу в ночную смену в техподдержке. Толя знакомится по-английски.»
- `tolya[1]`: `"I'm from Russia. And you?"` → `"I'm from Krasnodar. And you?"`
- Остальные реплики (`Hi! What's your name?`, `How are you?`, `Nice to meet you!`) — без изменений (целевая лексика та же).

Урок 1-2 `intro.dialogue` (было → стало):
- `"I'm from Germany. What do you do?"` (партнёр) — оставить как реплику нового знакомого (другой город/страна полезен для практики «откуда ты»).
- `"I'm a programmer. And you?"` (Толя) → `"I work in tech support. And you?"` (по карточке фактов Толя — техподдержка; «programmer» — это про Даню).

`quiz` пример (инвариант индекса): если в вопросе про «Кем ты работаешь?» появляется опция-дистрактор, правильный `answer` остаётся на верном варианте, а `explanations` покрывает оба неверных. Целевую грамматику (`to be`, `What do you do?`) не трогаем.

- [ ] **Step 1: Ре-скин примеров фраз недели 1**

Прочитать все фразы с `"week": 1`. Для каждого `example` переписать под карточку фактов, где естественно (приветствия — обычно остаются нейтральными; «откуда/работа/имя» — персонализируются). Заголовки `en`/`ru` менять только если внутри старая персона (город). ID не трогать.

- [ ] **Step 2: Ре-скин уроков 1-1 … 1-4**

В каждом уроке: `intro.dialogue` (Anna → контекстная роль; Russia/Moscow → Krasnodar/Yoshkar-Ola), `speakingTask` (`context`/`you`/`tolya` по декорациям выше), `quiz` (`prompt`/`options` под контекст, сохраняя `answer` и ключи `explanations`).

- [ ] **Step 3: Прогнать валидацию и тесты**

Run: `python -m pytest tests/python/test_curriculum.py tests/python/test_real_content.py tests/python/test_personal_content.py -q`
Expected: PASS.

- [ ] **Step 4: Регенерировать сайт**

Run: `python -m tools.gen_data_js`
Expected: `wrote assets/js/data.js`.

- [ ] **Step 5: Ручной чек качества**

Открыть data.js / запустить `python -m http.server` и просмотреть уроки 1-1…1-4: A1-уровень, факты из карточки, индексы ответов в квизах не съехали, рамки квизов корректны.

- [ ] **Step 6: Коммит**

```bash
git add content/curriculum.json assets/js/data.js
git commit -m "$(cat <<'EOF'
Контент: персонализация недели 1 (знакомство)

Сцены первого знакомства переведены на контекстные роли (новый коллега в ночную смену), Толя — из Краснодара и из техподдержки. Примеры фраз и тексты квизов под карточку фактов; целевая грамматика to be и индексы ответов сохранены.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Ре-скин Недели 2 (семья и свой день)

**Files:**
- Modify: `content/curriculum.json` — фразы `"week": 2` и уроки `2-1 … 2-4`.
- Regenerate: `assets/js/data.js`.

**Interfaces:**
- Consumes: фразы/уроки недели 2, новые фразы `w2-p01..w2-p04`.
- Produces: персонализированную неделю 2.

**Декорации недели 2 (общая жизнь — Даня как он сам уместен):**
- «Моя семья» (2-1): можно говорить о том, что Толя и Даня живут вместе (фраза `w2-p04`), о близких. Даня — `my boyfriend`, фронтенд-разработчик.
- «Мой день: Present Simple» (2-3): ночной график Толи — `I work at night`, `I sleep in the day`, `I'm tired after work` (фразы `w2-p01..p03`); днём — игры, вечером — вместе.
- Замена прежней «Anna»/персонажей на Даню или близких по контексту.

**Worked examples (целевой стиль):**
- `example` к фразе про распорядок: `"I get up at noon. I work at night."`
- `intro.dialogue` 2-3 (Present Simple): реплики про реальный день Толи — `"I work at night. In the day I sleep and play games."`
- `speakingTask` 2-1: `you` = Danya (расспрашивает про день/дом), `tolya` рассказывает про совместный быт; целевая грамматика (have got / Present Simple / притяжательные по уроку) сохранена.

- [ ] **Step 1: Ре-скин примеров фраз недели 2**

Прочитать фразы `"week": 2`, переписать `example` под ночной график, совместный быт, Даню. Заголовки не трогать (кроме старых персон). ID не трогать.

- [ ] **Step 2: Ре-скин уроков 2-1 … 2-4**

`intro.dialogue`, `speakingTask`, `quiz` по декорациям. Грамматику урока (have got, притяжательные, Present Simple, время/дни) и индексы `answer` сохранить.

- [ ] **Step 3: Валидация и тесты**

Run: `python -m pytest tests/python/test_curriculum.py tests/python/test_real_content.py tests/python/test_personal_content.py -q`
Expected: PASS.

- [ ] **Step 4: Регенерировать сайт**

Run: `python -m tools.gen_data_js`
Expected: `wrote assets/js/data.js`.

- [ ] **Step 5: Ручной чек качества**

Просмотреть уроки 2-1…2-4: A1, карточка фактов, ночной график связно, квизы целы.

- [ ] **Step 6: Коммит**

```bash
git add content/curriculum.json assets/js/data.js
git commit -m "$(cat <<'EOF'
Контент: персонализация недели 2 (семья и день)

День Толи построен вокруг ночных смен (работаю ночью, сплю днём, устал после работы) и совместного быта с Даней. Примеры, диалоги и задания под карточку фактов; грамматика have got / Present Simple / притяжательные и индексы ответов сохранены.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Ре-скин Недели 3 (еда и покупки)

**Files:**
- Modify: `content/curriculum.json` — фразы `"week": 3` и уроки `3-1 … 3-4`.
- Regenerate: `assets/js/data.js`.

**Interfaces:**
- Consumes: фразы/уроки недели 3, новые фразы `w3-p01..w3-p03`.
- Produces: персонализированную неделю 3.

**Декорации недели 3:**
- «В кафе» (3-2): заказ кофе/еды после ночной смены — `Can I have a coffee, please?` (`w3-p01`); официанта отыгрывает Даня (контекстная роль).
- «Покупки» (3-3): покупка новой игры для Switch — `I want to buy a new game` (`w3-p02`).
- «Еда и напитки» (3-1): `I'm hungry after the night shift` (`w3-p03`); еда, которую любят (можно обыграть колледж Толи про организацию питания — но не обязательно).
- «Город» (3-4): описывать Йошкар-Олу/Новороссийск через there is / there are.

**Worked examples (целевой стиль):**
- `speakingTask` 3-2: `context` «Ты — официант в кафе утром после ночной смены Толи. Толя заказывает по-английски.» (Даня в роли официанта); `you` — реплики официанта, `tolya` — заказ; целевая `would like / can I have` сохранена.
- `example` к фразе про город: `"There is a nice cafe near our house in Yoshkar-Ola."`

- [ ] **Step 1: Ре-скин примеров фраз недели 3**

Фразы `"week": 3`: `example` про кафе после смены, покупку игр, города. Заголовки/ID не трогать (кроме старых персон).

- [ ] **Step 2: Ре-скин уроков 3-1 … 3-4**

`intro.dialogue`, `speakingTask` (официант/продавец = контекстная роль Дани), `quiz`. Грамматику (would like / can I have, числа, there is/are) и `answer` сохранить.

- [ ] **Step 3: Валидация и тесты**

Run: `python -m pytest tests/python/test_curriculum.py tests/python/test_real_content.py tests/python/test_personal_content.py -q`
Expected: PASS.

- [ ] **Step 4: Регенерировать сайт**

Run: `python -m tools.gen_data_js`
Expected: `wrote assets/js/data.js`.

- [ ] **Step 5: Ручной чек качества**

Просмотреть уроки 3-1…3-4: A1, сцены заказа/покупки связны, квизы целы.

- [ ] **Step 6: Коммит**

```bash
git add content/curriculum.json assets/js/data.js
git commit -m "$(cat <<'EOF'
Контент: персонализация недели 3 (еда и покупки)

Сцены заказа и покупок завязаны на жизнь Толи: кофе после ночной смены, покупка игры для Switch, кафе в Йошкар-Оле. Роли официанта/продавца отыгрывает Даня. Грамматика would like / can I have / there is-are и индексы ответов сохранены.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Ре-скин Недели 4 (что люблю + планы) — основной личный блок

**Files:**
- Modify: `content/curriculum.json` — фразы `"week": 4` и уроки `4-1 … 4-4`.
- Regenerate: `assets/js/data.js`.

**Interfaces:**
- Consumes: фразы/уроки недели 4, новые фразы `w4-p01..w4-p06`.
- Produces: персонализированную неделю 4.

**Декорации недели 4 (самый личный блок — игры, сериалы, совместные планы; Даня как он сам):**
- «Хобби и вкусы» (4-1): любимые игры (Death Stranding, Dead by Daylight, Hunt: Showdown), сериал Euphoria — `I love video games`, `It's a horror game`, `I like this show` (`w4-p01/p03/p05`).
- «Планируем выходные вместе» (4-4): договориться поиграть/посмотреть фильм — `Do you want to play tonight?`, `Let's watch a movie`, `Let's play on the Switch` (`w4-p02/p04/p06`); фильмы Backrooms, The Shining, Borat, Mickey 17; поездка в Новороссийск.
- «Умения» (4-2) и «Present Continuous» (4-3): `I can play this game`, `Danya is playing on the Switch right now` и т.п.

**Worked examples (целевой стиль):**
- `speakingTask` 4-4: `context` «Вечер пятницы. Ты — Даня. Договоритесь с Толей, во что поиграть и какой фильм посмотреть.»; `you` = Danya, `tolya` отвечает; целевая `like + -ing / going to / Let's` сохранена.
- `example` к фразе про умения: `"I can play Hunt: Showdown for hours."`
- `quiz` 4-1: вопрос про `like + -ing` с опциями про игры; правильный `answer` и `explanations` для неверных сохранить.

- [ ] **Step 1: Ре-скин примеров фраз недели 4**

Фразы `"week": 4`: `example` про игры, сериалы, фильмы, совместные планы. Названия — имена собственные. Заголовки/ID не трогать (кроме старых персон).

- [ ] **Step 2: Ре-скин уроков 4-1 … 4-4**

`intro.dialogue`, `speakingTask` (Даня как он сам), `quiz`. Грамматику (like + -ing / can / Present Continuous / going to) и `answer` сохранить.

- [ ] **Step 3: Валидация и тесты**

Run: `python -m pytest tests/python/test_curriculum.py tests/python/test_real_content.py tests/python/test_personal_content.py -q`
Expected: PASS.

- [ ] **Step 4: Регенерировать сайт**

Run: `python -m tools.gen_data_js`
Expected: `wrote assets/js/data.js`.

- [ ] **Step 5: Ручной чек качества**

Просмотреть уроки 4-1…4-4: A1, игры/сериалы/планы звучат естественно и по-парному, квизы целы.

- [ ] **Step 6: Коммит**

```bash
git add content/curriculum.json assets/js/data.js
git commit -m "$(cat <<'EOF'
Контент: персонализация недели 4 (что люблю и планы)

Самый личный блок: любимые игры (Death Stranding, Dead by Daylight, Hunt: Showdown), сериал Euphoria, совместные планы поиграть на Switch и посмотреть фильм. Даня — партнёр в речевых заданиях. Грамматика like + -ing / can / Present Continuous / going to и индексы ответов сохранены.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: Финальная пересборка артефактов и полная верификация

**Files:**
- Regenerate: `assets/js/data.js`, `dist/tolya_a1.apkg`, `assets/audio/tolya_w*-p*.mp3` (новые), при необходимости — удалить устаревшие mp3 изменённых заголовков.

**Interfaces:**
- Consumes: финальный `content/curriculum.json`.
- Produces: собранные артефакты сайта и Anki.

**Предусловие для аудио/колоды:** интернет + установленные зависимости (`pip install -r deck/requirements.txt`). Если интернета нет — сайт уже рабочий (новые фразы озвучатся браузерным `speechSynthesis` как fallback), а пересборку колоды можно отложить; в этом случае выполнить только Step 1, 4–6.

- [ ] **Step 1: Финальная регенерация сайта**

Run: `python -m tools.gen_data_js`
Expected: `wrote assets/js/data.js`.

- [ ] **Step 2: Удалить устаревшую озвучку изменённых заголовков (если были)**

Если в задачах 2–5 менялся `en` какой-либо существующей фразы — удалить её старый файл, чтобы он пересоздался:

```bash
# пример для одной фразы; повторить для каждого изменённого en
rm -f assets/audio/tolya_<id>.mp3
```

Если заголовки `en` существующих фраз не менялись (только `example`) — шаг пропустить.

- [ ] **Step 3: Пересобрать колоду и озвучку новых фраз**

```bash
pip install -r deck/requirements.txt
python deck/build_deck.py
```

Expected: создан `dist/tolya_a1.apkg`; в `assets/audio/` появились `tolya_w1-p01.mp3 … tolya_w4-p06.mp3` (16 новых); существующие файлы пропущены.

- [ ] **Step 4: Полный прогон тестов**

Run: `python -m pytest -q`
Expected: PASS (все Python-тесты, включая `test_build_deck`, `test_gen_data_js`, `test_personal_content`).

- [ ] **Step 5: JS-тесты и проверка ссылок**

Run: `node --test tests/js`
Expected: PASS.
Run: `python -m tools.check_links`
Expected: внешние ссылки доступны (видео не менялись).

- [ ] **Step 6: Ручная финальная проверка сайта**

`python -m http.server`, открыть `http://localhost:8000`, пройти по одному уроку из каждой недели: озвучка играет (mp3 или fallback), задания и квизы консистентны с карточкой фактов.

- [ ] **Step 7: Коммит артефактов**

```bash
git add assets/js/data.js dist/tolya_a1.apkg assets/audio
git commit -m "$(cat <<'EOF'
Сборка: пересобрать сайт, колоду и озвучку под персонализацию

Регенерированы data.js и tolya_a1.apkg, добавлена озвучка 16 новых фраз. Существующая озвучка не тронута (en заголовков стабильны → GUID и история повторений Anki сохранны).

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Self-review (выполнено при написании плана)

- **Покрытие спеки:** карточка фактов → Global Constraints; правила трансформации → Global Constraints + Tasks 2–5; новые ~16 фраз с гардой → Task 1; инварианты/тесты → Global Constraints + шаги валидации; пайплайн/аудио-нюанс → Task 6; роль партнёра (Danya + роли) → декорации Tasks 2–5; открытый пункт «живут вместе» → отражён в карточке фактов (подтверждено пользователем как «вместе»).
- **Плейсхолдеры:** конкретные данные для всех 16 новых фраз и привязок даны точно; для ре-скина даны правила + worked examples как якорь качества (финальный текст создаётся под ревью по неделям — это согласованный в спеке подход).
- **Согласованность типов/имён:** `load_curriculum`, ключи `phrases[{id,week,ru,en,example}]`, `weeks[].lessons[].phraseIds`, поля урока `intro/speakingTask/quiz` — совпадают с `tools/curriculum.py` и фактической структурой `content/curriculum.json`; ID новых фраз и таблица WIRING едины в Task 1 и в тесте.
