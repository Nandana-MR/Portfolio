import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { ABOUT } from '../../data/content';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { ScrubText } from '../ScrubText';
import { Glance } from './Glance';
import { useReducedMotion } from '../../hooks/useMedia';

export function About() {
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!stage.current || reduced) return;
    const r = stage.current.getBoundingClientRect();
    stage.current.style.setProperty('--px', String(((e.clientX - r.left) / r.width - .5) * 7));
    stage.current.style.setProperty('--py', String(((e.clientY - r.top) / r.height - .5) * -7));
  };
  const reset = () => {
    stage.current?.style.setProperty('--px', '0');
    stage.current?.style.setProperty('--py', '0');
  };

  return (
    <section id="about" aria-labelledby="aboutH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">About</Reveal>
          <SplitText id="aboutH" segs={[{ t: 'Curious by ' }, { t: 'nature.', em: true }]} />
        </div>
        <div className="ab">
          <div ref={stage} className="ab-portrait-stage" onPointerMove={move} onPointerLeave={reset}>
            <div className="portrait-depth" aria-hidden="true" />
            <Reveal variant="mask" className="portrait-window">
              <div className="portrait-frame">
                <img src="/img/nandana.webp" alt="Portrait of Nandana" width={1000} height={1306} decoding="async" />
              </div>
              <span className="portrait-rule" aria-hidden="true" />
            </Reveal>
          </div>
          <div className="ab-copy">
            <p className="ab-kicker">Hello, I am Nandana.</p>
            <ScrubText className="big" text={ABOUT.big} />
            {ABOUT.paras.map((p) => (<Reveal as="p" key={p} className="ab-p">{p}</Reveal>))}
            <Reveal as="ul" className="facts-list">
              {ABOUT.facts.map((f) => (<li key={f}>{f}</li>))}
            </Reveal>
          </div>
        </div>
        <Glance />
      </div>
    </section>
  );
}
