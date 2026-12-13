import { useEffect, useRef } from 'react';
import { clamp } from '../lib/utils';

export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (ref.current) ref.current.style.transform = `scaleX(${clamp(window.scrollY / max, 0, 1)})`;
    };
    const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    on();
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);
  return <div ref={ref} className="progress" aria-hidden="true" />;
}
