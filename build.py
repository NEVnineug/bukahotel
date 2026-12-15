#!/usr/bin/env python3
"""Збирає статичні сторінки з src/ у корінь проєкту.

Підключення фрагментів: {{> name}}  → src/partials/name.html
Змінна {{HOME}}: "" на головній, "index.html" на інших сторінках
(щоб якірні посилання футера вели на головну).

Запуск:  python3 build.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
PARTIALS = SRC / "partials"


def render(name: str) -> str:
    html = (SRC / name).read_text(encoding="utf-8")
    html = re.sub(r"\{\{>\s*([\w-]+)\s*\}\}",
                  lambda m: (PARTIALS / f"{m.group(1)}.html").read_text(encoding="utf-8").rstrip(),
                  html)
    home = "" if name == "index.html" else ("/" if name == "404.html" else "index.html")
    html = html.replace("{{HOME}}", home)
    if name == "404.html":  # 404 is served from any depth: make asset paths absolute
        html = html.replace('src="assets/', 'src="/assets/').replace('href="invest.html', 'href="/invest.html')
    assert "{{" not in html, f"unresolved template tag in {name}"
    return html


for page in ("index.html", "invest.html", "404.html"):
    (ROOT / page).write_text(render(page), encoding="utf-8")
    print("built", page)
