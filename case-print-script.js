/* =========================================================
   КЕЙС PRINT & GRAPHIC — ИНТЕРАКТИВ
========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     0. СИНХРОНИЗАЦИЯ ВЫСОТЫ ХЕДЕРА
  ========================================================= */
  const caseHeader = $('.case-header');
  function syncHeaderHeight() {
    if (!caseHeader) return;
    document.documentElement.style.setProperty('--header-h', caseHeader.offsetHeight + 'px');
  }
  syncHeaderHeight();
  window.addEventListener('load', syncHeaderHeight);
  window.addEventListener('resize', syncHeaderHeight);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncHeaderHeight);

  /* =========================================================
     1. КУРСОР
  ========================================================= */
  const cursor = $('#cursor');
  if (cursor) {
    let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
    let cursorX = mouseX, cursorY = mouseY;
    document.addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; }, { passive: true });
    (function renderCursor() {
      cursorX += (mouseX - cursorX) * 0.2;
      cursorY += (mouseY - cursorY) * 0.2;
      cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(renderCursor);
    })();
    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      const hot = t && t.closest && t.closest('a, button, .color-chip, .h-marquee-track img, .lb-slot, .lb-thumb, #customScrollbar');
      cursor.classList.toggle('hovering', !!hot);
    }, { passive: true });
  }

  /* =========================================================
     2. МЕНЮ КЕЙСА + ПОДСВЕТКА
  ========================================================= */
  const burger  = $('#case-burger');
  const caseNav = $('#case-nav');
  const caseLinks = $$('.case-nav a');
  const spySections = ['about', 'marketing', 'identity', 'editorial']
    .map(id => document.getElementById(id))
    .filter(Boolean);

  if (burger && caseNav) {
    burger.addEventListener('click', () => {
      burger.classList.toggle('active');
      caseNav.classList.toggle('active');
      const isOpen = caseNav.classList.contains('active');
      burger.setAttribute('aria-expanded', String(isOpen));
      burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    });
    caseLinks.forEach(link => {
      link.addEventListener('click', () => {
        burger.classList.remove('active');
        caseNav.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && caseNav.classList.contains('active')) {
        caseNav.classList.remove('active');
        burger.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
        burger.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (caseNav.classList.contains('active') && !e.target.closest('.case-header')) {
        caseNav.classList.remove('active');
        burger.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  let spyTick = false;
  function updateSpy() {
    spyTick = false;
    const headerH = caseHeader ? caseHeader.offsetHeight : 66;
    const line = window.scrollY + headerH + 100;
    const atBottom = Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 4;
    let current = atBottom ? 'editorial' : '';
    if (!current) {
      spySections.forEach(s => { if (line >= s.offsetTop) current = s.id; });
    }
    caseLinks.forEach(link => {
      const on = link.getAttribute('href') === `#${current}`;
      link.classList.toggle('active', on);
      if (on) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', () => {
    if (!spyTick) { spyTick = true; requestAnimationFrame(updateSpy); }
  }, { passive: true });
  updateSpy();

  /* =========================================================
     3. ГОРИЗОНТАЛЬНЫЕ ЛЕНТЫ (ДУБЛИРОВАНИЕ)
  ========================================================= */
  const tracks = $$('.h-marquee-track');
  tracks.forEach(track => {
    track.innerHTML += track.innerHTML; // Дублируем для бесконечности
  });

  /* =========================================================
     4. ГАЛЕРЕЯ (ЛАЙТБОКС)
  ========================================================= */
  const GALLERIES = {};

  // Собираем картинки из каждой ленты в отдельные галереи
  tracks.forEach(track => {
    const galleryKey = track.dataset.gallery;
    if (!galleryKey) return;
    
    // Берем только первые элементы (без дубликатов)
    const children = Array.from(track.children);
    const halfLength = children.length / 2;
    
    GALLERIES[galleryKey] = {
      title: '',
      kicker: 'Портфолио · Галерея',
      items: []
    };

    for (let i = 0; i < halfLength; i++) {
      const img = children[i];
      GALLERIES[galleryKey].items.push({
        src: img.src,
        alt: img.alt,
        label: img.alt || `Изображение ${i + 1}`
      });
    }
  });

  // Задаем красивые заголовки для галерей
  if (GALLERIES['marketing']) GALLERIES['marketing'].title = 'Реклама и Digital';
  if (GALLERIES['identity']) GALLERIES['identity'].title = 'Фирменный стиль и айдентика';
  if (GALLERIES['editorial']) GALLERIES['editorial'].title = 'Верстка и полиграфия';

  const getPerPage = () => window.innerWidth <= 768 ? 2 : 4;
  function perPageFor(key) {
    const g = GALLERIES[key];
    return g && g.single ? 1 : getPerPage();
  }
  function galleryItems(key) {
    const g = GALLERIES[key];
    if (!g) return [];
    return g.items || [];
  }

  const lbRoot    = $('#lightbox');
  const lbTitle   = $('#lb-title');
  const lbKicker  = $('.lb-kicker');
  const lbCounter = $('#lb-counter');
  const lbStage   = $('#lb-stage');
  const lbThumbs  = $('#lb-thumbs');
  const lbPrev    = $('#lb-prev');
  const lbNext    = $('#lb-next');
  const lbClose   = $('#lb-close');
  const lbState = { key: null, page: 0, active: 0, open: false, lastFocus: null, closeTimer: null };
  let swipeAt = 0;

  function lbRender(direction) {
    const g = GALLERIES[lbState.key];
    const items = galleryItems(lbState.key);
    if (!g || !items.length || !lbStage) return;
    const PER_PAGE = perPageFor(lbState.key);
    const start = lbState.page * PER_PAGE;
    const end = Math.min(start + PER_PAGE, items.length);

    lbStage.innerHTML = '';

    for (let i = start; i < end; i++) {
      const it = items[i];
      const slot = document.createElement('figure');
      slot.className = 'lb-slot' + (i === lbState.active ? ' is-active' : '');
      const num = document.createElement('figcaption');
      num.className = 'lb-slot-num';
      num.textContent = String(i + 1).padStart(2, '0');
      const img = document.createElement('img');
      img.src = it.src;
      img.alt = it.alt;
      img.decoding = 'async';
      img.draggable = false;
      slot.append(num, img);
      slot.addEventListener('click', () => {
        if (Date.now() - swipeAt < 350) return;
        lbSetActive(i);
      });
      lbStage.appendChild(slot);
    }

    lbCounter.textContent = `${start + 1}–${end} / ${items.length}`;

    $$('.lb-thumb', lbThumbs).forEach((t, i) => {
      const on = i === lbState.active;
      t.classList.toggle('active', on);
      if (on) {
        t.setAttribute('aria-current', 'true');
        lbThumbs.scrollTo({
          left: t.offsetLeft - (lbThumbs.clientWidth - t.offsetWidth) / 2,
          behavior: reduceMotion ? 'auto' : 'smooth'
        });
      } else {
        t.removeAttribute('aria-current');
      }
    });

    if (direction && !reduceMotion) {
      lbStage.classList.remove('swap-next', 'swap-prev');
      void lbStage.offsetWidth;
      lbStage.classList.add(direction > 0 ? 'swap-next' : 'swap-prev');
    }
  }

  function lbSetActive(i) {
    const PER_PAGE = perPageFor(lbState.key);
    const page = Math.floor(i / PER_PAGE);
    const dir = page === lbState.page ? 0 : (page > lbState.page ? 1 : -1);
    lbState.page = page;
    lbState.active = i;
    lbRender(dir);
  }

  function lbGo(dir) {
    const items = galleryItems(lbState.key);
    if (!items.length) return;
    const PER_PAGE = perPageFor(lbState.key);
    const pages = Math.ceil(items.length / PER_PAGE);
    lbState.page = (lbState.page + dir + pages) % pages;
    lbState.active = lbState.page * PER_PAGE;
    lbRender(dir);
  }

  function openGallery(key, index = 0) {
    const g = GALLERIES[key];
    const items = galleryItems(key);
    if (!g || !items.length || !lbRoot) return;
    clearTimeout(lbState.closeTimer);
    lbState.key = key;
    const PER_PAGE = perPageFor(key);
    const safeIndex = Math.max(0, Math.min(index, items.length - 1));
    lbState.page = Math.floor(safeIndex / PER_PAGE);
    lbState.active = safeIndex;
    lbState.open = true;
    lbState.lastFocus = document.activeElement;
    lbTitle.textContent = g.title || 'Галерея';
    if (lbKicker) lbKicker.textContent = g.kicker || 'Портфолио';
    lbThumbs.innerHTML = '';
    items.forEach((it, i) => {
      const b = document.createElement('button');
      b.className = 'lb-thumb';
      b.type = 'button';
      b.setAttribute('aria-label', `${it.label} — показать`);
      const im = document.createElement('img');
      im.src = it.src;
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      im.draggable = false;
      b.appendChild(im);
      b.addEventListener('click', () => lbSetActive(i));
      lbThumbs.appendChild(b);
    });
    lbRoot.hidden = false;
    void lbRoot.offsetWidth;
    lbRoot.classList.add('open');
    document.documentElement.classList.add('lb-open');
    lbRender(0);
    lbClose.focus();
  }

  function closeGallery() {
    if (!lbState.open) return;
    lbState.open = false;
    lbRoot.classList.remove('open');
    document.documentElement.classList.remove('lb-open');
    const done = () => {
      lbRoot.hidden = true;
      lbStage.innerHTML = '';
      lbThumbs.innerHTML = '';
    };
    if (reduceMotion) done();
    else lbState.closeTimer = setTimeout(done, 260);
    if (lbState.lastFocus && document.contains(lbState.lastFocus)) lbState.lastFocus.focus();
  }

  if (lbRoot) {
    lbClose.addEventListener('click', closeGallery);
    lbPrev.addEventListener('click', () => lbGo(-1));
    lbNext.addEventListener('click', () => lbGo(1));
    lbRoot.addEventListener('click', (e) => {
      if (e.target.closest('[data-lb-close]')) closeGallery();
    });
    document.addEventListener('keydown', (e) => {
      if (!lbState.open) return;
      if (e.key === 'Escape') { closeGallery(); return; }
      if (e.key === 'ArrowRight') { lbGo(1); return; }
      if (e.key === 'ArrowLeft')  { lbGo(-1); return; }
      if (e.key === 'Tab') {
        const focusables = $$('button, [tabindex="0"]', lbRoot)
          .filter(el => !el.disabled && el.getClientRects().length);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });
    
    // Привязка кнопок галереи
    $$('.gallery-btn[data-gallery]').forEach(btn => {
      btn.addEventListener('click', () => openGallery(btn.dataset.gallery, 0));
    });

    // Привязка кликов по картинкам в лентах
    $$('.h-marquee-track img').forEach((img, i) => {
      img.addEventListener('click', (e) => {
        e.preventDefault();
        const track = img.closest('.h-marquee-track');
        if (track && track.dataset.gallery) {
          // Находим индекс картинки внутри оригинального массива (без дублей)
          const children = Array.from(track.children);
          const index = children.indexOf(img) % (children.length / 2);
          openGallery(track.dataset.gallery, index);
        }
      });
    });
    
    // Свайп на мобилке
    let swipeId = null, swipeX = 0, swipeY = 0;
    lbStage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      swipeId = e.pointerId; swipeX = e.clientX; swipeY = e.clientY;
    });
    lbStage.addEventListener('pointerup', (e) => {
      if (swipeId !== e.pointerId) return;
      swipeId = null;
      const dx = e.clientX - swipeX;
      const dy = e.clientY - swipeY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swipeAt = Date.now();
        lbGo(dx < 0 ? 1 : -1);
      }
    });
    lbStage.addEventListener('pointercancel', () => { swipeId = null; });
  }

  /* =========================================================
     5. ПАЛИТРА: КОПИРОВАНИЕ HEX + TOAST (Оставлено на всякий случай)
  ========================================================= */
  const toastEl  = $('#toast');
  const toastMsg = $('#toast-msg');
  let toastTimer;
  function showToast(message) {
    if (!toastEl || !toastMsg) return;
    toastMsg.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
  }
  const toastClose = $('#toast-close');
  if (toastClose) toastClose.addEventListener('click', () => toastEl.classList.remove('show'));

  $$('.color-chip').forEach(chip => {
    const hex  = chip.dataset.hex;
    if(!hex) return;
    chip.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(hex);
        showToast(`HEX ${hex} скопирован!`);
        chip.classList.add('copied');
        setTimeout(() => chip.classList.remove('copied'), 1600);
      } catch (err) {
        showToast('Ошибка копирования');
      }
    });
  });

  /* =========================================================
     6. КАСТОМНЫЙ СКРОЛЛБАР
  ========================================================= */
  const scroller = $('#customScrollbar');
  if (scroller) {
    let beads = [], beadState = [];
    const MAX_TRAIL = 44, TRAIL_FULL_SPEED = 20, TRAIL_SMOOTH = 0.18, FOLLOW = 0.32;
    let prevScroll = window.scrollY, velocitySmooth = 0;

    function getMetrics() {
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const maxScroll = Math.max(0, docHeight - winHeight);
      const thumbHeight = Math.max(120, (winHeight / Math.max(1, docHeight)) * winHeight);
      return { winHeight, maxScroll, thumbHeight, maxThumbTop: Math.max(1, winHeight - thumbHeight) };
    }

    function buildBeads() {
      scroller.innerHTML = '';
      beads = []; beadState = [];
      const m = getMetrics();
      if (m.maxScroll <= 0) { scroller.classList.remove('visible'); return; }
      const count = Math.min(30, Math.max(4, Math.floor(m.thumbHeight / 18)));
      const spacing = m.thumbHeight / count;
      for (let i = 0; i < count; i++) {
        const bead = document.createElement('div');
        bead.className = 'custom-scrollbar-bead';
        scroller.appendChild(bead);
        beads.push(bead);
        beadState.push({ y: 0, trail: 0 });
      }
      const thumbTop = (window.scrollY / m.maxScroll) * (window.innerHeight - m.thumbHeight);
      for (let i = 0; i < count; i++) {
        const y = thumbTop + i * spacing + spacing / 2;
        beadState[i].y = y;
        beads[i].style.transform = `translate3d(0, ${y}px, 0)`;
      }
      prevScroll = window.scrollY;
      velocitySmooth = 0;
      scroller.classList.add('visible');
    }

    function animateScrollbar() {
      if (beadState.length > 0) {
        const currentScroll = window.scrollY;
        const delta = currentScroll - prevScroll;
        prevScroll = currentScroll;
        velocitySmooth += (delta - velocitySmooth) * 0.2;
        const m = getMetrics();
        if (m.maxScroll > 0) {
          const thumbTop = (currentScroll / m.maxScroll) * (m.winHeight - m.thumbHeight);
          const count = beadState.length;
          const spacing = m.thumbHeight / count;
          const speedFactor = Math.min(1, Math.abs(velocitySmooth) / TRAIL_FULL_SPEED);
          const isDragging = scroller.classList.contains('dragging');

          for (let i = 0; i < count; i++) {
            const s = beadState[i];
            const baseY = thumbTop + i * spacing + spacing / 2;
            const t = count > 1 ? i / (count - 1) : 0;
            let targetTrail = 0;
            if (!reduceMotion && !isDragging) {
              if (velocitySmooth > 0.5)       targetTrail = -Math.pow(1 - t, 2) * speedFactor * MAX_TRAIL;
              else if (velocitySmooth < -0.5) targetTrail =  Math.pow(t, 2)     * speedFactor * MAX_TRAIL;
            }
            s.trail += (targetTrail - s.trail) * TRAIL_SMOOTH;
            const followRate = isDragging ? 1 : FOLLOW;
            s.y += (baseY + s.trail - s.y) * followRate;
            const renderY = Math.max(6, Math.min(m.winHeight - 6, s.y));
            beads[i].style.transform = `translate3d(0, ${renderY}px, 0)`;
          }
        }
      }
      requestAnimationFrame(animateScrollbar);
    }

    buildBeads();
    animateScrollbar();
    window.addEventListener('load', buildBeads);
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(buildBeads, 150);
    });

    let dragPointerId = null;
    let savedScrollBehavior = '';

    function setScrollFromPointer(clientY) {
      const m = getMetrics();
      if (m.maxScroll <= 0) return;
      const rect = scroller.getBoundingClientRect();
      const y = clientY - rect.top;
      const p = Math.max(0, Math.min(1, (y - m.thumbHeight / 2) / m.maxThumbTop));
      window.scrollTo({ top: p * m.maxScroll, behavior: 'instant' });
    }
    function onDragMove(ev) { if (ev.pointerId === dragPointerId) setScrollFromPointer(ev.clientY); }
    function onDragEnd(ev) { if (ev.pointerId === dragPointerId) endDrag(); }
    function onLostCapture() { endDrag(); }
    function onWindowBlur()  { endDrag(); }

    function endDrag() {
      if (dragPointerId === null) return;
      dragPointerId = null;
      scroller.classList.remove('dragging');
      document.documentElement.style.scrollBehavior = savedScrollBehavior;
      document.removeEventListener('pointermove', onDragMove);
      document.removeEventListener('pointerup', onDragEnd);
      document.removeEventListener('pointercancel', onDragEnd);
      scroller.removeEventListener('lostpointercapture', onLostCapture);
      window.removeEventListener('blur', onWindowBlur);
    }

    scroller.addEventListener('pointerdown', (e) => {
      if (dragPointerId !== null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      dragPointerId = e.pointerId;
      scroller.classList.add('dragging');
      savedScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      try { scroller.setPointerCapture(e.pointerId); } catch (err) {}
      document.addEventListener('pointermove', onDragMove);
      document.addEventListener('pointerup', onDragEnd);
      document.addEventListener('pointercancel', onDragEnd);
      scroller.addEventListener('lostpointercapture', onLostCapture);
      window.addEventListener('blur', onWindowBlur);
      setScrollFromPointer(e.clientY);
    });
  }

  /* =========================================================
     7. ФУТЕР: КНОПКА «НАВЕРХ»
  ========================================================= */
  const toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }
});