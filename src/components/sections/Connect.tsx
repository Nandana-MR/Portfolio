import { config } from '../../config';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { useToast } from '../Toast';
import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useMedia';

/** Social and contact links. Everything comes from src/config.ts, so replacing a link is a one-line edit. */
export function Connect() {
  const toast = useToast();
  const rows = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const items = [...config.socials, { id: 'email', label: 'Email', url: config.email ? `mailto:${config.email}` : '', handle: config.email }];

  useEffect(() => {
    if (reduced || !rows.current) return;
    const el = rows.current;
    const ctx = gsap.context(() => {
      gsap.from(el.children, { autoAlpha: 0, y: 40, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section id="connect" aria-labelledby="socH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">Elsewhere</Reveal>
          <SplitText id="socH" segs={[{ t: 'Find me ' }, { t: 'around the web.', em: true }]} />
        </div>
        <div className="social-rows" ref={rows}>
          {items.map((s) => {
            const has = !!s.url;
            const external = has && /^https?:/.test(s.url);
            const placeholder = s.id === 'email' ? 'your@email.com' : `@your-${s.id}`;
            return (
              <a key={s.id} className="srow" data-cursor-label="Visit" href={has ? s.url : '#contact'}
                target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
                aria-label={has ? undefined : `${s.label} (link not added yet)`}
                onClick={has ? undefined : (e) => { e.preventDefault(); toast(`${s.label} link not added yet. Set it in src/config.ts.`); }}>
                <span className="sn">{s.label}</span>
                <span className="sh">{s.handle || placeholder}{!s.handle && <em>placeholder</em>}</span>
                <span className="sa" aria-hidden="true">&#8599;</span>
              </a>
            );
          })}
        </div>
        {items.some((i) => !i.url) && <Reveal as="p" className="social-note">Links marked placeholder are waiting for real addresses.</Reveal>}
      </div>
    </section>
  );
}
