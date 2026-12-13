import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { gsap } from '../lib/gsap';
import { useReducedMotion } from '../hooks/useMedia';

interface Props {
  as?: 'div' | 'p' | 'dl' | 'aside' | 'article' | 'ul';
  variant?: 'rise' | 'mask';
  className?: string;
  style?: CSSProperties;
  delay?: number;
  children: ReactNode;
  role?: string;
  'aria-label'?: string;
}

/** Scroll-triggered entrance. "rise" fades up; "mask" wipes open like a curtain. */
export function Reveal({ as = 'div', variant = 'rise', delay = 0, children, ...rest }: Props) {
  const Tag = as as ElementType;
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      if (variant === 'mask') {
        gsap.from(el, { clipPath: 'inset(0 0 100% 0)', duration: 1.5, ease: 'expo.out', delay, scrollTrigger: { trigger: el, start: 'top 88%', once: true }, onComplete: () => { el.style.clipPath = 'none'; } });
      } else {
        gsap.from(el, { autoAlpha: 0, y: 38, duration: 1.1, ease: 'power3.out', delay, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      }
    }, el);
    return () => ctx.revert();
  }, [reduced, variant, delay]);
  return <Tag ref={ref} {...rest}>{children}</Tag>;
}
