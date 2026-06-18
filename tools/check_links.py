"""Проверка внешних ссылок curriculum.json (защита от протухших ссылок)."""
import sys
import urllib.request

from tools.curriculum import load_curriculum


def extract_urls(data):
    urls = []
    for t in data.get("grammarTopics", []):
        if t.get("videoUrl"):
            urls.append(t["videoUrl"])
    if data.get("ankiGuide", {}).get("videoUrl"):
        urls.append(data["ankiGuide"]["videoUrl"])
    tr = data.get("transcription", {})
    if tr.get("video", {}).get("videoUrl"):
        urls.append(tr["video"]["videoUrl"])
    for d in data.get("decks", {}).get("recommended", []):
        if d.get("url"):
            urls.append(d["url"])
    seen, out = set(), []
    for u in urls:
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


def _default_opener(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=15)


def check_url(url, opener=_default_opener):
    try:
        return opener(url).status
    except Exception:
        return 0


def main():
    data = load_curriculum("content/curriculum.json")
    bad = []
    for url in extract_urls(data):
        status = check_url(url)
        mark = "OK " if status == 200 else "BAD"
        print(mark + " " + str(status) + " " + url, file=sys.stderr)
        if status != 200:
            bad.append(url)
    if bad:
        print("FAILED links: " + str(len(bad)), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
