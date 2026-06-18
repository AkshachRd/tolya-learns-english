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


def test_duplicate_grammar_topic_id_fails():
    data = load_fix()
    data["grammarTopics"].append({"id": "to-be", "title": "dup", "videoId": "x", "videoUrl": "https://y", "week": 1})
    with pytest.raises(ValueError, match="duplicate grammar topic id"):
        validate_curriculum(data)


def test_quiz_missing_explanations_fails():
    data = load_fix()
    data["weeks"][0]["lessons"][0]["quiz"][0].pop("explanations", None)
    with pytest.raises(ValueError, match="explanation"):
        validate_curriculum(data)


def test_quiz_empty_explanation_for_wrong_option_fails():
    data = load_fix()
    q = data["weeks"][0]["lessons"][0]["quiz"][0]
    wrong = next(i for i in range(len(q["options"])) if i != q["answer"])
    q["explanations"] = {str(wrong): "   "}
    with pytest.raises(ValueError, match="explanation"):
        validate_curriculum(data)


def test_quiz_with_full_explanations_passes():
    assert validate_curriculum(load_fix()) is True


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
