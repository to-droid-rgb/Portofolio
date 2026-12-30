import { animate, inView, stagger } from 'framer-motion/dom';

// Headings and media fade in once as they scroll into view.
// Everything is visible in the HTML; only this script hides it, so nothing is lost without JS.
const ROWS = '.reels, .grid, .jacket'; // media here appear one after another
const FULL_WIDTH = '.open > .slot'; // this only fades, a shift would show a gap

export function reveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const pending = new Set();
  const show = els => els.forEach(el => {
    el.style.opacity = el.style.transform = '';
    pending.delete(el);
  });

  const add = (trigger, els, shift) => {
    // Leave alone what the visitor can already see.
    if (!els.length || trigger.getBoundingClientRect().top < innerHeight) return;
    els.forEach(el => {
      el.style.opacity = '0';
      if (shift) el.style.transform = `translateY(${shift}px)`;
      pending.add(el);
    });
    const stop = inView(trigger, () => {
      stop();
      if (!pending.has(els[0])) return; // already shown for printing
      const to = shift ? { opacity: [0, 1], y: [shift, 0] } : { opacity: [0, 1] };
      animate(els, to, { duration: 0.6, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.08) }).then(() => show(els));
    }, { margin: '0px 0px -12% 0px' });
  };

  document.querySelectorAll('main h2, main h3, main .num, footer h2').forEach(el => add(el, [el], 20));
  document.querySelectorAll(ROWS).forEach(row => add(row, [...row.querySelectorAll('.slot')], 28));
  document.querySelectorAll('.slot').forEach(el => {
    if (!el.closest(ROWS)) add(el, [el], el.matches(FULL_WIDTH) ? 0 : 28);
  });

  addEventListener('beforeprint', () => show([...pending]));
}
