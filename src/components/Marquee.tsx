import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { useReducedMotion } from '../hooks/useMedia';
import { clamp, lerp } from '../lib/utils';

/** A looping line of words. It drifts on its own, speeds up and leans into the scroll direction as you scroll. */
export function Marquee({ items }: { items: string[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = track.current;
    const box = wrap.current;
    if (!el || !box || reduced) return;
    let x = 0, skew = 0, last = window.scrollY, visible = true;
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
    io.observe(box);
    const tick = () => {
      const vy = window.scrollY - last;
      last = window.scrollY;
      if (!visible) return;
      x -= 0.7 + Math.min(Math.abs(vy) * 0.3, 16);
      const half = el.scrollWidth / 2;
      if (half && -x >= half) x += half;
      skew = lerp(skew, clamp(-vy * 0.35, -10, 10), 0.12);
      gsap.set(el, { x, skewX: skew });
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); io.disconnect(); };
  }, [reduced]);
  const row = [...items, ...items];
  return (
    <div className="mq" ref={wrap} aria-hidden="true">
      <div className="mq-track" ref={track}>
        {row.map((t, i) => (<span key={i} className={i % 2 ? 'is-out' : ''}>{t}</span>))}
      </div>
    </div>
  );
}
