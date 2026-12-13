import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from '../lib/gsap';
import { useReducedMotion } from '../hooks/useMedia';

interface Props {
  tone: 'abyss' | 'navy' | 'deep' | 'ocean' | 'maroon' | 'gold' | 'cream';
  num?: string;
  title?: string;
  clip?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}

/** One scene of the film. It opens like an iris as it slides up (frame grows to full bleed) and carries an outlined chapter numeral that drifts at its own speed. */
export function Chapter({ tone, num, title, clip = true, id, className = '', children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      if (clip) {
        gsap.fromTo(el,
          { clipPath: 'inset(7vh 3.5vw 0vh 3.5vw round 40px 40px 0px 0px)' },
          { clipPath: 'inset(0vh 0vw 0vh 0vw round 0px 0px 0px 0px)', ease: 'none', immediateRender: true,
            scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 40%', scrub: true },
            onComplete: () => { el.style.clipPath = 'none'; } });
      }
      if (num) {
        gsap.fromTo(el.querySelector('.ch-num'), { yPercent: 10 }, { yPercent: -24, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    }, el);
    return () => ctx.revert();
  }, [reduced, clip, num]);
  return (
    <div ref={ref} id={id} className={`chapter tone-${tone}${clip ? '' : ' no-clip'} ${className}`} data-title={title} data-num={num}>
      {num && <div className="ch-num" aria-hidden="true">{num}</div>}
      {children}
    </div>
  );
}
