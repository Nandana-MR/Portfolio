import type { MouseEvent } from 'react';
import type Lenis from 'lenis';
import { gsap } from './gsap';

let lenis: Lenis | null = null;
let curtain: HTMLElement | null = null;
let busy = false;

export const setLenis = (l: Lenis | null) => { lenis = l; };
export const setCurtain = (el: HTMLElement | null) => { curtain = el; };
export const stopScroll = () => { lenis?.stop(); document.body.style.overflow = 'hidden'; };
export const startScroll = () => { lenis?.start(); document.body.style.overflow = ''; };

/** Smooth scroll to a page position (used by the project coverflow). */
export function glideTo(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.3 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

/** Chapter jump: an ember title-card wipes up naming the destination, the page changes underneath, the card lifts away. */
export function jumpTo(hash: string) {
  const target = hash === '#top' ? document.body : document.querySelector<HTMLElement>(hash);
  if (!target) return;
  const y = hash === '#top' ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - (hash === '#contact' ? 0 : 2));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !curtain) { scrollToY(y); return; }
  if (busy) return;
  busy = true;
  const ch = target.closest<HTMLElement>('[data-title]') ?? target.querySelector<HTMLElement>('[data-title]');
  const num = curtain.querySelector('.curtain-num');
  const title = curtain.querySelector('.curtain-title');
  if (num) num.textContent = hash === '#top' ? 'Opening' : `Chapter ${ch?.dataset.num ?? ''}`;
  if (title) title.textContent = hash === '#top' ? 'Nandana M R' : ch?.dataset.title ?? '';
  gsap.timeline({ onComplete: () => { busy = false; } })
    .set(curtain, { yPercent: 100, display: 'flex' })
    .to(curtain, { yPercent: 0, duration: 0.55, ease: 'power3.inOut' })
    .from('.curtain-in > *', { yPercent: 40, autoAlpha: 0, duration: 0.5, stagger: 0.08, ease: 'power3.out' }, 0.25)
    .add(() => scrollToY(y), '+=0.25')
    .to(curtain, { yPercent: -100, duration: 0.7, ease: 'power3.inOut' }, '+=0.2')
    .set(curtain, { yPercent: 100, display: 'none' });
}

export const goto = (e: MouseEvent, hash: string) => { e.preventDefault(); jumpTo(hash); };
