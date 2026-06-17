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
