import { animate, inView } from 'framer-motion/dom';

// Gooey reveal for the hand-drawn words: every letter starts as a heavy blur, and a
// threshold on the whole word turns those blurs into blobs that merge, then sharpen.
const DURATION = 1.4;
const STAGGER = 0.12;
const BLUR = 0.4 * 164; // 0.4 of the letter height, in viewBox units

const NS = 'http://www.w3.org/2000/svg';
const node = (name, attrs, ...children) => {
  const el = document.createElementNS(NS, name);
  for (const key in attrs) el.setAttribute(key, attrs[key]);
  el.append(...children);
  return el;
};
const region = (id, x, width) => ({
  id, filterUnits: 'userSpaceOnUse', x, y: -110, width, height: 384, 'color-interpolation-filters': 'sRGB',
});

export function goo() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('[data-goo]').forEach((title, t) => {
    const words = [...title.querySelectorAll('.word')];
    const blurs = [];

    const undo = words.map((svg, w) => {
      const letters = [...svg.querySelectorAll('use')];
      const { x, width } = svg.viewBox.baseVal;
      const id = `goo-${t}-${w}`;
      const defs = node('defs', {}, node('filter', region(id, x - 110, width + 220),
        node('feColorMatrix', { values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 10 -4' })));
      const group = node('g', { filter: `url(#${id})` });
      letters.forEach((letter, i) => {
        const blur = node('feGaussianBlur', { stdDeviation: BLUR });
        defs.append(node('filter', region(`${id}-${i}`, letter.x.baseVal.value - 110, 330), blur));
        group.append(node('g', { filter: `url(#${id}-${i})` }, letter));
        blurs.push(blur);
      });
      svg.append(defs, group);
      return () => { svg.append(...letters); defs.remove(); group.remove(); };
    });
    words.forEach(svg => { svg.style.animation = 'none'; }); // the filters hide the letters from here on

    let running = [];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      stop();
      running.forEach(a => a.stop());
      undo.forEach(fn => fn());
    };
    const stop = inView(title, () => {
      if (running.length || done) return;
      running = blurs.map((blur, i) => animate(BLUR, 0, {
        duration: DURATION, delay: i * STAGGER, ease: [0.2, 0.7, 0.2, 1],
        onUpdate: v => blur.setAttribute('stdDeviation', v),
      }));
      Promise.all(running).then(finish);
    }, { amount: 0.4 });

    addEventListener('beforeprint', finish);
  });
}
