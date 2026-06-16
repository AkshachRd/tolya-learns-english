# Толя учит английский (0 → A1 за месяц)

Интерактивный учебник для подготовки к A1 по коммуникативной методике (CLT).

## Как открыть
Открой `index.html` в браузере (работает и локально, и на GitHub Pages).

## Как пересобрать колоду и данные сайта
```bash
pip install -r deck/requirements.txt
python deck/build_deck.py
```
Это создаёт `dist/tolya_a1.apkg` и пересобирает `assets/js/data.js` из `content/curriculum.json`.

## Тесты
```bash
pytest
node --test tests/js
```
