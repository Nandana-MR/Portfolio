import { useEffect, useRef, useState } from 'react';
import { INTERESTS } from '../../data/content';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';

/** Each interest lights up as it crosses the middle of the screen (or on hover), so the list reads like subtitles. */
export function Interests() {
  const [scrollOn, setScrollOn] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const i = Number((e.target as HTMLElement).dataset.i);
        if (e.isIntersecting) setScrollOn(i);
      });
    }, { rootMargin: '-44% 0px -44% 0px' });
    el.querySelectorAll('[data-i]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const lit = hover ?? scrollOn;
  return (
    <section id="interests" aria-labelledby="intH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">Interests</Reveal>
          <SplitText id="intH" segs={[{ t: "What I'm " }, { t: 'exploring.', em: true }]} />
          <Reveal as="p" className="lede">Interests and developing knowledge areas, not claims of expertise.</Reveal>
        </div>
        <ul ref={list} className="int-list" onPointerLeave={() => setHover(null)}>
          {INTERESTS.map((x, i) => (
            <li key={x.name}>
              <div className={`int-row${lit === i ? ' is-on' : ''}`} data-i={i} onPointerEnter={() => setHover(i)}>
                <span className="int-name">{x.name}</span>
                <span className="int-note">{x.note}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
