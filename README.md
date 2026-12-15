# BUKA Apart-Hotel & SPA — редизайн promo-сайту

Статичний сайт без залежностей. Сторінки:

| Файл | Що це |
|---|---|
| `index.html` | Головна сторінка готелю |
| `en.html` | Англійська версія головної |
| `apartment-standard.html`, `apartment-improved.html`, `apartment-deluxe.html`, `apartment-terrace.html`, `apartment-studio.html` | Сторінки апартаментів (галерея, опис, зручності, бронювання) |
| `booking.html` | Бронювання: дати й гості → підбір апартаментів → заявка |
| `rules.html` | Правила бронювання та проживання |
| `invest.html` | Інвесторам (Premium Villas & SPA) |
| `404.html` | Сторінка помилки |

## Збірка
Сторінки редагуються в `src/`, спільні частини — у `src/partials/` (іконки, хедер, футер, вікна заявок, текст правил).
Сторінки апартаментів генеруються з шаблону `src/apartment.html` і даних `src/data/apartments.json` (назви, площі, ціни «від», тексти, підписи фото).
```
python3 build.py
```
Результат записується в корінь проєкту. Для перегляду: `python3 -m http.server` і відкрити http://localhost:8000.

## Заявки (ліди)
Без налаштувань форми відкривають поштовий клієнт з готовим листом (fallback).
Щоб заявки надходили в CRM/Telegram/Google Sheets, перед `main.js` задайте ендпоінт, який приймає POST JSON:
```html
<script>window.BUKA_CONFIG = { leadEndpoint: 'https://your-endpoint.example/lead' };</script>
```
Поля: name, phone, email, topic/interest, room, from, to, adults, children, comment, form, page. Після успіху в `dataLayer` пушиться подія `generate_lead`, при переході на бронювання — `begin_booking`.

## Бронювання
Усі форми дат ведуть на `booking.html?from=YYYY-MM-DD&to=YYYY-MM-DD&adults=N&children=N` (можна додати `&room=terrace`, щоб підсвітити апартаменти).
Кнопка «Забронювати» відкриває заявку на бронювання (дати, гості, апартаменти, контакти) — її отримує відділ бронювання.
Миттєвої онлайн-оплати на цьому сайті немає: перевірка наявності й оплата працюють лише в системі бронювання старого сайту (`https://bukahotel.com.ua/booking?from=DD.MM.YYYY&to=DD.MM.YYYY&adults=N&children=N`).

## Дизайн-система
Токени (кольори бренду, типографіка, відступи, радіуси) — на початку `assets/css/styles.css`.
Шрифт Open Sans (лише без засічок) розміщено локально (`assets/fonts`), зображення — WebP з `srcset`.
