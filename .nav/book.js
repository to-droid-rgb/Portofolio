import { inView } from 'framer-motion/dom';

// The Ulansa zine as a small book: tap a side, drag a page, or use the arrows.
// Drawn on a 2D canvas like the full flipbook, because CSS 3D pages failed in Safari there.
// "turned" is how many leaves lie on the left: 0 is the front cover, LEAVES the back cover.
const RATIO = 640 / 905;
const TOP = 0.055;  // room above and below for a page that rises while turning, part of its height
const BAR = 48;     // height of the control bar, px
const SPREADS = [
  'Front cover: the Ulansa building with its large arched window.',
  'Foreword, over photos of the building and the magazine wall.',
  'The bar and baristas, facing a portrait of a guest with a matcha.',
  'Community Integration: cycling, running and wellness groups.',
  'Social: work with local makers and other food businesses.',
  'The year in numbers, next to latte art. 86,437 cups of coffee.',
  'Thank you page with a collage of guests.',
  'Anniversary events: pop-up, run, cycling and bar takeover.',
  'Back cover: the Ulansa logo on red.',
];
const LEAVES = SPREADS.length - 1;
const PAGES = LEAVES * 2;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export function book() {
  document.querySelectorAll('[data-book]').forEach(setup);
}

function setup(box) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const bar = document.createElement('div');
  bar.className = 'book-bar';
  bar.innerHTML = `<span class="book-label"></span>
    <span><button type="button" aria-label="Previous pages">${icon('M15 5l-7 7 7 7')}</button><button type="button" aria-label="Next pages">${icon('M9 5l7 7-7 7')}</button></span>`;
  bar.append(box.querySelector('a'));
  canvas.setAttribute('role', 'img');
  box.querySelector('img').remove();
  box.append(canvas, bar);
  const label = bar.querySelector('.book-label');
  const [prev, next] = bar.querySelectorAll('button');

  let turned = 0;
  let w = 0, h = 0, dpr = 1;   // box size
  let W = 0, H = 0, cy = 0;    // page size and the book's vertical centre
  let shadow = null;
  let flip = null;             // the page in the air: { from, to, p }
  let frame = 0;
  let touched = false;         // once the visitor turns a page the book stops opening itself

  /* ---------- pages ---------- */
  const exists = n => n >= 1 && n <= PAGES;
  const pages = new Map();
  function page(n) {
    if (!pages.has(n)) {
      pages.set(n, null);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0);
        const g = n % 2 ? x.createLinearGradient(0, 0, c.width, 0) : x.createLinearGradient(c.width, 0, 0, 0);
        g.addColorStop(0, 'rgb(20 10 8 / .26)');
        g.addColorStop(0.04, 'rgb(20 10 8 / .07)');
        g.addColorStop(0.11, 'rgb(20 10 8 / 0)');
        x.fillStyle = g; // the fold
        x.fillRect(0, 0, c.width, c.height);
        pages.set(n, c);
        if (!flip) draw();
      };
      img.src = `${box.dataset.book}${String(n).padStart(2, '0')}.webp`;
    }
    return pages.get(n);
  }
  const preload = () => {
    for (let n = 2 * turned - 2; n <= 2 * turned + 3; n++) if (exists(n)) page(n);
  };

  /* ---------- drawing ---------- */
  const middle = t => (t === 0 ? -W / 2 : t === LEAVES ? W / 2 : 0); // a closed book sits in the centre
  function put(n, x, y, pw, ph) {
    const c = page(n);
    if (c) ctx.drawImage(c, x, y, pw, ph);
    else { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, pw, ph); }
  }
  function drop(x, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(shadow, x - 40, -H / 2 - 40);
    ctx.globalAlpha = 1;
  }
  function shade(to, alpha) {
    const g = ctx.createLinearGradient(0, 0, to * 0.85, 0);
    g.addColorStop(0, 'rgb(20 10 8 / .6)');
    g.addColorStop(1, 'rgb(20 10 8 / 0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(0, to), -H / 2, W, H);
    ctx.globalAlpha = 1;
  }
  // The turning leaf, bent and cut into thin upright strips from the fold to its edge.
  function leaf(f, lift, front, back, ox) {
    const A = page(front), B = page(back);
    const n = clamp(Math.round(W / 2), 60, 260), step = W / n, eye = W * 10;
    const start = (f * 180 - lift * 31) * Math.PI / 180, bend = lift * 62 * Math.PI / 180;
    const snap = v => (Math.round(v * dpr + ox) - ox) / dpr; // strips meet on whole pixels, so no seams
    let x = 0, depth = 0, x0 = snap(0), i0 = 0;
    for (let i = 0; i < n; i++) {
      const angle = start + bend * (i + 0.5) / n;
      x += Math.cos(angle) * step;
      depth += Math.sin(angle) * step;
      const k = eye / (eye - depth), x1 = snap(x * k), sh = H * k, sw = Math.abs(x1 - x0);
      if (sw * dpr < 0.5) continue;
      const facing = x1 > x0, c = facing ? A : B, left = Math.min(x0, x1), m = i + 1 - i0;
      if (c) {
        const u = c.width / n;
        ctx.drawImage(c, facing ? i0 * u : (n - 1 - i) * u, 0, u * m, c.height, left, -sh / 2, sw, sh);
      } else {
        ctx.fillStyle = '#fff';
        ctx.fillRect(left, -sh / 2, sw, sh);
      }
      const dark = Math.max(0, Math.sin(angle)) * (facing ? 0.42 : 0.26);
      if (dark > 0.004) { ctx.fillStyle = `rgb(20 10 8 / ${dark.toFixed(3)})`; ctx.fillRect(left, -sh / 2, sw, sh); }
      x0 = x1;
      i0 = i + 1;
    }
  }
  function draw() {
    if (!W) return;
    const { from, to, p } = flip ?? { from: turned, to: turned, p: 0 };
    const lo = Math.min(from, to), hi = Math.max(from, to);
    const f = to >= from ? p : 1 - p;           // 0: leaf on the right, 1: on the left
    const lift = flip ? Math.sin(f * Math.PI) : 0;
    const ox = Math.round(dpr * (w / 2 + middle(from) + (middle(to) - middle(from)) * p));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, ox, dpr * cy);
    ctx.imageSmoothingQuality = 'high';
    const L = 2 * lo, R = 2 * hi + 1;
    drop(-W, exists(L) ? 1 : flip ? clamp(f * 2 - 1, 0, 1) : 0);
    drop(0, exists(R) ? 1 : flip ? clamp(1 - f * 2, 0, 1) : 0);
    if (exists(L)) { put(L, -W, -H / 2, W, H); if (flip) shade(-W, lift * (0.4 + f * 0.6)); }
    if (exists(R)) { put(R, 0, -H / 2, W, H); if (flip) shade(W, lift * (1 - f * 0.6)); }
    if (flip) leaf(f, lift, 2 * lo + 1, 2 * hi, ox);
  }

  /* ---------- turning ---------- */
  function settle(t) {
    cancelAnimationFrame(frame);
    flip = null;
    turned = t;
    label.textContent = t === 0 ? 'Cover' : t === LEAVES ? 'Back cover' : `${2 * t}–${2 * t + 1} of ${PAGES}`;
    canvas.setAttribute('aria-label', `Ulansa anniversary zine. ${SPREADS[t]}`);
    prev.setAttribute('aria-disabled', t === 0);
    next.setAttribute('aria-disabled', t === LEAVES);
    draw();
    preload();
  }
  const land = () => { if (flip) settle(flip.back ? flip.from : flip.to); };
  function run(end, ms, dragged) {
    const from = flip.p, t0 = performance.now();
    flip.back = end === 0;
    const step = now => {
      const u = clamp((now - t0) / ms, 0, 1);
      const e = dragged ? 1 - (1 - u) ** 3 : u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
      flip.p = from + (end - from) * e;
      if (u < 1) { draw(); frame = requestAnimationFrame(step); } else land();
    };
    frame = requestAnimationFrame(step);
  }
  function turn(dir) {
    land();
    const to = turned + dir;
    if (to < 0 || to > LEAVES) return;
    if (still.matches) return settle(to);
    flip = { from: turned, to, p: 0 };
    run(1, 850);
  }
  const user = dir => {
    touched = true;
    label.setAttribute('aria-live', 'polite');
    turn(dir);
  };
  prev.onclick = () => user(-1);
  next.onclick = () => user(1);
  box.addEventListener('keydown', e => {
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (dir) { e.preventDefault(); user(dir); }
  });

  /* ---------- tap and drag ---------- */
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.button || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now(), dir: 0 };
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!drag.dir) {
      if (Math.hypot(dx, e.clientY - drag.y) < 7) return;
      touched = true;
      drag.dir = dx < 0 ? 1 : -1;
      land();
      const to = turned + drag.dir;
      if (to >= 0 && to <= LEAVES && !still.matches) flip = drag.flip = { from: turned, to, p: 0 };
    }
    if (drag.flip && drag.flip === flip) {
      flip.p = clamp(-dx * drag.dir / (W * 1.7), 0, 1);
      draw();
    }
  });
  const release = e => {
    if (drag?.id !== e.pointerId) return;
    const d = drag, up = e.type === 'pointerup';
    drag = null;
    if (d.flip) {
      if (d.flip !== flip) return;
      const speed = -(e.clientX - d.x) * d.dir / Math.max(1, performance.now() - d.time);
      const done = up && (flip.p > 0.3 || speed > 0.45);
      run(done ? 1 : 0, 180 + 420 * (done ? 1 - flip.p : flip.p), true);
    } else if (up) {
      if (d.dir) { if (still.matches) user(d.dir); return; }
      const right = e.clientX - canvas.getBoundingClientRect().left > w / 2;
      land();
      user(turned === 0 ? 1 : turned === LEAVES ? -1 : right ? 1 : -1);
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  /* ---------- size ---------- */
  new ResizeObserver(() => {
    if (box.clientWidth === w && box.clientHeight === h) return;
    w = box.clientWidth;
    h = box.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const room = h - BAR;
    W = Math.floor(Math.min((w - 32) / 2, room / (1 + 2 * TOP) * RATIO));
    H = Math.round(W / RATIO);
    cy = Math.round(room / 2) + 4;
    shadow = document.createElement('canvas');
    shadow.width = W + 80;
    shadow.height = H + 80;
    const x = shadow.getContext('2d');
    x.shadowColor = 'rgb(0 0 0 / .5)';
    x.shadowBlur = 20;
    x.shadowOffsetY = 6;
    x.fillRect(40, 40, W, H);
    x.globalCompositeOperation = 'destination-out';
    x.shadowColor = 'transparent';
    x.fillRect(41, 41, W - 2, H - 2);
    land();
    draw();
  }).observe(box);

  // Pages load when the book comes near, and it opens itself once to show that it can.
  inView(box, () => { settle(turned); }, { margin: '600px 0px' });
  const seen = inView(box, () => {
    seen();
    if (!still.matches) setTimeout(() => { if (!touched && turned === 0 && !flip) turn(1); }, 900);
  }, { amount: 0.8 });
}
