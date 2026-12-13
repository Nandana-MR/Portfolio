import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPLORING } from '../../data/content';
import { gsap } from '../../lib/gsap';
import { Words } from '../SplitText';
import { RobotHost } from '../RobotHost';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useReducedMotion } from '../../hooks/useMedia';
import { goto } from '../../lib/scroll';

function Exploring({ reduced }: { reduced: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % EXPLORING.length), 2600);
    return () => window.clearInterval(id);
  }, [reduced]);
  return (
    <p className="hero-exploring" data-hero>
      Currently exploring{' '}
      <span className="rot" aria-live="off">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={i} initial={{ y: '60%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-60%', opacity: 0 }} transition={{ duration: reduced ? 0 : 0.4 }}>{EXPLORING[i]}</motion.span>
        </AnimatePresence>
      </span>
    </p>
  );
}

export function Hero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const primary = useMagnetic<HTMLAnchorElement>();
  const ghost = useMagnetic<HTMLAnchorElement>();

  // Opening shot: the name rises word by word once the loader lifts, the constellation fades in.
  useEffect(() => {
    if (!ready || reduced || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power4.out' }, delay: 0.35 })
        .from('.hero-title .wi', { yPercent: 120, duration: 1.5, stagger: 0.1 })
        .from('[data-hero]', { autoAlpha: 0, y: 26, duration: 1.1, stagger: 0.1 }, 0.55)
        .from('.hero-art-in', { autoAlpha: 0, scale: 0.92, duration: 1.8 }, 0.5)
        .from('.scroll-ind', { autoAlpha: 0, duration: 1 }, 1.2);
    }, root);
    return () => ctx.revert();
  }, [ready, reduced]);

  // Scroll-away shot: the hero stays put (CSS sticky) while the next chapter slides over it.
  // Meanwhile copy and name fade, the art scales, and the 3D camera pushes in.
  useEffect(() => {
    if (reduced || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: '+=100%', scrub: true } });
      tl.to('.hero-copy', { yPercent: -10, autoAlpha: 0.1, ease: 'none' }, 0)
        .to('.hero-title', { yPercent: 18, autoAlpha: 0, ease: 'none' }, 0)
        .to('.hero-art', { scale: 1.12, yPercent: -4, ease: 'none' }, 0);
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section ref={root} className="hero" id="top" aria-label="Introduction">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow" data-hero>Computer Science Student &nbsp;/&nbsp; Aspiring Researcher &nbsp;/&nbsp; Creative Builder</p>
          <p className="hero-lede" data-hero>Curious by nature. Creative by instinct. Building with technology.</p>
          <Exploring reduced={reduced} />
          <div className="hero-cta" data-hero>
            <a ref={primary} className="btn btn-primary" href="#work" onClick={(e) => goto(e, '#work')}>Explore My Work <span className="arr" aria-hidden="true">&rarr;</span></a>
            <a ref={ghost} className="btn btn-ghost" href="#contact" onClick={(e) => goto(e, '#contact')}>Let's Connect <span className="arr" aria-hidden="true">&rarr;</span></a>
          </div>
          <p className="hero-meta" data-hero>Kozhikode, Kerala, India</p>
        </div>
        <div className="hero-art">
          <div className="hero-art-in" aria-hidden="true">
            <RobotHost variant="hero" ready={ready} hero={root} />
          </div>
        </div>
        <h1 className="hero-title" aria-label="Nandana M R"><Words text="Nandana M R" /></h1>
      </div>
      <a className="scroll-ind" href="#about" onClick={(e) => goto(e, '#about')} aria-label="Scroll to About"><span className="line" /><span>Scroll</span></a>
    </section>
  );
}
