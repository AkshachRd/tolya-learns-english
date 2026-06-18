"""Сборка кастомной колоды Anki (стиль Languages on Fire) + регенерация data.js."""
import asyncio
import hashlib
import os
import sys

import genanki

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from tools.curriculum import load_curriculum, validate_curriculum  # noqa: E402
from tools.gen_data_js import write_data_js  # noqa: E402

MODEL_ID = 1607392319
DECK_BASE_ID = 1980000000
VOICE_POOL = [
    "en-US-AvaMultilingualNeural",
    "en-US-AndrewMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "en-US-BrianMultilingualNeural",
    "en-US-JennyNeural",
    "en-US-GuyNeural",
]
# Слова-примеры справочника транскрипции озвучиваются ОДНИМ постоянным
# американским голосом (а не пулом): ровная приятная озвучка вместо «синтетических»
# мультиязычных голосов, и акцент совпадает с американской транскрипцией.
SOUND_VOICE = "en-US-JennyNeural"
MEDIA_DIR = os.path.join(os.path.dirname(__file__), "media")
AUDIO_DIR = "assets/audio"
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


def audio_filename(phrase_id):
    return "tolya_" + phrase_id + ".mp3"


def voice_for(phrase_id):
    h = int(hashlib.md5(phrase_id.encode("utf-8")).hexdigest(), 16)
    return VOICE_POOL[h % len(VOICE_POOL)]


def sound_audio_jobs(data):
    jobs = []
    for s in data.get("transcription", {}).get("sounds", []):
        out = os.path.join(AUDIO_DIR, audio_filename(s["id"]))
        jobs.append({"word": s["word"], "out": out, "voice": SOUND_VOICE})
    return jobs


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


def sound_to_note(sound):
    audio_field = "[sound:" + audio_filename(sound["id"]) + "]"
    return genanki.Note(
        model=SOUND_MODEL,
        fields=[sound["symbol"], sound["word"], sound["ipa"], sound["hint"], audio_field],
        guid=genanki.guid_for(sound["id"]),
    )


def sound_deck():
    return genanki.Deck(SOUND_DECK_ID, "Толя · Английский A1::Транскрипция")


def image_files_for(phrase):
    import re
    out = []
    for m in re.findall(r"src=['\"]([^'\"]+)['\"]", phrase.get("image") or ""):
        out.append(os.path.join(MEDIA_DIR, "img", os.path.basename(m)))
    return out


async def synthesize(text, out_path, voice):
    import edge_tts
    await edge_tts.Communicate(text, voice).save(out_path)


def build(curriculum_path="content/curriculum.json"):
    data = load_curriculum(curriculum_path)
    validate_curriculum(data)
    os.makedirs(AUDIO_DIR, exist_ok=True)
    os.makedirs(MEDIA_DIR, exist_ok=True)
    os.makedirs("dist", exist_ok=True)

    decks, media_files = {}, []
    for w in (1, 2, 3, 4):
        decks[w] = week_deck(w)

    for p in data["phrases"]:
        out = os.path.join(AUDIO_DIR, audio_filename(p["id"]))
        if not os.path.exists(out):
            asyncio.run(synthesize(p["en"], out, voice_for(p["id"])))
        media_files.append(out)
        media_files.extend(f for f in image_files_for(p) if os.path.exists(f))
        decks[p["week"]].add_note(phrase_to_note(p, audio=True))

    for job in sound_audio_jobs(data):
        if not os.path.exists(job["out"]):
            asyncio.run(synthesize(job["word"], job["out"], job["voice"]))

    snd_deck = sound_deck()
    for s in data["transcription"]["sounds"]:
        snd_deck.add_note(sound_to_note(s))
        media_files.append(os.path.join(AUDIO_DIR, audio_filename(s["id"])))

    pkg = genanki.Package([decks[w] for w in (1, 2, 3, 4)] + [snd_deck])
    pkg.media_files = media_files
    pkg.write_to_file(OUT_APKG)

    write_data_js(curriculum_path)  # держим сайт и колоду в синхроне
    return OUT_APKG


if __name__ == "__main__":
    path = build()
    print("wrote " + path, file=sys.stderr)
