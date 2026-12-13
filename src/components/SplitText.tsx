import { Fragment, useEffect, useRef, type ElementType } from 'react';
import { gsap } from '../lib/gsap';
import { useReducedMotion } from '../hooks/useMedia';

export interface Seg { t: string; em?: boolean }

/** Words wrapped in masks so they can rise into view. Screen readers get the plain label from the parent. */
export function Words({ text }: { text: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {/^\s/.test(text) && ' '}
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w" aria-hidden="true"><span className="wi">{w}</span></span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
      {/\s$/.test(text) && ' '}
    </>
  );
}

interface Props { as?: ElementType; segs: Seg[]; className?: string; id?: string }

/** Scroll-triggered headline reveal (GSAP + ScrollTrigger). */
export function SplitText({ as: Tag = 'h2', segs, className = 'display', id }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      gsap.from(el.querySelectorAll('.wi'), {
        yPercent: 118, duration: 1.2, ease: 'power4.out', stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    }, el);
    return () => ctx.revert();
  }, [reduced]);
  return (
    <Tag ref={ref} id={id} className={className} aria-label={segs.map((s) => s.t).join('').replace(/\s+/g, ' ').trim()}>
      {segs.map((s, i) => (s.em ? <em key={i}><Words text={s.t} /></em> : <Words key={i} text={s.t} />))}
    </Tag>
  );
}
