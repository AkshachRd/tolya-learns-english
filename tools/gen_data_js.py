"""Генерация assets/js/data.js из curriculum.json (classic script, работает с file://)."""
import json
import sys

from tools.curriculum import load_curriculum, validate_curriculum

OUT_PATH = "assets/js/data.js"


def render_data_js(data):
    return "window.DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"


def write_data_js(curriculum_path="content/curriculum.json", out_path=OUT_PATH):
    data = load_curriculum(curriculum_path)
    validate_curriculum(data)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(render_data_js(data))
    return out_path


if __name__ == "__main__":
    path = write_data_js()
    print(f"wrote {path}", file=sys.stderr)
