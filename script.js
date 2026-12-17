/* =========================================================
   AROMA COFFEE — script.js
   Чистий JavaScript, без залежностей.
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Шапка, прогрес, «нагору», паралакс ---------- */
  var header = $('#header');
  var progressBar = $('#progressBar');
  var toTop = $('#toTop');
  var heroBg = $('#heroBg');
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var max = document.documentElement.scrollHeight - window.innerHeight;

    header.classList.toggle('is-scrolled', y > 40);
    toTop.classList.toggle('is-visible', y > 700);
    progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';

    if (heroBg && !reduceMotion && y < window.innerHeight * 1.2) {
      heroBg.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0) scale(1.04)';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Мобільне меню ---------- */
  var burger = $('#burger');
  var nav = $('#nav');

  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    nav.classList.toggle('is-open', open);
    header.classList.toggle('is-menu-open', open);
    document.body.classList.toggle('is-locked', open);
  }
  burger.addEventListener('click', function () {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });
  $$('a', nav).forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 980 && nav.classList.contains('is-open')) { setMenu(false); }
  });

  /* ---------- Плавна прокрутка до якорів ---------- */
  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (id.length < 2) { return; }
      var target = document.getElementById(id.slice(1));
      if (!target) { return; }
      e.preventDefault();
      var top = id === '#home' ? 0 : target.getBoundingClientRect().top + window.pageYOffset - 62;
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (history.replaceState) { history.replaceState(null, '', id); }
    });
  });

  /* ---------- Анімація появи блоків ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Активний пункт навігації ---------- */
  var navLinks = $$('.nav__link');
  var sections = navLinks.map(function (l) { return document.getElementById(l.getAttribute('href').slice(1)); });
  // «Відгуки» не мають окремого пункту — підсвічуємо «Про нас» → залишаємо попередній, тож враховуємо лише пункти меню
  function updateActive() {
    var pos = (window.pageYOffset || 0) + window.innerHeight * 0.35;
    var current = 0;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= pos) { current = i; } });
    if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) { current = sections.length - 1; }
    navLinks.forEach(function (l, i) {
      l.classList.toggle('is-active', i === current);
      if (i === current) { l.setAttribute('aria-current', 'true'); } else { l.removeAttribute('aria-current'); }
    });
  }
  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  /* ---------- Перемикання категорій меню ---------- */
  var tabs = $$('.tab');
  var panels = $$('.menu__panel');

  function selectTab(tab, focus) {
    var target = tab.getAttribute('data-target');
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach(function (p) {
      var on = p.id === 'panel-' + target;
      p.classList.toggle('is-active', on);
      if (on) { p.removeAttribute('hidden'); } else { p.setAttribute('hidden', ''); }
    });
    if (focus) { tab.focus(); }
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') { next = tabs[(i + 1) % tabs.length]; }
      if (e.key === 'ArrowLeft') { next = tabs[(i - 1 + tabs.length) % tabs.length]; }
      if (e.key === 'Home') { next = tabs[0]; }
      if (e.key === 'End') { next = tabs[tabs.length - 1]; }
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* ---------- Галерея: lightbox ---------- */
  var items = $$('.gitem');
  var lb = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lbIndex = 0;
  var lastFocus = null;

  function showLb(i) {
    lbIndex = (i + items.length) % items.length;
    var it = items[lbIndex];
    var thumb = $('img', it);
    lbImg.src = it.getAttribute('data-full');
    lbImg.alt = thumb ? thumb.alt : '';
    lbCap.textContent = it.getAttribute('data-caption') || '';
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    showLb(i);
    lb.hidden = false;
    document.body.classList.add('is-locked');
    $('[data-lb="close"]', lb).focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.classList.remove('is-locked');
    lbImg.removeAttribute('src');
    if (lastFocus) { lastFocus.focus(); }
  }
  items.forEach(function (it, i) { it.addEventListener('click', function () { openLb(i); }); });
  lb.addEventListener('click', function (e) {
    var act = e.target.getAttribute && e.target.getAttribute('data-lb');
    if (act === 'close' || e.target === lb) { closeLb(); }
    if (act === 'next') { showLb(lbIndex + 1); }
    if (act === 'prev') { showLb(lbIndex - 1); }
  });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) { return; }
    if (e.key === 'Escape') { closeLb(); }
    if (e.key === 'ArrowRight') { showLb(lbIndex + 1); }
    if (e.key === 'ArrowLeft') { showLb(lbIndex - 1); }
    if (e.key === 'Tab') { // утримуємо фокус усередині діалогу
      var f = $$('button', lb);
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var touchX = null;
  lb.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (touchX === null) { return; }
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) { showLb(lbIndex + (dx < 0 ? 1 : -1)); }
    touchX = null;
  }, { passive: true });

  /* ---------- Статус «Відчинено / Зачинено» (за київським часом) ---------- */
  var statusEl = $('#openStatus');
  function kyivHour() {
    var zones = ['Europe/Kyiv', 'Europe/Kiev'];
    for (var i = 0; i < zones.length; i++) {
      try {
        var parts = new Intl.DateTimeFormat('en-GB', { timeZone: zones[i], hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':');
        return parseInt(parts[0], 10) + parseInt(parts[1], 10) / 60;
      } catch (err) { /* пробуємо наступну назву зони */ }
    }
    var d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }
  function updateStatus() {
    if (!statusEl) { return; }
    var h = kyivHour();
    var open = h >= 8 && h < 21;
    statusEl.hidden = false;
    statusEl.textContent = open ? 'Відчинено' : 'Зачинено';
    statusEl.className = 'status ' + (open ? 'is-open' : 'is-closed');
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- Форма зворотного зв'язку (демонстраційна) ---------- */
  var form = $('#contactForm');
  var submitBtn = $('#submitBtn');
  var btnLabel = $('.btn__label', submitBtn);
  var result = $('#formResult');

  var rules = {
    name: function (v) {
      v = v.trim();
      if (!v) { return 'Вкажіть, як до вас звертатись.'; }
      if (v.length < 2) { return 'Ім\'я має містити щонайменше 2 символи.'; }
      if (/[0-9@]/.test(v)) { return 'Ім\'я не повинно містити цифр або символу @.'; }
      return '';
    },
    contact: function (v) {
      v = v.trim();
      if (!v) { return 'Вкажіть телефон або e-mail, щоб ми могли відповісти.'; }
      var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      var digits = v.replace(/[^\d]/g, '');
      var isPhone = /^[+\d\s()\-]+$/.test(v) && digits.length >= 10 && digits.length <= 13;
      return (isEmail || isPhone) ? '' : 'Введіть коректний e-mail або номер телефону.';
    },
    message: function (v) {
      v = v.trim();
      if (!v) { return 'Напишіть кілька слів про ваше питання.'; }
      if (v.length < 10) { return 'Повідомлення занадто коротке — мінімум 10 символів.'; }
      return '';
    },
    consent: function (_v, el) { return el.checked ? '' : 'Підтвердьте, що розумієте: форма демонстраційна.'; }
  };

  function validateField(el) {
    var rule = rules[el.name];
    if (!rule) { return true; }
    var msg = rule(el.value, el);
    var wrap = el.closest('.field');
    var err = $('#' + el.id + '-err');
    err.textContent = msg;
    wrap.classList.toggle('is-invalid', !!msg);
    wrap.classList.toggle('is-valid', !msg && el.type !== 'checkbox' && el.value.trim() !== '');
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  ['name', 'contact', 'message', 'consent'].forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('blur', function () { if (el.type !== 'checkbox') { validateField(el); } });
    el.addEventListener('input', function () {
      if (el.closest('.field').classList.contains('is-invalid')) { validateField(el); }
    });
    el.addEventListener('change', function () { if (el.type === 'checkbox') { validateField(el); } });
  });

  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('is-loading', on);
    submitBtn.setAttribute('aria-busy', String(on));
    btnLabel.textContent = on ? 'Перевіряємо…' : 'Надіслати (демо)';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    result.hidden = true;

    var fields = ['name', 'contact', 'message', 'consent'].map(function (id) { return document.getElementById(id); });
    var firstBad = null;
    fields.forEach(function (el) { if (!validateField(el) && !firstBad) { firstBad = el; } });
    if (firstBad) { firstBad.focus(); return; }

    setLoading(true);
    // Імітуємо короткий етап обробки. Жодних мережевих запитів не відбувається.
    window.setTimeout(function () {
      setLoading(false);
      var name = document.getElementById('name').value.trim().split(/\s+/)[0];
      result.innerHTML = '';
      var title = document.createElement('strong');
      title.textContent = 'Форму заповнено правильно, ' + name + '!';
      var text = document.createElement('span');
      text.textContent = 'Але це демонстраційна форма: повідомлення нікуди не надіслано, а введені дані не збережено. ' +
        'У робочій версії тут буде підключено відправку на e-mail, у Telegram або CRM кав\'ярні.';
      result.appendChild(title);
      result.appendChild(text);
      result.hidden = false;
      form.reset();
      $$('.field', form).forEach(function (f) { f.classList.remove('is-valid', 'is-invalid'); });
      $$('input, textarea', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
      result.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    }, 1100);
  });

  /* ---------- Рік у футері ---------- */
  var yearEl = $('#year');
  if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }
})();
