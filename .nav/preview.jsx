import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

// Hover card after the CursorCard component: point at a photo that its frame crops,
// and a card with the whole photo follows the cursor. Which photos are cropped is
// measured on hover, so new photos and other screen sizes need no extra markup.
const WIDE = 400, TALL = 320;  // the photo in the card fits in this box, px
const EDGE = 16;  // the card stays this far inside the window
const spring = { damping: 25, stiffness: 300 };

function cropped(img) {
  const { naturalWidth: nw, naturalHeight: nh, clientWidth: w, clientHeight: h } = img;
  if (!nw || !w || getComputedStyle(img).objectFit !== 'cover') return false;
  const scale = Math.max(w / nw, h / nh);
  return Math.min(w / (nw * scale), h / (nh * scale)) < 0.98; // less than 2% is not worth a card
}

export function Preview() {
  const [photo, setPhoto] = useState(null);
  const card = useRef(null);
  const mouse = useRef({ x: 0, y: 0 });
  const still = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const springX = useSpring(x, spring), springY = useSpring(y, spring);

  // Centred below the cursor. Near the bottom of the window it moves beside the cursor instead.
  const place = () => {
    const el = card.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight, m = mouse.current;
    const top = Math.max(EDGE, Math.min(m.y + 20, innerHeight - h - EDGE));
    let left = m.x - w / 2;
    if (top < m.y + 8) left = m.x + 20 + w + EDGE <= innerWidth ? m.x + 20 : m.x - 20 - w;
    x.set(Math.max(EDGE, Math.min(left, innerWidth - w - EDGE)));
    y.set(top);
  };

  useEffect(() => {
    const over = e => {
      const img = e.pointerType === 'mouse' && e.target.closest?.('.slot')?.querySelector('img');
      mouse.current = { x: e.clientX, y: e.clientY };
      setPhoto(img && cropped(img) ? img : null);
    };
    const move = e => { mouse.current = { x: e.clientX, y: e.clientY }; place(); };
    const leave = () => setPhoto(null);
    document.addEventListener('pointerover', over);
    document.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  // A new card starts at the cursor; from there it follows on the spring.
  const shown = useRef(false);
  useLayoutEffect(() => {
    if (photo) {
      place();
      if (!shown.current) { springX.jump(x.get()); springY.jump(y.get()); }
    }
    shown.current = !!photo;
  }, [photo]);

  const size = photo && Math.min(WIDE / photo.naturalWidth, TALL / photo.naturalHeight);
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {photo && (
          <motion.div
            ref={card}
            className="preview"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            style={{ x: still ? x : springX, y: still ? y : springY }}
          >
            <img src={photo.currentSrc} alt="" width={Math.round(photo.naturalWidth * size)} height={Math.round(photo.naturalHeight * size)} />
            <p>{photo.alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
