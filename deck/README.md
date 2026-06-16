# Anki Deck — Толя учит английский

## Как пересобрать колоду

```bash
pip install -r deck/requirements.txt
python deck/build_deck.py
```

Аудиофайлы кешируются в `deck/media/` (в `.gitignore`); при первом запуске синтез займёт несколько минут.
Картинки загружаются вручную скриптом `download_openmoji.py` (запускается один раз).
Готовый пакет сохраняется в `dist/tolya_a1.apkg`.

## Атрибуция

Картинки — OpenMoji (https://openmoji.org), лицензия CC BY-SA 4.0.
