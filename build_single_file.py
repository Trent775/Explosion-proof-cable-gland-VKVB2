#!/usr/bin/env python3
"""Опциональный сборщик: упаковывает весь проект (CSS, JS, картинки) в один автономный HTML-файл."""
import base64, mimetypes, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))

def read_text(rel):
    with open(os.path.join(ROOT, rel), "r", encoding="utf-8") as f:
        return f.read()

def to_data_uri(rel):
    path = os.path.join(ROOT, rel)
    mime = "image/webp" if path.lower().endswith(".webp") else (mimetypes.guess_type(path)[0] or "application/octet-stream")
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    return f"data:{mime};base64,{b64}"

html = read_text("index.html")
css = read_text("css/styles.css")
html = html.replace('<link rel="stylesheet" href="css/styles.css">', f"<style>\n{css}\n</style>")

js_files = [
    "data/vkvb2t_skus.js", "data/vkvb2t_core.js", "js/audio.js",
    "js/physics.js", "js/anatomy.js", "js/battle.js",
    "js/configurator.js", "js/simulator.js", "js/app.js"
]
for jf in js_files:
    code = read_text(jf)
    html = html.replace(f'<script src="{jf}"></script>', f"<script>\n{code}\n</script>")

# Вшиваем все картинки из img/ в base64
for root, _, files in os.walk(os.path.join(ROOT, "img")):
    for fn in files:
        full = os.path.join(root, fn)
        rel = os.path.relpath(full, ROOT).replace("\\", "/")
        uri = to_data_uri(rel)
        html = html.replace(f'"{rel}"', f'"{uri}"').replace(f"'{rel}'", f"'{uri}'")

out = os.path.join(ROOT, "VKVB2T_Standalone.html")
with open(out, "w", encoding="utf-8") as f:
    f.write(html)
print(f"Готово! Создан автономный файл: {out} ({os.path.getsize(out) // 1024} КБ)")
