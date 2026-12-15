# BUKA Apart-Hotel & SPA — редизайн promo-сайту

Статичний сайт без залежностей: `index.html` (готель), `invest.html` (інвесторам), `404.html`.

## Збірка
Сторінки редагуються в `src/`, спільні частини — у `src/partials/` (іконки, футер).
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
Поля: name, phone, email (інвест), topic/interest, form, page. Після успіху в `dataLayer` пушиться подія `generate_lead`, при переході на бронювання — `begin_booking`.

## Бронювання
Форма дат веде на рушій бронювання: `https://bukahotel.com.ua/booking?from=DD.MM.YYYY&to=DD.MM.YYYY&adults=N&children=N`.

## Дизайн-система
Токени (кольори бренду, типографіка, відступи, радіуси) — на початку `assets/css/styles.css`.
Шрифти Playfair Display + Open Sans розміщені локально (`assets/fonts`), зображення — WebP з `srcset`.
