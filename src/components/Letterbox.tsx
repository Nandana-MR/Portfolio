import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { useReducedMotion } from '../hooks/useMedia';

/** Film-style black bars. They frame the opening, then slide apart as the first scene begins. */
export function Letterbox({ ready }: { ready: boolean }) {
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    if (reduced) { setGone(true); return; }
    const tween = gsap.to([top.current, bottom.current], {
      yPercent: (i: number) => (i === 0 ? -101 : 101), duration: 1.7, ease: 'power3.inOut', delay: 0.15, onComplete: () => setGone(true),
    });
    return () => { tween.kill(); };
  }, [ready, reduced]);
  if (gone) return null;
  return (
    <>
      <div ref={top} className="lbox lbox-t" aria-hidden="true" />
      <div ref={bottom} className="lbox lbox-b" aria-hidden="true" />
    </>
  );
}
