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
