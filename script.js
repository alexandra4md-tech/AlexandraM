// 1. КУРСОР
const cursor = document.getElementById('cursor');
let mouseX = 0, mouseY = 0;
let cursorX = 0, cursorY = 0;

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

function renderCursor() {
    cursorX += (mouseX - cursorX) * 0.2;
    cursorY += (mouseY - cursorY) * 0.2;
    cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
    requestAnimationFrame(renderCursor);
}
renderCursor();

const hoverElements = document.querySelectorAll('a, button, .project-card, .gallery-box, .filter-btn');
hoverElements.forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hovering'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hovering'));
});

// 2. ПАРАЛЛАКС
const cards = document.querySelectorAll('.floating-card');
if (cards.length > 0) {
    document.addEventListener('mousemove', (e) => {
        const x = (window.innerWidth / 2 - e.pageX) / 50;
        const y = (window.innerHeight / 2 - e.pageY) / 50;
        cards.forEach(card => {
            const speed = parseFloat(card.getAttribute('data-speed'));
            card.style.setProperty('--tx', `${x * speed * 20}px`);
            card.style.setProperty('--ty', `${y * speed * 20}px`);
        });
    });
}

// 3. ФИЛЬТРАЦИЯ КЕЙСОВ
const filterBtns = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filterValue = btn.getAttribute('data-filter');

        projectCards.forEach(card => {
            if (filterValue === 'all' || card.getAttribute('data-category').includes(filterValue)) {
                card.style.display = 'flex';
                card.style.opacity = '0';
                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transition = 'opacity 0.4s ease';
                }, 50);
            } else {
                card.style.display = 'none';
            }
        });
    });
});

// 4. ПОДСВЕТКА МЕНЮ
const sections = document.querySelectorAll('section, footer');
const navLinks = document.querySelectorAll('nav a');

window.addEventListener('scroll', () => {
    let current = '';
    const isAtBottom = Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 50;
    if (isAtBottom) {
        current = 'contacts';
    } else {
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            if (scrollY >= (sectionTop - 150)) {
                current = section.getAttribute('id');
            }
        });
    }
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) link.classList.add('active');
    });
});

// 5. ГАЛЕРЕЯ (бесшовный цикл)
const track1 = document.getElementById('track1');
const track2 = document.getElementById('track2');

function cloneTrackContent(track) {
    const children = Array.from(track.children);
    children.forEach(child => {
        track.appendChild(child.cloneNode(true));
    });
}
cloneTrackContent(track1);
cloneTrackContent(track2);

let offset1 = 0, offset2 = 0;
let speed1 = 1, speed2 = 1;
let targetSpeed1 = 1, targetSpeed2 = 1;
let halfWidth1 = 0, halfWidth2 = 0;
let isInitialized = false;

function calculateWidths() {
    const children1 = track1.children;
    if (children1.length > 1) {
        const firstRect = children1[0].getBoundingClientRect();
        const midRect = children1[Math.floor(children1.length / 2)].getBoundingClientRect();
        halfWidth1 = midRect.left - firstRect.left;
    }
    const children2 = track2.children;
    if (children2.length > 1) {
        const firstRect = children2[0].getBoundingClientRect();
        const midRect = children2[Math.floor(children2.length / 2)].getBoundingClientRect();
        halfWidth2 = midRect.left - firstRect.left;
    }
    if (!isInitialized && halfWidth1 > 0 && halfWidth2 > 0) {
        offset1 = 0;
        offset2 = -halfWidth2;
        isInitialized = true;
    }
}

const galleryImages = document.querySelectorAll('.gallery-box img');
let loadedImagesCount = 0;
galleryImages.forEach(img => {
    if (img.complete) {
        loadedImagesCount++;
    } else {
        img.addEventListener('load', () => {
            loadedImagesCount++;
            if (loadedImagesCount >= galleryImages.length) calculateWidths();
        });
        img.addEventListener('error', () => {
            loadedImagesCount++;
            if (loadedImagesCount >= galleryImages.length) calculateWidths();
        });
    }
});

window.addEventListener('load', calculateWidths);
window.addEventListener('resize', calculateWidths);
if (loadedImagesCount >= galleryImages.length) calculateWidths();

