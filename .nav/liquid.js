// Liquid button, ported from the React LiquidButton component with the same physics.
// It decorates an existing <a data-liquid>, so the link still works without this script.
// Hover fills the button from the cursor with a wobbling blob, a press adds a ring.
const NOISE = [0.035, 0.08];
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const still = matchMedia('(prefers-reduced-motion: reduce)');

export function liquid() {
  document.querySelectorAll('[data-liquid]').forEach(enhance);
}

function enhance(btn, n) {
  const label = document.createElement('span');
  label.className = 'liquid-label';
  label.append(...btn.childNodes);

  // The text drawn over the blob comes from CSS, so the label is in the page only once.
  const inverted = document.createElement('span');
  inverted.className = 'liquid-inverted';
  inverted.setAttribute('aria-hidden', 'true');
  inverted.dataset.text = label.textContent.trim();
  inverted.style.clipPath = `url(#liquid-${n}-clip)`;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs>
      <filter id="liquid-${n}" x="-35%" y="-45%" width="170%" height="190%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="${NOISE.join(' ')}" numOctaves="2" seed="8" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <clipPath id="liquid-${n}-clip" clipPathUnits="userSpaceOnUse"><ellipse rx="0" ry="0"/></clipPath>
    </defs>
    <ellipse class="liquid-blob" filter="url(#liquid-${n})" rx="0" ry="0"/>
    <circle class="liquid-ring" filter="url(#liquid-${n})" r="0" style="display:none"/>`.replace(/\s*\n\s*/g, '');
  btn.append(svg, label, inverted);

  const noise = svg.querySelector('feTurbulence');
  const displace = svg.querySelector('feDisplacementMap');
  const ring = svg.querySelector('.liquid-ring');
  const shapes = [svg.querySelector('.liquid-blob'), svg.querySelector('clipPath ellipse')];

  const s = {
    x: 0, y: 0, radius: 0, velocity: 0, stretch: 1, angle: 0, targetAngle: 0, speed: 0, targetSpeed: 0,
    hover: false, focus: false, time: 0, frame: 0, last: 0, jx: 0, jy: 0,
    pointer: null, // last pointer position and time, to get its speed
    ring: { phase: 0, p: 0, x: 0, y: 0, angle: 0, peak: 0.58, dip: 0.86, speed: 1 },
  };

  // Everything is in the button's own CSS pixels, before the press scale.
  const local = e => {
    const r = svg.getBoundingClientRect();
    const w = btn.clientWidth, h = btn.clientHeight;
    return {
      x: clamp((e.clientX - r.left) * w / r.width, 0, w),
      y: clamp((e.clientY - r.top) * h / r.height, 0, h),
    };
  };

  function render() {
    const w = btn.clientWidth, h = btn.clientHeight;
    const axis = Math.sqrt(s.stretch);
    const cx = s.x + s.jx, cy = s.y + s.jy;
    for (const el of shapes) {
      el.setAttribute('cx', cx);
      el.setAttribute('cy', cy);
      el.setAttribute('rx', s.radius * axis);
      el.setAttribute('ry', s.radius / axis);
      el.setAttribute('transform', `rotate(${s.angle} ${cx} ${cy})`);
    }

    const { phase, p, peak, dip } = s.ring;
    if (still.matches) {
      displace.setAttribute('scale', 0);
    } else {
      const breath = 1 + Math.sin(s.time * 2.5) * 0.12;
      noise.setAttribute('baseFrequency', `${(NOISE[0] * breath).toFixed(4)} ${(NOISE[1] * (2 - breath)).toFixed(4)}`);
      displace.setAttribute('scale', (4.5 + s.speed * 18 + Math.sin(s.time * 4) * 1.5 + (phase ? (1 - p) * 18 : 0)).toFixed(2));
    }

    ring.style.display = phase ? 'block' : 'none';
    if (!phase) return;
    const top = Math.min(w, h) * peak, low = top * dip;
    const [r, opacity, stroke] = {
      1: [(1 - (1 - p) ** 3) * top, 0.95 - p * 0.12, 2.6 - p * 0.3],            // grows
      2: [top - Math.sin(p * Math.PI) * (top - low), 0.88, 2.3],                 // recoils
      3: [low + p * Math.max(w, h) * 0.85, 0.88 * (1 - p), Math.max(1, 2.3 * (1 - p * 0.6))], // escapes
    }[phase];
    ring.setAttribute('cx', s.ring.x + s.jx * 0.5);
    ring.setAttribute('cy', s.ring.y + s.jy * 0.5);
    ring.setAttribute('r', Math.max(0, r));
    ring.setAttribute('opacity', Math.max(0, opacity));
    ring.style.strokeWidth = `${stroke}px`;
  }

  function tick(now) {
    s.frame = 0;
    const w = btn.clientWidth, h = btn.clientHeight;
    if (!w || !h) return;
    const dt = s.last ? clamp((now - s.last) / 1000, 1 / 240, 1 / 30) : 1 / 60;
    const t = s.time += dt;
    s.last = now;

    if (still.matches) {
      s.jx = s.jy = s.ring.phase = 0;
    } else {
      s.jx = Math.sin(t * 3.7) * 2.2 + Math.sin(t * 7.1 + 1.2) * 1.4 + Math.cos(t * 11.3) * 0.8;
      s.jy = Math.cos(t * 3.1) * 1.8 + Math.sin(t * 6.3 + 2.4) * 1.2 + Math.sin(t * 13.1) * 0.6;
    }

    s.speed += (s.targetSpeed - s.speed) * (1 - Math.exp(-dt / 0.105));
    s.targetSpeed = 0;
    const breath = s.hover && !still.matches ? Math.sin(t * 2.8) * 0.04 : 0;
    s.stretch += (1 + s.speed * 0.55 + breath - s.stretch) * (1 - Math.exp(-dt / 0.08));
    s.angle += (((s.targetAngle - s.angle + 540) % 360) - 180) * (1 - Math.exp(-dt / 0.075));

    const g = s.ring;
    if (g.phase) {
      g.p += dt * [0, 3.8, 7.8, 3.5][g.phase] * g.speed;
      if (g.phase === 3) {
        const step = Math.max(w, h) * 1.55 * dt * g.speed;
        g.x += Math.cos(g.angle) * step;
        g.y += Math.sin(g.angle) * step;
      }
      if (g.p >= 1) { g.phase = (g.phase + 1) % 4; g.p = 0; }
    }

    const active = s.hover || s.focus;
    const corner = Math.hypot(Math.max(s.x, w - s.x), Math.max(s.y, h - s.y));
    const target = active ? corner * Math.sqrt(s.stretch) * 1.14 : 0;
    if (still.matches) {
      s.radius = target;
      s.velocity = 0;
    } else {
      s.velocity += ((target - s.radius) * 150 - s.velocity * 24) * dt;
      s.radius += s.velocity * dt;
    }
    if (s.radius < 0) s.radius = s.velocity = 0;

    if (active || g.phase || s.radius > 0.1) {
      s.frame = requestAnimationFrame(tick);
    } else {
      s.last = s.radius = s.velocity = s.speed = 0;
      s.stretch = 1;
    }
    render();
  }
  const run = () => { s.frame ||= requestAnimationFrame(tick); };

  function follow(e) {
    Object.assign(s, local(e));
    const now = performance.now();
    if (s.pointer) {
      const dx = e.clientX - s.pointer.x, dy = e.clientY - s.pointer.y;
      const far = Math.hypot(dx, dy);
      s.targetSpeed = clamp(far / Math.max(8, now - s.pointer.time) / 1.65, 0, 1);
      if (far > 0.5) s.targetAngle = Math.atan2(dy, dx) * 180 / Math.PI;
    }
    s.pointer = { x: e.clientX, y: e.clientY, time: now };
    run();
  }
  const release = () => { s.hover = false; s.pointer = null; btn.classList.remove('is-pressed'); run(); };

  btn.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { s.hover = true; follow(e); } });
  btn.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') follow(e); });
  btn.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') Object.assign(s, local(e)); release(); });
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerup', e => { btn.classList.remove('is-pressed'); if (e.pointerType === 'touch') release(); });
  btn.addEventListener('pointerdown', e => {
    s.hover = true;
    btn.classList.add('is-pressed');
    const at = local(e);
    const dx = at.x - btn.clientWidth / 2, dy = at.y - btn.clientHeight / 2;
    const out = Math.hypot(dx, dy) > 2 ? Math.atan2(dy, dx) : -Math.PI / 2;
    Object.assign(s, at);
    s.ring = {
      ...at, phase: 1, p: 0,
      angle: out + (Math.random() - 0.5) * 0.85,
      peak: 0.56 + Math.random() * 0.09,
      dip: 0.82 + Math.random() * 0.08,
      speed: 0.92 + Math.random() * 0.22,
    };
    noise.setAttribute('seed', Math.ceil(Math.random() * 9999));
    s.velocity += 130 + Math.random() * 50;
    navigator.vibrate?.(10);
    run();
  });

  const focus = () => {
    if (!btn.matches(':focus-visible')) return;
    s.focus = true;
    s.x = btn.clientWidth / 2;
    s.y = btn.clientHeight / 2;
    run();
  };
  btn.addEventListener('focus', focus);
  btn.addEventListener('blur', () => { s.focus = false; run(); });
  addEventListener('blur', () => { s.focus = false; release(); });
  addEventListener('focus', focus);
}
