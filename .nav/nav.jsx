import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { reveal } from './reveal.js';
import { goo } from './goo.js';
import { Glass } from './glass.jsx';
import { liquid } from './liquid.js';
import { book } from './book.js';
import { play } from './play.js';
import { welcome } from './welcome.js';
import { Preview } from './preview.jsx';

const cn = (...inputs) => twMerge(clsx(inputs));

const LINKS = [
  { id: 'profile', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'photo', label: 'Photo' },
  { id: 'video', label: 'Video' },
];
const SECTIONS = [...LINKS.map(l => l.id), 'contact'];
const spring = { type: 'spring', stiffness: 420, damping: 36 };

// Every link is at least 48px tall to touch, even where the visible pill is 32px.

// The section on screen is the last one whose top has passed 40% of the viewport.
function currentSection() {
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return 'contact';
  const line = innerHeight * 0.4;
  return SECTIONS.filter(id => document.getElementById(id)?.getBoundingClientRect().top <= line).pop() ?? null;
}

function NavLink({ active, className, children, ...props }) {
  return (
    <a
      aria-current={active ? 'true' : undefined}
      className={cn('relative block rounded-full px-3 py-3 text-white no-underline', className)}
      {...props}
    >
      {children}
    </a>
  );
}

function Nav() {
  const [active, setActive] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [open, setOpen] = useState(false);
  const { scrollY: y } = useScroll();
  const pill = hovered ?? active;

  useMotionValueEvent(y, 'change', () => setActive(currentSection()));
  useEffect(() => setActive(currentSection()), []);

  useEffect(() => {
    if (!open) return;
    const wide = matchMedia('(min-width: 40rem)');
    const close = () => setOpen(false);
    const onKey = e => e.key === 'Escape' && close();
    addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => {
      removeEventListener('keydown', onKey);
      wide.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      {/* layoutRoot: the bar is sticky, so the pill must be measured against it and not the page */}
      <motion.nav layoutRoot aria-label="Main" className="relative top-2 mx-auto w-fit font-medium sm:top-4">
        <div className="relative flex min-h-14 items-center gap-4 px-3">
          <Glass className="rounded-full" />
          <motion.a href="#top" aria-label="Back to top" className="relative block after:absolute after:-inset-2" whileHover={{ rotate: 90 }} whileTap={{ scale: 0.9 }}>
            <svg className="block size-8" viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="24" fill="#c9f81c" />
              <use href="#spark" x="10" y="10" width="28" height="28" fill="#0b18c4" />
            </svg>
          </motion.a>

          <div className="relative flex items-center gap-2 sm:gap-4">
            <ul className="hidden items-center gap-2 sm:flex" onMouseLeave={() => setHovered(null)}>
              {LINKS.map(({ id, label }) => (
                <li key={id} onMouseEnter={() => setHovered(id)}>
                  <NavLink href={`#${id}`} active={active === id}>
                    {pill === id && <motion.span layoutId="pill" className="absolute inset-x-0 inset-y-2 rounded-full bg-navy" />}
                    <span className={cn('relative transition-colors', active === id && 'text-lime')}>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>

            <motion.a
              href="#contact"
              aria-current={active === 'contact' ? 'true' : undefined}
              onClick={() => setOpen(false)}
              className={cn('relative block rounded-full bg-lime px-4 py-1 text-dark no-underline after:absolute after:inset-x-0 after:-inset-y-2', active === 'contact' && 'bg-white')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Contact
            </motion.a>

            <button
              type="button"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="nav-menu"
              onClick={() => setOpen(o => !o)}
              className="relative block size-12 cursor-pointer appearance-none border-0 bg-transparent p-0 text-white sm:hidden"
            >
              <motion.span className="absolute left-3 top-[19px] block h-0.5 w-6 bg-current" animate={open ? { y: 4, rotate: 45 } : { y: 0, rotate: 0 }} />
              <motion.span className="absolute left-3 top-[27px] block h-0.5 w-6 bg-current" animate={open ? { y: -4, rotate: -45 } : { y: 0, rotate: 0 }} />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.ul
              id="nav-menu"
              className="absolute inset-x-0 top-full mt-2 px-6 py-2 sm:hidden"
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -16, opacity: 0 }}
            >
              <Glass className="rounded-3xl" />
              {LINKS.map(({ id, label }) => (
                <li key={id}>
                  <NavLink
                    href={`#${id}`}
                    active={active === id}
                    onClick={() => setOpen(false)}
                    className={cn('px-0 py-3.5 text-xl', active === id && 'text-lime')}
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </motion.nav>
    </MotionConfig>
  );
}

// The plain HTML nav stays in index.html as a fallback and is replaced here.
const header = document.getElementById('nav');
header.className = 'sticky top-0 z-10 h-0'; // no height: the glass floats over the page
createRoot(header).render(<Nav />);

reveal();
goo();
welcome();
liquid();
book();
play();
createRoot(document.body.appendChild(document.createElement('div'))).render(<Preview />);
