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


def test_week2_authored():
    data = load_curriculum("content/curriculum.json")
    w2 = next(w for w in data["weeks"] if w["id"] == 2)
    assert len(w2["lessons"]) >= 4
    assert all(l["title"] != "Заглушка" for l in w2["lessons"])
    assert len([p for p in data["phrases"] if p["week"] == 2]) >= 50


def test_week3_authored():
    data = load_curriculum("content/curriculum.json")
    w3 = next(w for w in data["weeks"] if w["id"] == 3)
    assert len(w3["lessons"]) >= 4
    assert all(l["title"] != "Заглушка" for l in w3["lessons"])
    assert len([p for p in data["phrases"] if p["week"] == 3]) >= 50


def test_week4_authored():
    data = load_curriculum("content/curriculum.json")
    w4 = next(w for w in data["weeks"] if w["id"] == 4)
    assert len(w4["lessons"]) >= 4
    assert all(l["title"] != "Заглушка" for l in w4["lessons"])
    assert len([p for p in data["phrases"] if p["week"] == 4]) >= 50