function animateMarquee() {
    if (!isInitialized) {
        requestAnimationFrame(animateMarquee);
        return;
    }
    offset1 -= speed1;
    if (offset1 <= -halfWidth1) offset1 += halfWidth1;
    track1.style.transform = `translate3d(${offset1}px, 0, 0)`;

    offset2 += speed2;
    if (offset2 >= 0) offset2 -= halfWidth2;
    track2.style.transform = `translate3d(${offset2}px, 0, 0)`;

    speed1 += (targetSpeed1 - speed1) * 0.05;
    speed2 += (targetSpeed2 - speed2) * 0.05;

    requestAnimationFrame(animateMarquee);
}
animateMarquee();

document.querySelectorAll('.gallery-box').forEach(box => {
    box.addEventListener('mouseenter', () => { targetSpeed1 = 0.1; targetSpeed2 = 0.1; });
    box.addEventListener('mouseleave', () => { targetSpeed1 = 1; targetSpeed2 = 1; });
});

// 6. КАСТОМНЫЙ СКРОЛЛБАР
const scroller = document.getElementById('customScrollbar');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

    const rect = scroller.getBoundingClientRect();
    const docHeight = document.documentElement.scrollHeight;
    const winHeight = window.innerHeight;
    const maxScroll = docHeight - winHeight;
    const thumbHeight = Math.max(120, (winHeight / docHeight) * winHeight);
    const maxThumbTop = winHeight - thumbHeight;

    const setScroll = (clientY) => {
        const y = clientY - rect.top;
        const p = Math.max(0, Math.min(1, (y - thumbHeight / 2) / maxThumbTop));
        window.scrollTo({ top: p * maxScroll, behavior: 'instant' });
    };

    setScroll(e.clientY);

    const onMove = (ev) => setScroll(ev.clientY);
    const onUp = () => {
        scroller.classList.remove('dragging');
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
});

// 7. ТИПОГРАФИКА (неразрывные пробелы + защита от висячих предлогов)
function fixPrepositions() {
    const textElements = document.querySelectorAll('p, h1, h2, h3, h4, span, div:not(.ribbon-content):not(.custom-scrollbar):not(.custom-scrollbar-bead):not(.about-photo):not(.about-photo-wrap):not(.footer-links)');
    const prepositions = ['в', 'на', 'с', 'со', 'к', 'по', 'из', 'от', 'до', 'у', 'о', 'об', 'за', 'для', 'при', 'про', 'без', 'через', 'и', 'а', 'но', 'или', 'да', 'ни', 'не'];
    const regex = new RegExp(`(^|\\s)(${prepositions.join('|')})\\s`, 'gi');

    textElements.forEach(el => {
        el.childNodes.forEach(node => {
            if (node.nodeType === 3) {
                let text = node.nodeValue;
                text = text.replace(regex, (match, space, prep) => `${space}${prep}\u00A0`);
                node.nodeValue = text;
            }
        });
    });
}

function preventWidows() {
    document.querySelectorAll('p').forEach(el => {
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

window.addEventListener('load', () => {
    fixPrepositions();
    preventWidows();
});

// 8. БУРГЕР-МЕНЮ
const burger = document.querySelector('.burger-menu');
const navMenu = document.querySelector('nav');

burger.addEventListener('click', () => {
    const isOpen = burger.classList.toggle('active');
    navMenu.classList.toggle('active');
    burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
});

document.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', () => {
        burger.classList.remove('active');
        navMenu.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', 'Открыть меню');
    });
});

// 9. КОПИРОВАНИЕ И TOAST
const toastEl = document.getElementById('toast');
const toastMsg = document.getElementById('toast-msg');
let toastTimer;

function showToast(message) {
    toastMsg.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 3000);
}

function hideToast() {
    toastEl.classList.remove('show');
}

async function copyToClipboard(text, label) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            // fallback для старых браузеров / http
            const tmp = document.createElement('textarea');
            tmp.value = text;
            tmp.style.position = 'fixed';
            tmp.style.opacity = '0';
            document.body.appendChild(tmp);
            tmp.select();
            document.execCommand('copy');
            document.body.removeChild(tmp);
        }
        showToast(`${label} скопирован!`);
    } catch (err) {
        console.error('Не удалось скопировать:', err);
        showToast('Ошибка копирования');
    }
}
