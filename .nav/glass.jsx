import { useEffect, useId, useRef, useState } from 'react';
import { clsx } from 'clsx';

// Liquid glass: the page behind the element is bent inwards along its rounded edge, like a lens.
// Only Chromium can run an SVG filter on a backdrop; Safari and Firefox get plain frosted glass.
const BENDS = /Chrome\//.test(navigator.userAgent);
const EDGE = 20;  // width of the bent rim, px
const PULL = 44;  // how far the rim reaches inwards, px

// Displacement map of a rounded rectangle: red moves x, green moves y, 128 means "stay".
function lens(w, h, radius) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const len = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = r - (len + Math.min(Math.max(qx, qy), 0)); // distance to the edge
      const bend = Math.max(0, 1 - Math.max(inside, 0) / EDGE) ** 2;
      const nx = len ? Math.max(qx, 0) / len : +(qx > qy);
      const ny = len ? Math.max(qy, 0) / len : +(qy >= qx);
      const i = (y * w + x) * 4;
      img.data[i] = 128 - Math.sign(px) * nx * bend * 127;
      img.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export function Glass({ className }) {
  const ref = useRef(null);
  const id = 'glass-' + useId().replace(/\W/g, '');
  const [map, setMap] = useState(null);

  useEffect(() => {
    if (!BENDS) return;
    const el = ref.current;
    const measure = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (w && h) setMap({ w, h, href: lens(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <>
      {map && (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width={map.w} height={map.h} colorInterpolationFilters="sRGB">
            <feImage href={map.href} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="soft" />
            <feDisplacementMap in="soft" in2="map" scale={PULL} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      <span
        ref={ref}
        aria-hidden="true"
        className={clsx('glass absolute inset-0', className)}
        style={map ? { backdropFilter: `url(#${id}) brightness(.6) saturate(1.5)` } : undefined}
      />
    </>
  );
}
