import { useEffect, useRef } from 'react';
import { EDUCATION } from '../../data/content';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { CountUp } from '../CountUp';
import { Chips, Disclosure } from '../Disclosure';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useMedia';

export function Education() {
  const timeline = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // The ember line fills as you read down; each milestone lights when it passes the middle of the screen.
  useEffect(() => {
    const root = timeline.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('.tl-item'));
    if (reduced) {
      items.forEach((i) => i.classList.add('is-lit'));
      gsap.set(root.querySelector('.tl-fill'), { scaleY: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.to('.tl-fill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 70%', end: 'bottom 60%', scrub: true } });
      items.forEach((it) => ScrollTrigger.create({ trigger: it, start: 'top 65%', onEnter: () => it.classList.add('is-lit'), onLeaveBack: () => it.classList.remove('is-lit') }));
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  const last = EDUCATION.steps.length - 1;
  return (
    <section id="education" aria-labelledby="eduH">
      <div className="wrap edu-grid">
        <div className="edu-aside">
          <Reveal as="p" className="eyebrow">Education</Reveal>
          <SplitText id="eduH" segs={[{ t: "Where I've " }, { t: 'studied.', em: true }]} />
        </div>
        <div className="timeline" ref={timeline}>
          <div className="tl-rail" /><div className="tl-fill" />
          {EDUCATION.steps.map((s, i) => (
            <Reveal as="article" key={s.title} className="tl-item">
              <span className="tl-when">{s.when}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              {i === last && (
                <>
                  <dl className="sgpa">
                    {EDUCATION.sgpa.map((g) => (<div key={g.label}><dt>{g.label}</dt><dd><CountUp to={g.v} decimals={3} /></dd></div>))}
                  </dl>
                  <Disclosure label="Coursework so far"><Chips items={EDUCATION.subjects} /></Disclosure>
                </>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
