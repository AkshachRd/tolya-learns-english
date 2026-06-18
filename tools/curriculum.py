"""Загрузка и проверка единого источника правды content/curriculum.json."""
import json

TOP_LEVEL_KEYS = ["meta", "dailyRoutine", "weeks", "phrases", "grammarTopics", "decks", "ankiGuide", "transcription"]

EXPECTED_WEEKS = 4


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
    _require(len(weeks) == EXPECTED_WEEKS, f"there must be exactly {EXPECTED_WEEKS} weeks")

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
        _require(len(w["lessons"]) >= 1, f"week {w['id']} must have at least 1 lesson")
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
            _require(g.get("topicId") in topic_ids, f"lesson {lesson['id']} grammar.topicId unknown: {g.get('topicId')}")
            st = lesson["speakingTask"]
            for k in ("title", "context", "you", "tolya"):
                _require(k in st, f"lesson {lesson['id']} speakingTask missing {k}")
            _require(len(st["you"]) >= 1 and len(st["tolya"]) >= 1, f"lesson {lesson['id']} speakingTask needs prompts")
            _require(len(lesson["quiz"]) >= 1, f"lesson {lesson['id']} needs quiz")
            for q in lesson["quiz"]:
                _require("prompt" in q and len(q.get("options", [])) >= 2, f"lesson {lesson['id']} quiz needs prompt+options")
                _require(isinstance(q.get("answer"), int) and 0 <= q["answer"] < len(q["options"]),
                         f"lesson {lesson['id']} quiz answer out of range")
                exps = q.get("explanations", {})
                _require(isinstance(exps, dict), f"lesson {lesson['id']} quiz needs an explanations object")
                for oi in range(len(q["options"])):
                    if oi == q["answer"]:
                        continue
                    val = exps.get(str(oi))
                    _require(isinstance(val, str) and val.strip(),
                             f"lesson {lesson['id']} quiz needs explanation for wrong option {oi}")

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

    return True
