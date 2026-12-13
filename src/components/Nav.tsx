import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NAV, SECTION_IDS } from '../data/content';
import { config } from '../config';
import { HoverGroup, HoverItem } from './HoverGroup';
import { useScrollState } from '../hooks/useScrollState';
import { useReducedMotion } from '../hooks/useMedia';
import { gsap } from '../lib/gsap';
import { jumpTo, startScroll, stopScroll } from '../lib/scroll';

const ease = [0.77, 0, 0.18, 1] as const;
const pad = (n: number) => String(n).padStart(2, '0');

export function Nav({ ready }: { ready: boolean }) {
  const { active, solid, light } = useScrollState(SECTION_IDS);
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const idx = NAV.findIndex((n) => n.id === active);
  const current = idx >= 0 ? NAV[idx] : null;

  useEffect(() => {
    if (!ready || reduced || !navRef.current) return;
    const tween = gsap.from(navRef.current, { autoAlpha: 0, y: -24, duration: 1.1, delay: 0.5, ease: 'power4.out' });
    return () => { tween.revert(); };
  }, [ready, reduced]);

  useEffect(() => {
    if (!open) return;
    stopScroll();
    closeBtn.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); menuBtn.current?.focus(); } };
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); startScroll(); };
  }, [open]);

  const go = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setOpen(false);
    window.setTimeout(() => jumpTo('#' + id), open ? 400 : 0);
  };

  return (
    <>
      <header ref={navRef} className={`nav${solid ? ' is-solid' : ''}${light ? ' is-light' : ''}`}>
        <a className="logo" href="#top" onClick={(e) => go(e, 'top')} aria-label="Nandana, back to top">Nandana<b>.</b></a>
        <div className="nav-chapter" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {current && (
              <motion.span key={current.id} initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ duration: reduced ? 0 : 0.35, ease }}>
                <b>{pad(idx + 1)} / {pad(NAV.length)}</b><i>{current.label}</i>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <button ref={menuBtn} className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)}>
          Menu <span className="menu-ico" aria-hidden="true"><i /><i /></span>
        </button>
      </header>
      <nav className="rail" aria-label="Chapters">
        <ol>
          {NAV.map((n, i) => (
            <li key={n.id}>
              <a href={`#${n.id}`} className={active === n.id ? 'is-on' : ''} onClick={(e) => go(e, n.id)} aria-label={`${pad(i + 1)} ${n.label}`}>
                <span className="rail-l">{pad(i + 1)} {n.label}</span><span className="rail-t" />
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            data-lenis-prevent
            initial={{ clipPath: 'circle(0% at calc(100% - 60px) 40px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 60px) 40px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 60px) 40px)' }}
            transition={{ duration: reduced ? 0 : 0.8, ease }}
          >
            <button ref={closeBtn} className="menu-close" onClick={() => { setOpen(false); menuBtn.current?.focus(); }}>Close</button>
            <div className="wrap menu-grid">
              <HoverGroup as="ul" className="menu-list">
                {NAV.map((n, i) => (
                  <HoverItem key={n.id} id={n.id} as="li"><motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.3 + i * 0.05, duration: 0.7, ease }}>
                    <a href={`#${n.id}`} onClick={(e) => go(e, n.id)}><span>{pad(i + 1)}</span>{n.label}</a>
                  </motion.div></HoverItem>
                ))}
              </HoverGroup>
              <motion.div className="menu-side" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 0.7, duration: 0.6 }}>
                <a href={`mailto:${config.email}`}>{config.email}</a>
                <ul>
                  {config.socials.filter((s) => s.url).map((s) => (<li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} &#8599;</a></li>))}
                </ul>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
