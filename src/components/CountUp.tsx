import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useMedia';

/** A number that counts up once when it scrolls into view. Shows the final value straight away with reduced motion. */
export function CountUp({ to, decimals = 0 }: { to: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    el.textContent = (0).toFixed(decimals);
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1300);
        el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(decimals);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to, decimals, reduced]);
  return <span ref={ref}>{to.toFixed(decimals)}</span>;
}
