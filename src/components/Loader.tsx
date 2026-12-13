import { useEffect, useRef, useState } from 'react';
import { LiquidEther } from './LiquidEther';
import { useReducedMotion } from '../hooks/useMedia';
import { hasWebGL } from '../lib/utils';

/**
 * A short cinematic opening. Real asset work happens in the background, while the visitor sees
 * a directed reveal rather than a percentage or a conventional loading indicator.
 */
const PHRASES = [
  'A world shaped by curiosity',
  'Computer Science / Research / Creative possibility',
  'Welcome to my portfolio',
];
const MIN_MS = 900;   // long enough to read the first phrase, short enough not to hold the page back
const MAX_MS = 6000;  // never trap the visitor behind the loader

const whenImagesLoad = (srcs: string[]) => Promise.all(srcs.map((src) => new Promise<void>((res) => {
  const im = new Image();
  im.onload = im.onerror = () => res();
  im.src = src;
})));

export function Loader({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState([false, false, false]);
  const [phrase, setPhrase] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    let alive = true;
    const mark = (i: number) => () => { if (alive) setReady((r) => r.map((x, k) => (k === i ? true : x))); };
    const withCap = (p: Promise<unknown>, ms: number) => Promise.race([p, new Promise((r) => window.setTimeout(r, ms))]);
    const fonts = withCap(document.fonts ? document.fonts.ready : Promise.resolve(), 3500).then(mark(0));
    const page = withCap(Promise.all([
      document.readyState === 'complete' ? Promise.resolve() : new Promise<void>((r) => window.addEventListener('load', () => r(), { once: true })),
      whenImagesLoad(['/img/nandana.webp']),
    ]), 4500).then(mark(1));
    const robot = withCap(hasWebGL() && !reduced ? import('./scene/RobotScene') : Promise.resolve(), 4500).then(mark(2));
    const t0 = performance.now();
    Promise.all([fonts, page, robot]).then(() => {
      const wait = Math.max(0, (reduced ? 0 : MIN_MS) - (performance.now() - t0));
      window.setTimeout(() => { if (alive) { setDone(true); onDoneRef.current(); } }, wait);
    });
    const cap = window.setTimeout(() => { if (alive) { setDone(true); onDoneRef.current(); } }, MAX_MS);
    return () => { alive = false; window.clearTimeout(cap); };
  }, [reduced]);

  const skip = () => {
    if (done) return;
    setDone(true);
    onDoneRef.current();
  };

  useEffect(() => {
    if (reduced || done) return;
    const id = window.setInterval(() => setPhrase((n) => (n + 1) % PHRASES.length), 1300);
    return () => window.clearInterval(id);
  }, [reduced, done]);

  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => setGone(true), 1400);
    return () => window.clearTimeout(id);
  }, [done]);

  if (gone) return null;
  return (
    <div id="loader" className={done ? 'is-done' : ''} role="status" aria-live="polite" aria-hidden={done}>
      <LiquidEther still={reduced} />
      <div className="ld-in">
        <p className="ld-kicker">A digital introduction</p>
        <h1 className="ld-title">Nandana</h1>
        <p className="ld-role">Computer Science student <span>/</span> aspiring researcher <span>/</span> creative builder</p>
        <div className="ld-phrase" key={phrase}>{PHRASES[phrase]}</div>
        <div className="ld-pulse" aria-hidden="true"><i /><i /><i /></div>
      </div>
      {!done && <button type="button" className="ld-skip" onClick={skip}>Enter portfolio <span aria-hidden="true">&rarr;</span></button>}
    </div>
  );
}
