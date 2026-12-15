/* BUKA Apart-Hotel & SPA — site scripts (no dependencies) */
(function () {
  'use strict';

  /**
   * Куди надсилати заявки з форм.
   * Вкажіть URL вебхука CRM / Telegram-бота / бекенду (приймає POST JSON).
   * Поки порожньо — форма відкриває поштовий клієнт з готовим листом на адресу з data-recipient.
   */
  var CONFIG = window.BUKA_CONFIG || { leadEndpoint: '' };

  var doc = document.documentElement;
  var EN = doc.lang === 'en';
  doc.classList.remove('no-js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- header ---------- */
  var header = $('[data-header]');
  var mbar = $('[data-mbar]');
  var heroEl = $('.hero, .ihero, .phero');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-solid', y > 24);
    if (mbar) {
      var threshold = heroEl ? heroEl.offsetHeight * 0.75 : 400;
      var nearEnd = (window.innerHeight + y) > (document.body.scrollHeight - 260);
      mbar.classList.toggle('is-visible', y > threshold && !nearEnd);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* active nav link */
  var navLinks = $$('.nav__link[href^="#"]');
  if ('IntersectionObserver' in window && navLinks.length) {
    var map = {};
    navLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var link = map[e.target.id];
        if (!link) return;
        if (e.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove('is-active'); });
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) navObs.observe(s); });
  }

  /* ---------- phone dropdown ---------- */
  $$('[data-dropdown]').forEach(function (dd) {
    var btn = $('button', dd);
    var set = function (open) { dd.setAttribute('data-open', open ? 'true' : 'false'); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(dd.getAttribute('data-open') !== 'true'); });
    dd.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover)').matches) set(true); });
    dd.addEventListener('mouseleave', function () { if (window.matchMedia('(hover: hover)').matches) set(false); });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  });

  /* ---------- mobile menu ---------- */
  var menu = $('[data-menu]');
  var openBtn = $('[data-menu-open]');
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('no-scroll', open);
    if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var c = $('[data-menu-close]', menu); if (c) setTimeout(function () { c.focus(); }, 50); }
    else if (openBtn) openBtn.focus({ preventScroll: true });
  }
  if (menu) {
    menu.setAttribute('aria-hidden', 'true');
    var origSet = setMenu;
    setMenu = function (open) { origSet(open); menu.setAttribute('aria-hidden', open ? 'false' : 'true'); };
    if (openBtn) openBtn.addEventListener('click', function () { setMenu(true); });
    $$('[data-menu-close]', menu).forEach(function (b) { b.addEventListener('click', function () { setMenu(false); }); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    $$('[data-open-dialog]', menu).forEach(function (b) { b.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1180 && menu.classList.contains('is-open')) setMenu(false); });
  }

  /* ---------- booking: dates, guests, live room list, reservation request ---------- */
  function iso(d) { var m = d.getMonth() + 1, day = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day; }
  function ua(isoStr) { var p = isoStr.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function addDays(isoStr, n) { var p = isoStr.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return iso(d); }
  function nightsBetween(a, b) { var pa = a.split('-'), pb = b.split('-'); return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 864e5); }
  function plural(n, one, few, many) { var m10 = n % 10, m100 = n % 100; return n + ' ' + (m10 === 1 && m100 !== 11 ? one : (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many)); }
  function parseDate(v) { if (!v) return ''; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v; var m = v.match(/^(\d{2})\.(\d{2})\.(\d{4})$/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  var today = iso(new Date());
  var ROOMS = window.BUKA_ROOMS || {};
  var params = new URLSearchParams(window.location.search);
  var bookingState = { from: today, to: addDays(today, 1), adults: '2', children: '0' };
  (function () {
    var f = parseDate(params.get('from')), t = parseDate(params.get('to'));
    if (f && f >= today) { bookingState.from = f; bookingState.to = addDays(f, 1); }
    if (t && t > bookingState.from) bookingState.to = t;
    if (/^[1-4]$/.test(params.get('adults') || '')) bookingState.adults = params.get('adults');
    if (/^[0-2]$/.test(params.get('children') || '')) bookingState.children = params.get('children');
  })();
  function guestsText(st) {
    var a = +st.adults, c = +st.children;
    return plural(a, 'дорослий', 'дорослих', 'дорослих') + (c ? ', ' + plural(c, 'дитина', 'дитини', 'дітей') + ' до 6 р.' : '');
  }
  function datesText(st) {
    var n = nightsBetween(st.from, st.to);
    return ua(st.from) + ' — ' + ua(st.to) + ' · ' + plural(n, 'ніч', 'ночі', 'ночей');
  }
  function setSelect(sel, v) {
    if (!sel) return;
    for (var k = 0; k < sel.options.length; k++) if (sel.options[k].value === v && !sel.options[k].disabled) { sel.value = v; return; }
    sel.value = sel.options[sel.options.length - 1].value;
  }
  function wireDates(from, to) {
    from.min = today; to.min = addDays(from.value || today, 1);
    from.addEventListener('change', function () {
      if (!from.value || from.value < today) from.value = today;
      to.min = addDays(from.value, 1);
      if (!to.value || to.value <= from.value) to.value = addDays(from.value, 1);
    });
    to.addEventListener('change', function () { if (!to.value || to.value <= from.value) to.value = addDays(from.value, 1); });
  }
  function readForm(form) {
    var from = $('[data-date-from]', form), to = $('[data-date-to]', form);
    return { from: from.value || today, to: to.value || addDays(from.value || today, 1), adults: form.elements.adults.value, children: form.elements.children.value };
  }
  function fillForm(form, st) {
    $('[data-date-from]', form).value = st.from;
    $('[data-date-to]', form).value = st.to;
    $('[data-date-to]', form).min = addDays(st.from, 1);
    setSelect(form.elements.adults, st.adults);
    setSelect(form.elements.children, st.children);
  }

  /* live room list on booking.html */
  var liveForm = $('[data-booking-form][data-live]');
  function updateRooms(st) {
    var sum = $('[data-summary]');
    if (sum) sum.textContent = datesText(st) + ' · ' + guestsText(st);
    var n = nightsBetween(st.from, st.to), list = $('[data-room-list]'), fit = [], unfit = [];
    $$('[data-room-card]').forEach(function (card) {
      var max = +card.getAttribute('data-max-adults'), ok = +st.adults <= max;
      card.classList.toggle('is-unfit', !ok);
      var msg = $('[data-unfit-msg]', card);
      if (msg) {
        msg.hidden = ok;
        $('span', msg).textContent = 'Розраховано максимум на ' + plural(max, 'дорослого', 'дорослих', 'дорослих') + '. Для вашої компанії підійдуть апартаменти-студіо або два номери.';
      }
      var tot = $('[data-room-total]', card);
      if (tot) tot.textContent = plural(n, 'ніч', 'ночі', 'ночей') + ' · точну суму підтвердить менеджер';
      (ok ? fit : unfit).push(card);
    });
    if (list) fit.concat(unfit).forEach(function (c) { list.appendChild(c); });
  }

  $$('[data-booking-form]').forEach(function (form) {
    var from = $('[data-date-from]', form), to = $('[data-date-to]', form);
    fillForm(form, bookingState);
    wireDates(from, to);
    var nightsEl = $('[data-nights]', form);
    var refresh = function () {
      var st = readForm(form);
      if (nightsEl) nightsEl.textContent = datesText(st) + ' · ' + guestsText(st);
      if (form === liveForm) updateRooms(st);
    };
    form.addEventListener('change', refresh);
    refresh();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var st = readForm(form);
      track('begin_booking', { from: st.from, to: st.to });
      if (form.hasAttribute('data-reserve-room')) { openReserve(form.getAttribute('data-reserve-room'), st); return; }
      var q = new URLSearchParams(st);
      if (form === liveForm) {
        bookingState = st;
        if (window.history && history.replaceState) history.replaceState(null, '', '?' + q.toString() + '#results');
        updateRooms(st);
        var res = document.getElementById('results');
        if (res) res.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }
      window.location.href = (form.getAttribute('action') || 'booking.html') + '?' + q.toString() + '#results';
    });
  });
  if (liveForm && params.get('room')) {
    var picked = document.getElementById('room-' + params.get('room'));
    if (picked) picked.classList.add('is-picked');
  }

  /* reservation request dialog */
  var rdlg = document.getElementById('reserve-dialog');
  function rvNights() {
    var form = rdlg && $('[data-reserve-form]', rdlg), out = rdlg && $('[data-rv-nights]', rdlg);
    if (form && out) { var st = readForm(form); out.textContent = datesText(st) + ' · ' + guestsText(st); }
  }
  function openReserve(slug, st) {
    if (!rdlg || typeof rdlg.showModal !== 'function') return;
    var r = ROOMS[slug] || { name: 'Апартаменти', img: '', max: 4 };
    st = st || (liveForm ? readForm(liveForm) : bookingState);
    var form = $('[data-reserve-form]', rdlg);
    rdlg.querySelector('[data-form-card]').classList.remove('is-sent');
    $('[data-rsum-room]', rdlg).textContent = r.name;
    $('[data-rsum-meta]', rdlg).textContent = r.price ? 'від ' + r.price + ' грн / ніч' : '';
    var img = $('[data-rsum-img]', rdlg);
    if (img && r.img) img.src = r.img;
    $('[data-rsum-room-input]', rdlg).value = r.name;
    var ad = form.elements.adults, max = r.max || 4;
    for (var k = 0; k < ad.options.length; k++) ad.options[k].disabled = +ad.options[k].value > max;
    fillForm(form, { from: st.from, to: st.to, adults: String(Math.min(+st.adults, max)), children: st.children });
    rvNights();
    rdlg.showModal();
    document.body.classList.add('no-scroll');
    track('open_dialog', { id: 'reserve-dialog', topic: r.name });
  }
  if (rdlg) {
    var rform = $('[data-reserve-form]', rdlg);
    wireDates($('[data-date-from]', rform), $('[data-date-to]', rform));
    rform.addEventListener('change', rvNights);
  }
  $$('[data-reserve]').forEach(function (b) {
    b.addEventListener('click', function () { openReserve(b.getAttribute('data-reserve'), liveForm ? readForm(liveForm) : null); });
  });

  /* ---------- tabs (rooms, infrastructure) ---------- */
  $$('[data-tabs]').forEach(function (root) {
    var tabs = $$('[role="tab"]', root);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        if (on) {
          panel.hidden = false;
          panel.classList.remove('is-entering'); void panel.offsetWidth; panel.classList.add('is-entering');
        } else { panel.hidden = true; }
      });
      if (focus) tab.focus();
      var strip = tab.parentElement;
      if (strip && strip.scrollWidth > strip.clientWidth) {
        strip.scrollTo({ left: tab.offsetLeft - 20, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0];
        if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* ---------- room galleries ---------- */
  $$('[data-gallery]').forEach(function (g) {
    var main = $('[data-gallery-main]', g);
    var thumbs = $$('.gallery__thumbs button', g);
    var count = $('[data-gallery-count]', g);
    var idx = 0;
    function show(i) {
      idx = (i + thumbs.length) % thumbs.length;
      var t = thumbs[idx];
      var src = t.getAttribute('data-src');
      thumbs.forEach(function (b) { b.setAttribute('aria-current', b === t ? 'true' : 'false'); });
      if (count) count.textContent = (idx + 1) + ' / ' + thumbs.length;
      var swap = function () {
        main.srcset = src.replace('-1280.webp', '-720.webp') + ' 720w, ' + src + ' 1280w';
        main.src = src; main.alt = t.getAttribute('data-alt') || '';
      };
      if (reduceMotion) { swap(); return; }
      main.classList.add('is-fading');
      setTimeout(function () { swap(); main.onload = function () { main.classList.remove('is-fading'); }; setTimeout(function () { main.classList.remove('is-fading'); }, 400); }, 180);
    }
    thumbs.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
    var prev = $('[data-gallery-prev]', g), next = $('[data-gallery-next]', g);
    if (prev) prev.addEventListener('click', function () { show(idx - 1); });
    if (next) next.addEventListener('click', function () { show(idx + 1); });
    // swipe
    var x0 = null;
    main.parentElement.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    main.parentElement.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    });
  });

  /* ---------- dialogs ---------- */
  function resetCard(card) {
    if (!card) return;
    card.classList.remove('is-sent');
  }
  $$('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dlg = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (!dlg || typeof dlg.showModal !== 'function') return;
      var topic = btn.getAttribute('data-topic');
      var ti = $('[data-topic-input]', dlg);
      if (ti) ti.value = topic || (EN ? 'General enquiry (EN)' : 'Загальний запит');
      var tl = $('[data-topic-label]', dlg);
      if (tl && topic) tl.textContent = EN ? 'Topic: ' + topic + '. We will check availability for your dates and share current offers.' : 'Тема: ' + topic + '. Розкажемо про наявність на ваші дати та актуальні пропозиції.';
      resetCard($('[data-form-card]', dlg));
      dlg.showModal();
      document.body.classList.add('no-scroll');
      track('open_dialog', { id: dlg.id, topic: topic || '' });
    });
  });
  $$('dialog').forEach(function (dlg) {
    dlg.addEventListener('close', function () { document.body.classList.remove('no-scroll'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    $$('[data-close-dialog]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
  });

  /* ---------- phone mask ---------- */
  function formatPhone(raw) {
    var plus = raw.trim().charAt(0) === '+';
    var d = raw.replace(/\D/g, '');
    if (plus && d && d.charAt(0) !== '3') return '+' + d.slice(0, 15); // international, leave as-is
    if (d.indexOf('380') === 0) d = d;
    else if (d.indexOf('80') === 0) d = '3' + d;
    else if (d.indexOf('0') === 0) d = '38' + d;
    else if (d.length && d.indexOf('3') !== 0) d = '380' + d;
    d = d.slice(0, 12);
    var out = '+' + d.slice(0, 2);
    if (d.length > 2) out += ' ' + d.slice(2, 5);
    if (d.length > 5) out += ' ' + d.slice(5, 8);
    if (d.length > 8) out += ' ' + d.slice(8, 10);
    if (d.length > 10) out += ' ' + d.slice(10, 12);
    return d.length ? out : '';
  }
  function phoneValid(v) {
    var d = v.replace(/\D/g, '');
    if (v.trim().charAt(0) === '+' && d.charAt(0) !== '3') return d.length >= 10 && d.length <= 15;
    return /^380\d{9}$/.test(d);
  }
  $$('[data-phone]').forEach(function (inp) {
    inp.addEventListener('focus', function () { if (!inp.value) inp.value = '+38 0'; });
    inp.addEventListener('blur', function () { if (inp.value.replace(/\D/g, '').length <= 3) inp.value = ''; });
    inp.addEventListener('input', function () {
      var atEnd = inp.selectionStart === inp.value.length;
      inp.value = formatPhone(inp.value);
      if (atEnd) inp.setSelectionRange(inp.value.length, inp.value.length);
    });
  });

  /* ---------- lead forms ---------- */
  function track(event, data) {
    try { window.dataLayer = window.dataLayer || []; window.dataLayer.push(Object.assign({ event: event }, data || {})); } catch (e) { /* noop */ }
  }
  function validate(form) {
    var ok = true, first = null;
    $$('.field', form).forEach(function (f) {
      var inp = $('input, select, textarea', f);
      if (!inp) return;
      var bad = false;
      if (inp.required && !inp.value.trim()) bad = true;
      if (!bad && inp.hasAttribute('data-phone') && inp.value && !phoneValid(inp.value)) bad = true;
      if (!bad && inp.type === 'email' && inp.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value)) bad = true;
      f.classList.toggle('is-invalid', bad);
      inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) { ok = false; if (!first) first = inp; }
    });
    var consent = $('input[name="consent"]', form);
    if (consent) {
      var lbl = consent.closest('.consent');
      lbl.classList.toggle('is-invalid', !consent.checked);
      if (!consent.checked) { ok = false; if (!first) first = consent; }
    }
    if (first) first.focus();
    return ok;
  }
  $$('[data-lead-form]').forEach(function (form) {
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.field'); if (f) f.classList.remove('is-invalid');
      var c = e.target.closest('.consent'); if (c) c.classList.remove('is-invalid');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var data = {};
      $$('input, select, textarea', form).forEach(function (el) {
        if (!el.name || el.name === 'consent') return;
        if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) return;
        if (el.value) data[el.name] = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? ua(el.value) : el.value;
      });
      data.page = location.href;
      data.form = form.getAttribute('data-form-name') || document.title;
      var card = form.closest('[data-form-card]');
      var btn = $('button[type="submit"]', form);
      var done = function (mode) {
        if (btn) btn.classList.remove('is-loading');
        if (card) {
          if (mode === 'mailto') {
            var p = $('.form-success p', card);
            var tel = form.getAttribute('data-fallback-phone') || '+380672009933';
            var telH = tel.replace(/^\+38(\d{3})(\d{3})(\d{2})(\d{2})$/, '+38 $1 $2 $3 $4');
            if (p) p.innerHTML = (EN ? 'We have opened your e-mail app with a ready-made message — just send it and our manager will contact you. Faster by phone: ' : 'Ми відкрили ваш поштовий застосунок із готовим листом — надішліть його, і менеджер зв\'яжеться з вами. Швидше — телефоном: ') + '<a href="tel:' + tel + '"><strong>' + telH + '</strong></a>';
          }
          card.classList.add('is-sent');
        }
        track('generate_lead', { form: data.form, topic: data.topic || '' });
        form.reset();
      };
      if (btn) btn.classList.add('is-loading');
      if (CONFIG.leadEndpoint) {
        fetch(CONFIG.leadEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); done('api'); })
          .catch(function () { mailto(form, data); done('mailto'); });
      } else {
        mailto(form, data); done('mailto');
      }
    });
  });
  var LABELS = { room: 'Апартаменти', from: 'Заїзд', to: 'Виїзд', adults: 'Дорослі', children: 'Діти до 6 р.', name: "Ім'я", phone: 'Телефон', email: 'E-mail', dates: 'Дати', guests: 'Гості', topic: 'Тема', interest: 'Цікавить', comment: 'Коментар', page: 'Сторінка' };
  function mailto(form, data) {
    var to = form.getAttribute('data-recipient') || 'support@bukahotel.com.ua';
    var body = Object.keys(data).filter(function (k) { return k !== 'form'; }).map(function (k) { return (LABELS[k] || k) + ': ' + data[k]; }).join('\n');
    window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(data.form) + '&body=' + encodeURIComponent(body);
  }

  /* ---------- map (click to load) ---------- */
  $$('[data-map]').forEach(function (m) {
    var b = $('[data-map-load]', m);
    if (!b) return;
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = m.getAttribute('data-src');
      f.title = m.getAttribute('data-title') || 'Карта: BUKA Apart-Hotel & SPA';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      m.appendChild(f);
      var cover = $('.map__cover', m); if (cover) cover.remove();
    });
  });

  /* ---------- count-up numbers ---------- */
  var counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, end = +el.getAttribute('data-count');
        var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
        var t0 = null, dur = 1400;
        var step = function (t) {
          if (!t0) t0 = t;
          var k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
          el.textContent = pre + fmt(v) + suf;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }
})();
