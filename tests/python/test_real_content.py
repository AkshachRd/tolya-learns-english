from tools.curriculum import load_curriculum, validate_curriculum


def test_real_content_validates():
    data = load_curriculum("content/curriculum.json")
    assert validate_curriculum(data) is True


def test_week1_is_authored():
    data = load_curriculum("content/curriculum.json")
    week1 = next(w for w in data["weeks"] if w["id"] == 1)
    assert len(week1["lessons"]) >= 4
    w1_phrases = [p for p in data["phrases"] if p["week"] == 1]
    assert len(w1_phrases) >= 50
