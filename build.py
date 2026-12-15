#!/usr/bin/env python3
"""Збирає статичні сторінки з src/ у корінь проєкту.

Фрагменти: {{> name}} → src/partials/name.html
{{HOME}}: "" на головній, "index.html" на інших сторінках, "/" у 404.
Сторінки апартаментів генеруються з шаблону src/apartment.html
і даних src/data/apartments.json → apartment-<slug>.html.

Запуск:  python3 build.py
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
PARTIALS = SRC / "partials"
APARTMENTS = json.loads((SRC / "data" / "apartments.json").read_text(encoding="utf-8"))

AMENITIES = [
    ("ac", "Кондиціонер"), ("wifi", "Wi-Fi"), ("tv", "Smart TV"), ("cooktop", "Індукційна плита"),
    ("microwave", "Мікрохвильова піч"), ("fridge", "Холодильник"), ("kettle", "Електрочайник"),
    ("safe", "Сейф"), ("shower", "Душова"), ("dryer", "Фен"), ("bottle", "Косметика"),
    ("hanger", "Халат і тапочки"),
]


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def icon(name: str) -> str:
    return f'<svg class="icon" aria-hidden="true"><use href="#i-{name}"/></svg>'


def include(text: str) -> str:
    return re.sub(r"\{\{>\s*([\w-]+)\s*\}\}",
                  lambda m: include((PARTIALS / f"{m.group(1)}.html").read_text(encoding="utf-8").rstrip()),
                  text)


def finish(text: str, name: str, extra: dict | None = None) -> str:
    text = include(text)
    for k, v in (extra or {}).items():
        text = text.replace("{{" + k + "}}", v)
    home = "" if name == "index.html" else ("/" if name == "404.html" else "index.html")
    text = text.replace("{{HOME}}", home).replace("{{NAV_APART}}", "")
    if name == "404.html":  # 404 is served from any depth: make local paths absolute
        text = re.sub(r'(src|href)="(?!https?:|mailto:|tel:|#|/)([^"]+)"', r'\1="/\2"', text)
    assert "{{" not in text, f"unresolved template tag in {name}: {re.findall(r'{{[^}]*}}', text)[:3]}"
    return text


def rooms_json() -> str:
    data = {a["slug"]: {"name": a["name"], "price": a["price"], "max": a["max_adults"],
                        "img": f"assets/img/room-{a['slug']}-p1-720.webp", "url": f"apartment-{a['slug']}.html"}
            for a in APARTMENTS}
    return json.dumps(data, ensure_ascii=False)


def room_card(a: dict, heading: str = "h3") -> str:
    s = a["slug"]
    return f'''        <li class="acard">
          <a class="acard__media" href="apartment-{s}.html" tabindex="-1" aria-hidden="true"><img src="assets/img/room-{s}-p1-720.webp" width="720" height="407" alt="" loading="lazy"></a>
          <div class="acard__body">
            <{heading} class="acard__title"><a href="apartment-{s}.html">{esc(a["name"])}</a></{heading}>
            <p class="acard__meta"><span>{a["area"]} м²</span><span>{esc(a["guests_short"])}</span></p>
            <p class="acard__price">від <strong>{a["price"]} грн</strong> / ніч</p>
          </div>
        </li>'''


def booking_row(a: dict) -> str:
    s = a["slug"]
    extra = "".join(f'<li class="spec">{icon(i)}{esc(t)}</li>' for i, t in a["extra_amenities"])
    if a["tour"]:
        extra += f'<li class="spec">{icon("route")}3D-тур</li>'
    return f'''          <li class="bkrow" id="room-{s}" data-room-card="{s}" data-max-adults="{a["max_adults"]}">
            <a class="bkrow__media" href="apartment-{s}.html" tabindex="-1" aria-hidden="true"><img src="assets/img/room-{s}-p1-720.webp" width="720" height="407" alt="" loading="lazy"></a>
            <div class="bkrow__body">
              <h3 class="bkrow__title"><a href="apartment-{s}.html">{esc(a["name"])}</a></h3>
              <ul class="room-specs list-reset">
                <li class="spec">{icon("area")}{a["area"]} м²</li>
                <li class="spec">{icon("users")}{esc(a["guests"])}</li>
                <li class="spec">{icon("bed")}{esc(a["beds"])}</li>{extra}
              </ul>
              <p class="bkrow__text">{esc(a["summary"])}</p>
              <p class="bkrow__unfit" data-unfit-msg hidden>{icon("info")}<span></span></p>
            </div>
            <div class="bkrow__aside">
              <p class="bkrow__price"><small>від</small><strong>{a["price"]} грн</strong><span>за ніч</span></p>
              <p class="bkrow__total" data-room-total></p>
              <button class="btn btn--block" type="button" data-reserve="{s}">Забронювати</button>
              <a class="link-arrow" href="apartment-{s}.html">Фото й опис {icon("arrow")}</a>
            </div>
          </li>'''


def build_apartment(a: dict, tpl: str) -> str:
    s, n = a["slug"], len(a["photos"])
    thumbs = []
    for i, alt in enumerate(a["photos"], 1):
        cur = ' aria-current="true"' if i == 1 else ""
        thumbs.append(f'            <button type="button"{cur} aria-label="Фото {i}: {esc(alt)}" '
                      f'data-src="assets/img/room-{s}-p{i}-1280.webp" data-alt="{esc(a["name"] + ": " + alt)}">'
                      f'<img src="assets/img/room-{s}-p{i}-720.webp" width="720" height="407" alt="" loading="lazy"></button>')
    sections = "\n".join(
        f'          <div class="feature">{icon(ic)}<div><h2 class="feature__title">{esc(t)}</h2>'
        + "".join(f"<p>{esc(p)}</p>" for p in ps) + "</div></div>"
        for ic, t, ps in a["sections"])
    sections += f'\n          <div class="feature">{icon("parking")}<div><h2 class="feature__title">Паркінг</h2><p>На території готелю доступна приватна безкоштовна автостоянка (попереднє резервування місця не потрібне).</p></div></div>'
    amen = "\n".join(f'            <li class="amenity">{icon(i)}{esc(t)}</li>' for i, t in AMENITIES + [tuple(x) for x in a["extra_amenities"]])
    tour = ""
    if a["tour"]:
        tour = f'''        <div class="apt__block">
          <h2 class="h3">3D-тур апартаментами</h2>
          <div class="map tour" data-map data-src="{a["tour"]}" data-title="3D-тур: {esc(a["name"])}">
            <div class="map__cover">
              <img src="assets/img/room-{s}-p4-1280.webp" width="1280" height="724" alt="" loading="lazy">
              <button class="btn btn--light" type="button" data-map-load>{icon("route")}Відкрити 3D-тур</button>
            </div>
          </div>
        </div>'''
    note = ""
    if a["note"]:
        note = f'        <p class="room-note">{icon("info")}<span>{esc(a["note"])}</span></p>'
    opts = "".join(f'<option value="{i}"{" selected" if i == 2 else ""}>{i}</option>' for i in range(1, a["max_adults"] + 1))
    others = "\n".join(room_card(o) for o in APARTMENTS if o["slug"] != s)
    vals = {
        "A_SLUG": s, "A_NAME": esc(a["name"]), "A_SHORT": esc(a["short"]), "A_AREA": str(a["area"]),
        "A_GUESTS": esc(a["guests"]), "A_BEDS": esc(a["beds"]), "A_PRICE": a["price"], "A_MAX": str(a["max_adults"]),
        "A_SUMMARY": esc(a["summary"]), "A_INTRO": esc(a["intro"]), "A_ALT1": esc(a["photos"][0]),
        "A_COUNT": str(n), "A_THUMBS": "\n".join(thumbs), "A_SECTIONS": sections, "A_AMENITIES": amen,
        "A_TOUR": tour, "A_NOTE": note, "A_ADULT_OPTS": opts, "A_OTHERS": others, "A_ROOMS_JSON": rooms_json(),
    }
    text = include(tpl)
    text = text.replace('{{NAV_APART}}', ' is-active')
    return finish(text, f"apartment-{s}.html", vals)


def rules_toc() -> str:
    body = (PARTIALS / "rules-body.html").read_text(encoding="utf-8")
    return "\n".join(f'            <li><a href="#{i}">{t}</a></li>' for i, t in re.findall(r'<h2 id="(r\d+)">([^<]+)</h2>', body))


PAGES = {
    "index.html": {},
    "invest.html": {},
    "404.html": {},
    "booking.html": {"ROOM_LIST": "\n".join(booking_row(a) for a in APARTMENTS), "ROOMS_JSON": rooms_json()},
    "rules.html": {"RULES_TOC": rules_toc()},
}
if (SRC / "en.html").exists():
    PAGES["en.html"] = {}

for page, extra in PAGES.items():
    (ROOT / page).write_text(finish((SRC / page).read_text(encoding="utf-8"), page, extra), encoding="utf-8")
    print("built", page)

tpl = (SRC / "apartment.html").read_text(encoding="utf-8")
for a in APARTMENTS:
    out = f"apartment-{a['slug']}.html"
    (ROOT / out).write_text(build_apartment(a, tpl), encoding="utf-8")
    print("built", out)
