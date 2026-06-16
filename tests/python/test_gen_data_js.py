import json
from tools.gen_data_js import render_data_js


def test_render_wraps_json_in_window_data():
    data = {"meta": {"targetLevel": "A1"}, "x": [1, 2]}
    out = render_data_js(data)
    assert out.startswith("window.DATA = ")
    assert out.rstrip().endswith(";")


def test_render_roundtrips_payload():
    data = {"meta": {"targetLevel": "A1"}, "ru": "Привет"}
    out = render_data_js(data)
    payload = out[len("window.DATA = "):].rstrip().rstrip(";")
    assert json.loads(payload) == data
    assert "Привет" in out  # ensure_ascii=False keeps Cyrillic readable
