import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { goto } from '../../lib/scroll';
import { useReducedMotion } from '../../hooks/useMedia';

export function Footer() {
  const name = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  // The outlined name fills with ivory from the bottom up as the footer scrolls into view.
  useEffect(() => {
    const el = name.current;
    if (!el) return;
    if (reduced) { el.style.setProperty('--fill', '100%'); return; }
    const tween = gsap.fromTo(el, { '--fill': '0%' }, { '--fill': '100%', ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'bottom 70%', scrub: true } });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); };
  }, [reduced]);
  return (
    <footer>
      <div className="wrap">
        <p ref={name} className="foot-name" aria-hidden="true">Nandana M R</p>
        <div className="foot-row">
          <span>&copy; {new Date().getFullYear()} Nandana M R &middot; Kerala, India</span>
          <span>Built with React, Three.js &amp; GSAP</span>
          <a href="#top" onClick={(e) => goto(e, '#top')}>Back to top &uarr;</a>
        </div>
      </div>
    </footer>
  );
}
