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
    # Слова справочника озвучиваются ОДНИМ постоянным голосом (а не пулом),
    # чтобы озвучка была ровной и не звучала «синтетически».
    assert all(j["voice"] == bd.SOUND_VOICE for j in jobs)
    assert bd.SOUND_VOICE == "en-US-JennyNeural"


def test_sound_audio_jobs_empty_without_transcription():
    assert bd.sound_audio_jobs({}) == []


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
