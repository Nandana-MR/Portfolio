import { useEffect, useState } from 'react';

interface ScrollState { solid: boolean; active: string; light: boolean }

/** Which chapter is under the middle of the screen, whether the nav needs a backing, and whether the golden chapter is behind it. */
export function useScrollState(ids: readonly string[]): ScrollState {
  const [state, setState] = useState<ScrollState>({ solid: false, active: 'top', light: false });
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const mid = window.innerHeight * 0.5;
      let cur = 'top';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mid) cur = id;
      }
      const bey = document.getElementById('beyond')?.getBoundingClientRect();
      const next: ScrollState = {
        solid: window.scrollY > 40,
        active: cur === 'connect' ? 'contact' : cur,
        light: !!bey && bey.top < 40 && bey.bottom > 40,
      };
      setState((p) => (p.solid === next.solid && p.active === next.active && p.light === next.light ? p : next));
    };
    const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    document.fonts?.ready.then(on);
    on();
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [ids]);
  return state;
}
