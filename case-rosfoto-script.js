/* =========================================================
   КЕЙС РОСФОТО — ИНТЕРАКТИВ
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pingResize = () => window.dispatchEvent(new Event('resize'));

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
     1. КУРСОР — pointermove (не подавляется при drag ползунка)
     ========================================================= */
  const cursor = $('#cursor');
  if (cursor) {
    let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
    let cursorX = mouseX, cursorY = mouseY;

    const trackPointer = (e) => { mouseX = e.clientX; mouseY = e.clientY; };
    document.addEventListener('pointermove', trackPointer, { passive: true });
    document.addEventListener('pointerdown', trackPointer, { passive: true });

    (function renderCursor() {
      cursorX += (mouseX - cursorX) * 0.2;
      cursorY += (mouseY - cursorY) * 0.2;
      cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(renderCursor);
    })();

    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      const hot = t && t.closest && t.closest(
        'a, button, .zoom, .color-chip, .shot, .lb-slot, .lb-thumb, #customScrollbar'
      );
      cursor.classList.toggle('hovering', !!hot);
    }, { passive: true });
  }

  /* =========================================================
     2. МЕНЮ КЕЙСА: БУРГЕР + ПОДСВЕТКА РАЗДЕЛОВ
     ========================================================= */
  const burger    = $('#case-burger');
  const caseNav   = $('#case-nav');
  const caseLinks = $$('.case-nav a');
  const spySections = ['about', 'process', 'ui', 'solution', 'redesign']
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
        burger.setAttribute('aria-label', 'Открыть меню');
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
    let current = atBottom ? 'redesign' : '';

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
     3. АККОРДЕОН АУДИТА (три группы проблем)
     Без JS содержимое раскрыто — деградация безопасная.
     ========================================================= */
  (function initAuditAccordion() {
    const root = $('#audit-accordion');
    if (!root) return;

    const items = $$('.acc-item', root).map(el => ({
      el,
      trigger: $('.acc-trigger', el),
      panel: $('.acc-panel', el),
      open: false,
      timer: null
    })).filter(it => it.trigger && it.panel);

    if (!items.length) return;

    const DUR = 460;
    const toggleAllBtn = $('#acc-toggle-all');

    function syncAllButton() {
      if (!toggleAllBtn) return;
      const allOpen = items.every(i => i.open);
      toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
      toggleAllBtn.textContent = allOpen ? 'Свернуть всё' : 'Развернуть всё';
    }

    function apply(it, open, animate) {
      clearTimeout(it.timer);
      it.open = open;
      it.el.classList.toggle('open', open);
      it.trigger.setAttribute('aria-expanded', String(open));

      const p = it.panel;

      if (!animate || reduceMotion) {
        p.hidden = !open;
        p.style.height = open ? 'auto' : '0px';
        syncAllButton();
        pingResize();
        return;
      }

      if (open) {
        p.hidden = false;
        p.style.height = '0px';
        void p.offsetHeight;
        p.style.height = p.scrollHeight + 'px';
        it.timer = setTimeout(() => {
          if (it.open) { p.style.height = 'auto'; pingResize(); }
        }, DUR);
      } else {
        p.style.height = p.scrollHeight + 'px';
        void p.offsetHeight;
        p.style.height = '0px';
        it.timer = setTimeout(() => {
          if (!it.open) { p.hidden = true; pingResize(); }
        }, DUR);
      }
      syncAllButton();
    }

    function keepInView(it) {
      const headerH = caseHeader ? caseHeader.offsetHeight : 66;
      const top = it.el.getBoundingClientRect().top + window.scrollY - (headerH + 24);
      if (window.scrollY > top + 4) {
        window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }

    items.forEach(it => {
      apply(it, false, false);
      it.trigger.addEventListener('click', () => {
        const next = !it.open;
        apply(it, next, true);
        if (next) keepInView(it);
      });
    });

    root.addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const idx = items.findIndex(it => it.trigger === document.activeElement);
      if (idx === -1) return;
      e.preventDefault();
      let next = idx;
      if (e.key === 'ArrowDown') next = (idx + 1) % items.length;
      if (e.key === 'ArrowUp')   next = (idx - 1 + items.length) % items.length;
      if (e.key === 'Home')      next = 0;
      if (e.key === 'End')       next = items.length - 1;
      items[next].trigger.focus();
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', () => {
        const target = !items.every(i => i.open);
        items.forEach((it, i) => {
          setTimeout(() => apply(it, target, true), reduceMotion ? 0 : i * 70);
        });
      });
    }

    window.addEventListener('load', () => {
      items.forEach(it => { if (it.open) it.panel.style.height = 'auto'; });
    });
  })();

  /* =========================================================
     4. РЕДИЗАЙН: ПЕРЕКЛЮЧЕНИЕ «ДО / ПОСЛЕ» И «ДЕСКТОП / МОБИЛЬНАЯ»
     Экраны НЕ открывают галерею — только просмотр.
     ========================================================= */
  const redesignSection = document.getElementById('redesign');
  const versionTabs = $$('.version-btn');
  const sitePanels = { compare: $('#panel-compare'), devices: $('#panel-devices') };
  let currentVersion = 'compare';

  function setVersion(v, { focusTab = false, fromUser = false } = {}) {
    if (!sitePanels[v]) return;
    currentVersion = v;

    versionTabs.forEach(t => {
      const on = t.dataset.version === v;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });

    Object.keys(sitePanels).forEach(k => {
      const p = sitePanels[k];
      if (!p) return;
      const on = k === v;
      p.hidden = !on;
      p.classList.toggle('active', on);
    });

    if (fromUser && redesignSection) {
      const headerH = caseHeader ? caseHeader.offsetHeight : 66;
      const top = redesignSection.getBoundingClientRect().top + window.scrollY - (headerH + 70);
      if (window.scrollY > top + 4) {
        window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
    pingResize();
  }

  versionTabs.forEach(t => {
    t.addEventListener('click', () => setVersion(t.dataset.version, { fromUser: true }));
  });

  const tablist = $('.version-switch');
  if (tablist) {
    tablist.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const order = ['compare', 'devices'];
      let i = order.indexOf(currentVersion);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') i = (i + 1) % order.length;
      else i = e.key === 'Home' ? 0 : order.length - 1;
      setVersion(order[i], { focusTab: true, fromUser: true });
    });
  }

  const siteControls = $('.site-controls');
  if (redesignSection && siteControls) {
    if ('IntersectionObserver' in window) {
      const readyIO = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            redesignSection.classList.add('shots-ready');
            readyIO.disconnect();
          }
        });
      }, { threshold: 0.25 });
      readyIO.observe(siteControls);
    } else {
      redesignSection.classList.add('shots-ready');
    }
  }

  /* =========================================================
     5. ЛАЙТБОКС: СКРИНШОТЫ АУДИТА
     ========================================================= */
  (function initAuditGallery() {
    const figures = $$('#audit-accordion .zoom');
    if (!figures.length) return;

    const items = figures.map((fig, i) => {
      const img = fig.querySelector('img');
      const cap = fig.querySelector('figcaption');
      const label = cap && cap.textContent.trim() ? cap.textContent.trim() : `Материал ${i + 1}`;
      return {
        src: img ? (img.currentSrc || img.src) : '',
        alt: img && img.alt ? img.alt : `${label} — материалы аудита РОСФОТО`,
        label
      };
    });

    if (!items.some(it => it.src)) return;

    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.id = 'lightbox';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-labelledby', 'lb-title');
    lb.innerHTML =
      '<div class="lb-backdrop" data-lb-close></div>' +
      '<div class="lb-shell">' +
        '<div class="lb-head">' +
          '<div class="lb-head-text">' +
            '<span class="lb-kicker">РОСФОТО · Аудит</span>' +
            '<h2 class="lb-title" id="lb-title">Материалы аудита</h2>' +
          '</div>' +
          '<span class="lb-counter" id="lb-counter" aria-live="polite">1 / ' + items.length + '</span>' +
          '<button class="lb-close" id="lb-close" type="button" aria-label="Закрыть просмотр">×</button>' +
        '</div>' +
        '<div class="lb-main">' +
          '<button class="lb-arrow" id="lb-prev" type="button" aria-label="Предыдущее фото">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' +
          '</button>' +
          '<div class="lb-stage" id="lb-stage"></div>' +
          '<button class="lb-arrow" id="lb-next" type="button" aria-label="Следующее фото">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="lb-thumbs" id="lb-thumbs"></div>' +
        '<p class="lb-swipe-hint">Свайп по фото или стрелки — листать</p>' +
      '</div>';
    document.body.appendChild(lb);

    const stage    = $('#lb-stage', lb);
    const thumbs   = $('#lb-thumbs', lb);
    const counter  = $('#lb-counter', lb);
    const closeBtn = $('#lb-close', lb);
    const prevBtn  = $('#lb-prev', lb);
    const nextBtn  = $('#lb-next', lb);

    let index = 0;
    let isOpen = false;
    let lastFocus = null;
    let closeTimer = null;

    function render(dir) {
      const it = items[index];
      if (!it) return;

      stage.innerHTML = '';
      const slot = document.createElement('figure');
      slot.className = 'lb-slot is-active';

      const cap = document.createElement('figcaption');
      cap.className = 'lb-slot-num';
      cap.textContent = `${String(index + 1).padStart(2, '0')} · ${it.label}`;

      const img = document.createElement('img');
      img.src = it.src;
      img.alt = it.alt;
      img.decoding = 'async';
      img.draggable = false;

      slot.append(cap, img);
      stage.appendChild(slot);

      counter.textContent = `${index + 1} / ${items.length}`;

      $$('.lb-thumb', thumbs).forEach((t, i) => {
        const on = i === index;
        t.classList.toggle('active', on);
        if (on) {
          t.setAttribute('aria-current', 'true');
          thumbs.scrollTo({
            left: t.offsetLeft - (thumbs.clientWidth - t.offsetWidth) / 2,
            behavior: reduceMotion ? 'auto' : 'smooth'
          });
        } else {
          t.removeAttribute('aria-current');
        }
      });

      if (dir && !reduceMotion) {
        stage.classList.remove('swap-next', 'swap-prev');
        void stage.offsetWidth;
        stage.classList.add(dir > 0 ? 'swap-next' : 'swap-prev');
      }

      [index + 1, index - 1].forEach(i => {
        const n = (i + items.length) % items.length;
        if (!items[n] || !items[n].src) return;
        const p = new Image();
        p.src = items[n].src;
      });
    }

    function goTo(i, dir) {
      const next = (i + items.length) % items.length;
      if (next === index) { render(0); return; }
      index = next;
      render(dir);
    }
    function go(dir) { goTo(index + dir, dir); }

    function open(i) {
      clearTimeout(closeTimer);
      index = Math.max(0, Math.min(i, items.length - 1));
      isOpen = true;
      lastFocus = document.activeElement;

      thumbs.innerHTML = '';
      items.forEach((it, k) => {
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
        b.addEventListener('click', () => goTo(k, k > index ? 1 : -1));
        thumbs.appendChild(b);
      });

      lb.hidden = false;
      void lb.offsetWidth;
      lb.classList.add('open');
      document.documentElement.classList.add('lb-open');
      render(0);
      closeBtn.focus();
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      lb.classList.remove('open');
      document.documentElement.classList.remove('lb-open');

      const done = () => {
        lb.hidden = true;
        stage.innerHTML = '';
        thumbs.innerHTML = '';
      };
      if (reduceMotion) done();
      else closeTimer = setTimeout(done, 260);

      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    }

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => go(-1));
    nextBtn.addEventListener('click', () => go(1));
    lb.addEventListener('click', (e) => {
      if (e.target.closest('[data-lb-close]')) close();
    });

    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowRight') { go(1); return; }
      if (e.key === 'ArrowLeft')  { go(-1); return; }
      if (e.key === 'Tab') {
        const focusables = $$('button, [tabindex="0"]', lb)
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

    let swipeId = null, swipeX = 0, swipeY = 0;
    stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      swipeId = e.pointerId; swipeX = e.clientX; swipeY = e.clientY;
    });
    stage.addEventListener('pointerup', (e) => {
      if (swipeId !== e.pointerId) return;
      swipeId = null;
      const dx = e.clientX - swipeX;
      const dy = e.clientY - swipeY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        go(dx < 0 ? 1 : -1);
      }
    });
    stage.addEventListener('pointercancel', () => { swipeId = null; });

    figures.forEach((fig, i) => {
      if (!items[i].src) return;
      fig.tabIndex = 0;
      fig.setAttribute('role', 'button');
      fig.setAttribute('aria-label', `${items[i].label} — увеличить`);
      const openThis = () => {
        if (typeof fig.focus === 'function') fig.focus({ preventScroll: true });
        open(i);
      };
      fig.addEventListener('click', openThis);
      fig.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openThis(); }
      });
    });
  })();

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
    const hint = chip.querySelector('.chip-hint');
    chip.addEventListener('click', async () => {
      const ok = await copyText(hex);
      if (!ok) { showToast('Не удалось скопировать'); return; }
      chip.classList.add('copied');
      if (hint) hint.textContent = 'Скопировано ✓';
      showToast(`HEX ${hex} скопирован!`);
      setTimeout(() => {
        chip.classList.remove('copied');
        if (hint) hint.textContent = 'Клик — копировать';
      }, 1600);
    });
  });

  /* =========================================================
     7. ПОЯВЛЕНИЕ БЛОКОВ ПРИ СКРОЛЛЕ
     ========================================================= */
  const revealEls = $$('[data-reveal]');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in-view'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  /* =========================================================
     8. КАСТОМНЫЙ СКРОЛЛБАР — ТОЧЬ-В-ТОЧЬ ИЗ script.js ГЛАВНОЙ
     ========================================================= */
  const scroller = document.getElementById('customScrollbar');
  if (scroller) {
    let beads = [];
    let beadState = [];
    const MAX_TRAIL = 44;
    const TRAIL_FULL_SPEED = 20;
    const TRAIL_SMOOTH = 0.18;
    const FOLLOW = 0.32;
    let prevScroll = window.scrollY;
    let velocitySmooth = 0;

    function buildBeads() {
      scroller.innerHTML = '';
      beads = [];
      beadState = [];

      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const maxScroll = docHeight - winHeight;

      if (maxScroll <= 0) {
        scroller.classList.remove('visible');
        return;
      }

      const thumbHeight = Math.max(120, (winHeight / docHeight) * winHeight);
      const BEAD_SIZE = 12;
      const MIN_SPACING = BEAD_SIZE + 6;
      const count = Math.min(30, Math.max(4, Math.floor(thumbHeight / MIN_SPACING)));
      const spacing = thumbHeight / count;

      for (let i = 0; i < count; i++) {
        const bead = document.createElement('div');
        bead.className = 'custom-scrollbar-bead';
        scroller.appendChild(bead);
        beads.push(bead);
        beadState.push({ y: 0, trail: 0 });
      }

      const progress = window.scrollY / maxScroll;
      const thumbTop = progress * (winHeight - thumbHeight);

      for (let i = 0; i < count; i++) {
        const y = thumbTop + i * spacing + spacing / 2;
        beadState[i].y = y;
        beadState[i].trail = 0;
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

        const docHeight = document.documentElement.scrollHeight;
        const winHeight = window.innerHeight;
        const maxScroll = docHeight - winHeight;

        if (maxScroll > 0) {
          const progress = currentScroll / maxScroll;
          const thumbHeight = Math.max(120, (winHeight / docHeight) * winHeight);
          const thumbTop = progress * (winHeight - thumbHeight);
          const count = beadState.length;
          const spacing = thumbHeight / count;
          const speedFactor = Math.min(1, Math.abs(velocitySmooth) / TRAIL_FULL_SPEED);

          for (let i = 0; i < count; i++) {
            const s = beadState[i];
            const baseY = thumbTop + i * spacing + spacing / 2;
            const t = count > 1 ? i / (count - 1) : 0;
            let targetTrail = 0;

            if (!reduceMotion) {
              if (velocitySmooth > 0.5) {
                targetTrail = -Math.pow(1 - t, 2) * speedFactor * MAX_TRAIL;
              } else if (velocitySmooth < -0.5) {
                targetTrail = Math.pow(t, 2) * speedFactor * MAX_TRAIL;
              }
            }

            s.trail += (targetTrail - s.trail) * TRAIL_SMOOTH;
            const target = baseY + s.trail;
            s.y += (target - s.y) * FOLLOW;

            const renderY = Math.max(6, Math.min(winHeight - 6, s.y));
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

    scroller.addEventListener('mouseenter', () => scroller.classList.add('hovering'));
    scroller.addEventListener('mouseleave', () => {
      if (!scroller.classList.contains('dragging')) scroller.classList.remove('hovering');
    });

    scroller.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      scroller.classList.add('dragging');

      const savedBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';

      const rect = scroller.getBoundingClientRect();
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const maxScroll = docHeight - winHeight;
      const thumbHeight = Math.max(120, (winHeight / docHeight) * winHeight);
      const maxThumbTop = winHeight - thumbHeight;

      const setScroll = (clientY) => {
        const y = clientY - rect.top;
        const p = Math.max(0, Math.min(1, (y - thumbHeight / 2) / maxThumbTop));
        window.scrollTo(0, p * maxScroll);
      };

      setScroll(e.clientY);

      const onMove = (ev) => setScroll(ev.clientY);
      const onUp = () => {
        scroller.classList.remove('dragging');
        document.documentElement.style.scrollBehavior = savedBehavior;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
  }

  /* =========================================================
     9. ФУТЕР: КНОПКА «НАВЕРХ»
     ========================================================= */
  const toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* =========================================================
     10. ТИПОГРАФИКА: ПРЕДЛОГИ И ВИСЯЧИЕ СЛОВА
     ========================================================= */
  function fixPrepositions() {
    const prepositions = ['в','на','с','со','к','по','из','от','до','у','о','об','за','для','при','про','без','через','и','а','но','или','да','ни','не'];
    const regex = new RegExp(`(^|\\s)(${prepositions.join('|')})\\s`, 'gi');
    const SKIP = 'script, style, noscript, textarea, .alpha-track, #customScrollbar, .custom-scrollbar-bead, .about-logo, .footer-copy, #lightbox, #toast';

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || parent.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(node => {
      node.nodeValue = node.nodeValue.replace(regex, (m, space, prep) => `${space}${prep}\u00A0`);
    });
  }

  function preventWidows() {
    document.querySelectorAll('p').forEach(el => {
      if (el.closest('#lightbox')) return;

      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
      const nodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue.trim().length > 0) nodes.push(node);
      }
      if (nodes.length === 0) return;

      let fullText = '';
      const map = [];
      for (const n of nodes) {
        const start = fullText.length;
        fullText += n.nodeValue;
        map.push({ node: n, start, end: fullText.length });
      }

      let endIdx = fullText.length - 1;
      while (endIdx >= 0 && /\s/.test(fullText[endIdx])) endIdx--;
      if (endIdx <= 0) return;

      const lastSpace = fullText.lastIndexOf(' ', endIdx);
      if (lastSpace <= 0) return;
      if (fullText.slice(0, lastSpace).trim().length === 0) return;
      if (fullText.slice(lastSpace + 1, endIdx + 1).trim().length === 0) return;

      for (const m of map) {
        if (lastSpace >= m.start && lastSpace < m.end) {
          const localIdx = lastSpace - m.start;
          const val = m.node.nodeValue;
          if (val[localIdx] === ' ') {
            m.node.nodeValue = val.slice(0, localIdx) + '\u00A0' + val.slice(localIdx + 1);
          }
          break;
        }
      }
    });
  }

  fixPrepositions();
  preventWidows();
});