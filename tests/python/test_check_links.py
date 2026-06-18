from tools.check_links import extract_urls, check_url


def test_extract_urls_collects_all_external_links():
    data = {
        "grammarTopics": [{"videoUrl": "https://youtu.be/a"}, {"videoUrl": "https://youtu.be/b"}],
        "ankiGuide": {"videoUrl": "https://youtu.be/c"},
        "decks": {"custom": {"file": "dist/x.apkg"},
                  "recommended": [{"url": "https://ankiweb.net/shared/info/1"}]},
    }
    urls = extract_urls(data)
    assert set(urls) == {"https://youtu.be/a", "https://youtu.be/b", "https://youtu.be/c", "https://ankiweb.net/shared/info/1"}
    assert "dist/x.apkg" not in urls  # local file is not external


def test_check_url_uses_injected_opener():
    calls = {}
    def fake_opener(url):
        calls["url"] = url
        class R:
            status = 200
        return R()
    assert check_url("https://youtu.be/a", opener=fake_opener) == 200
    assert calls["url"] == "https://youtu.be/a"


def test_extract_urls_includes_transcription_video():
    data = {"transcription": {"video": {"videoUrl": "https://youtu.be/t"}}}
    assert "https://youtu.be/t" in extract_urls(data)
