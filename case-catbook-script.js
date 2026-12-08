/* =========================================================
   КЕЙС ГОВОРИТ КОТ — ИНТЕРАКТИВ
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
      const hot = t && t.closest && t.closest('a, button, .mkt, .persona-card, .color-chip, .v-column img, .lb-slot, .lb-thumb, #customScrollbar');
      cursor.classList.toggle('hovering', !!hot);
    }, { passive: true });
  }

  /* =========================================================
     2. МЕНЮ КЕЙСА + ПОДСВЕТКА (КАК В CURE)
  ========================================================= */
  const burger  = $('#case-burger');
  const caseNav = $('#case-nav');
  const caseLinks = $$('.case-nav a');
  const spySections = ['about', 'style', 'layout', 'spreads', 'illustrations']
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
    let current = atBottom ? 'illustrations' : '';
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
     3. ГОРИЗОНТАЛЬНАЯ ЛЕНТА (ОБЛОЖКА/РАЗВОРОТЫ)
  ========================================================= */
  const hTrack = $('#book-spreads-marquee');
  if (hTrack) {
    hTrack.innerHTML += hTrack.innerHTML; // Дублируем для бесконечности
  }

  /* =========================================================
     4. ВЕРТИКАЛЬНЫЕ ЛЕНТЫ (ИЛЛЮСТРАЦИИ, ЛОГИКА CURE)
  ========================================================= */
  const marquees = [];
  const HOVER_RATE = 0.35;
  const unitOwners = new Map();
  const unitRO = ('ResizeObserver' in window)
    ? new ResizeObserver(entries => {
        entries.forEach(en => {
          const st = unitOwners.get(en.target);
          if (st) scheduleMeasure(st);
        });
      })
    : null;

  function columnsForWidth() {
    const w = window.innerWidth;
    if (w <= 560) return 3;
    if (w <= 768) return 4;
    return 5;
  }

  function stripA11y(unit) {
    unit.setAttribute('aria-hidden', 'true');
    unit.querySelectorAll('img').forEach(im => {
      im.alt = '';
      im.tabIndex = -1;
      im.removeAttribute('role');
      im.removeAttribute('aria-label');
    });
  }

  function makeShot(m, n) {
    const img = document.createElement('img');
    img.src = m.src(n);
    img.alt = m.alt(n);
    img.loading = 'eager';
    img.decoding = 'async';
    img.draggable = false;
    img.dataset.screen = n;
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `${m.alt(n)} — открыть в галерее`);
    return img;
  }

  function scheduleMeasure(st) {
    if (st.pending) return;
    st.pending = true;
    requestAnimationFrame(() => { st.pending = false; measureState(st); });
  }

  function measureState(st) {
    if (!st.unitA.isConnected || !st.unitB.isConnected) return;
    const first = st.unitA.querySelector('img');
    if (!first || !first.complete) return;

    const period = st.unitB.offsetTop - st.unitA.offsetTop;
    if (!(period > 0)) return;
    st.period = period;

    if (!st.seeded) {
      st.seeded = true;
      st.offset = (period * st.seed) % period;
      st.applied = -1;
    }

    const viewport = st.col.parentElement ? st.col.parentElement.clientHeight : window.innerHeight;
    const need = viewport + period + 40;
    let guard = 0;
    while (st.col.offsetHeight < need && guard++ < 8) {
      const extra = st.unitA.cloneNode(true);
      stripA11y(extra);
      st.col.appendChild(extra);
    }
    if (st.offset >= period) st.offset %= period;
  }

  function buildColumns(m) {
    m.states.forEach(st => {
      if (unitRO) unitRO.unobserve(st.unitA);
      unitOwners.delete(st.unitA);
    });
    m.states = [];
    m.root.innerHTML = '';
    const cols = columnsForWidth();
    m.cols = cols;

    for (let c = 0; c < cols; c++) {
      const nums = [];
      for (let n = c + 1; n <= m.total; n += cols) nums.push(n);
      if (!nums.length) continue;

      const col = document.createElement('div');
      col.className = 'v-column';

      const unitA = document.createElement('div');
      unitA.className = 'v-unit';
      nums.forEach(n => unitA.appendChild(makeShot(m, n)));

      const unitB = unitA.cloneNode(true);
      stripA11y(unitB);

      col.append(unitA, unitB);
      m.root.appendChild(col);

      const st = {
        col, unitA, unitB,
        period: 0, offset: 0, applied: -1,
        rate: 1, target: 1,
        seeded: false, pending: false,
        seed: (c * 0.23) % 1,
        speed: m.speed * (1 - c * 0.055)
      };
      m.states.push(st);
      unitOwners.set(unitA, st);
      if (unitRO) unitRO.observe(unitA);

      col.addEventListener('pointerover', (e) => {
        if (e.target.matches && e.target.matches('img')) {
          st.target = HOVER_RATE;
          col.classList.add('col-hover');
        }
      });
      col.addEventListener('pointerout', (e) => {
        if (e.target.matches && e.target.matches('img') && !col.contains(e.relatedTarget)) {
          st.target = 1;
          col.classList.remove('col-hover');
        }
      });
      col.addEventListener('focusin', () => {
        st.target = HOVER_RATE;
        col.classList.add('col-hover');
      });
      col.addEventListener('focusout', (e) => {
        if (!col.contains(e.relatedTarget)) {
          st.target = 1;
          col.classList.remove('col-hover');
        }
      });

      col.querySelectorAll('img').forEach(img => {
        if (!img.complete) {
          img.addEventListener('load', () => scheduleMeasure(st), { once: true });
          img.addEventListener('error', () => scheduleMeasure(st), { once: true });
        }
      });

      scheduleMeasure(st);
    }
  }

  function makeMarquee(rootId, opts) {
    const root = document.getElementById(rootId);
    if (!root) return;
    const m = {
      root,
      total: opts.total,
      src: opts.src,
      alt: opts.alt,
      key: opts.key,
      speed: opts.speed,
      cols: 0,
      states: [],
      active: true
    };

    root.addEventListener('pointerleave', () => {
      m.states.forEach(st => { st.target = 1; st.col.classList.remove('col-hover'); });
    });
    root.addEventListener('click', (e) => {
      const img = e.target.closest('img[data-screen]');
      if (!img) return;
      openGallery(m.key, Number(img.dataset.screen) - 1);
    });
    root.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('img[data-screen]')) {
        e.preventDefault();
        openGallery(m.key, Number(e.target.dataset.screen) - 1);
      }
    });

    buildColumns(m);
    marquees.push(m);

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        m.active = entries[0].isIntersecting;
      }, { rootMargin: '160px' });
      io.observe(root);
    }
  }

  const illustrationImages = [
    'closely 1.webp', 'closely 2.webp', 'closely 3.webp', 'closely 4.webp', 'closely 5.webp',
    'little 1.webp', 'little 2.webp', 'little 4.webp', 'little 5.webp', 'little 6.webp', 'little3.webp',
    'medium 1.webp', 'medium 2.webp', 'medium 3.webp', 'medium 4.webp', 'medium 5.webp'
  ];

  makeMarquee('illustrations-marquee', {
    total: illustrationImages.length,
    key: 'illustrations',
    speed: 50,
    src: n => `images/catbooook/${illustrationImages[n - 1]}`,
    alt: n => `Иллюстрация к книге ${n}`
  });

  let mqLast = 0;
  function marqueeEngine(t) {
    const dt = mqLast ? Math.min(0.05, (t - mqLast) / 1000) : 0;
    mqLast = t;
    const ease = 1 - Math.pow(0.91, Math.max(1, dt * 60));
    const frozen = reduceMotion || document.documentElement.classList.contains('lb-open');

    for (let i = 0; i < marquees.length; i++) {
      const m = marquees[i];
      if (!m.active) continue;
      for (let j = 0; j < m.states.length; j++) {
        const st = m.states[j];
        st.rate += (st.target - st.rate) * ease;
        if (!frozen && st.period > 0) {
          st.offset += st.speed * st.rate * dt;
          if (st.offset >= st.period) st.offset %= st.period;
        }
        if (Math.abs(st.offset - st.applied) > 0.05) {
          st.applied = st.offset;
          st.col.style.transform = `translate3d(0, ${(-st.offset).toFixed(2)}px, 0)`;
        }
      }
    }
    requestAnimationFrame(marqueeEngine);
  }
  requestAnimationFrame(marqueeEngine);

  window.addEventListener('load', () => {
    marquees.forEach(m => m.states.forEach(scheduleMeasure));
  });

  let mqResizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(mqResizeTimer);
    mqResizeTimer = setTimeout(() => {
      const need = columnsForWidth();
      marquees.forEach(m => {
        if (m.cols !== need) buildColumns(m);
        else m.states.forEach(scheduleMeasure);
      });
    }, 160);
  });

  /* =========================================================
     5. ГАЛЕРЕЯ (ЛАЙТБОКС, КАК В CURE)
  ========================================================= */
  const GALLERIES = {
    illustrations: {
      title: 'Иллюстрации к книге',
      kicker: 'Говорит КОТ · Галерея',
      total: illustrationImages.length,
      src: n => `images/catbooook/${illustrationImages[n - 1]}`,
      alt: n => `Иллюстрация к книге ${n}`
    }
  };

  const getPerPage = () => window.innerWidth <= 768 ? 2 : 4;
  function perPageFor(key) {
    const g = GALLERIES[key];
    return g && g.single ? 1 : getPerPage();
  }
  function galleryItems(key) {
    const g = GALLERIES[key];
    if (!g) return [];
    if (g.items) return g.items;
    if (!g._items) {
      g._items = [];
      for (let n = 1; n <= g.total; n++) {
        g._items.push({ src: g.src(n), alt: g.alt(n), label: String(n).padStart(2, '0') });
      }
    }
    return g._items;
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
  const lbShell   = $('.lb-shell');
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
    for (let i = end; i < Math.min(end + PER_PAGE, items.length); i++) {
      const p = new Image();
      p.src = items[i].src;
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
    lbTitle.textContent = g.title;
    if (lbKicker) lbKicker.textContent = g.kicker || 'Говорит КОТ · Галерея';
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
    $$('.gallery-btn[data-gallery]').forEach(btn => {
      btn.addEventListener('click', () => openGallery(btn.dataset.gallery, 0));
    });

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
     6. ПАЛИТРА: КОПИРОВАНИЕ HEX + TOAST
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

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-100px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      return legacyCopy(text);
    } catch (e) {
      return legacyCopy(text);
    }
  }
  $$('.color-chip').forEach(chip => {
    const hex  = chip.dataset.hex;
    chip.addEventListener('click', async () => {
      const ok = await copyText(hex);
      if (!ok) { showToast('Не удалось скопировать'); return; }
      chip.classList.add('copied');
      showToast(`HEX ${hex} скопирован!`);
      setTimeout(() => {
        chip.classList.remove('copied');
      }, 1600);
    });
  });

  /* =========================================================
     7. КАСТОМНЫЙ СКРОЛЛБАР (ФИКС ЗАДЕРЖКИ)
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
     8. ФУТЕР: КНОПКА «НАВЕРХ»
  ========================================================= */
  const toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }
});