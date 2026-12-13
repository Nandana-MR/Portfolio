import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PROJECTS, type Project, type ProjectKey } from '../../data/content';
import { Chips } from '../Disclosure';
import { SplitText } from '../SplitText';
import { glideTo } from '../../lib/scroll';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useMediaQuery } from '../../hooks/useMedia';
import { clamp, lerp } from '../../lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');
const N = PROJECTS.length;

/** Cover art for each project. AIKA and DREVA use the real logos; CRAVecADE and WAYLEAVE (no screenshots yet) get covers drawn from their name and theme. */
function Cover({ k }: { k: ProjectKey }) {
  if (k === 'aika') return <img className="cv-logo" src="/projects/aika-logo.webp" alt="AIKA logo" width={305} height={327} decoding="async" draggable={false} />;
  if (k === 'dreva') return <img className="cv-logo cv-logo--dreva" src="/projects/dreva-logo.webp" alt="DREVA logo" width={785} height={971} decoding="async" draggable={false} />;
  if (k === 'crav') {
    return (
      <div className="cvi-crav" aria-hidden="true">
        <span className="cp cp1" /><span className="cp cp2" /><span className="cd cd1" /><span className="cd cd2" /><span className="cd cd3" /><span className="cd cd4" />
        <b>CRAVecADE</b>
      </div>
    );
  }
  return (
    <div className="cvi-way" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="100" cy="100" r="84" /><circle cx="100" cy="100" r="68" opacity=".6" /><circle cx="100" cy="100" r="36" opacity=".4" />
          {Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2, l = i % 3 === 0 ? 10 : 5; return <path key={i} d={`M${100 + Math.cos(a) * 84} ${100 + Math.sin(a) * 84}L${100 + Math.cos(a) * (84 - l)} ${100 + Math.sin(a) * (84 - l)}`} />; })}
        </g>
        <path className="needle" d="M100 100 L112 100 L100 38 L88 100 Z" fill="#80CFF0" />
        <path d="M100 100 L112 100 L100 162 L88 100 Z" fill="#F1F0F5" />
      </svg>
      <b>WAYLEAVE</b>
    </div>
  );
}

function Explore({ p }: { p: Project }) {
  const ref = useMagnetic<HTMLAnchorElement>();
  return p.url
    ? <a ref={ref} className="cf-link" href={p.url} target="_blank" rel="noopener noreferrer">Visit live site <span aria-hidden="true">&#8599;</span></a>
    : <p className="cf-none">No public link yet</p>;
}

function Info({ p, i }: { p: Project; i: number }) {
  return (
    <div className="cf-info">
      <div className="cf-id">
        <span className="cf-no">{pad(i + 1)} / {pad(N)}</span>
        <h3 id={`pn-${p.key}`}>{p.name}</h3>
        {p.sub && <p className="cf-sub">{p.sub}</p>}
        <span className={`cf-status${p.live ? ' live' : ''}`}><i />{p.status}</span>
      </div>
      <div className="cf-body">
        <p className="cf-desc">{p.desc}</p>
        <Chips items={p.features} />
        {p.tech.length > 0 && <p className="cf-built">Built with {p.tech.join(' · ')}</p>}
      </div>
      <div className="cf-side">
        <dl>{p.facts.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
        <Explore p={p} />
      </div>
    </div>
  );
}

/**
 * Projects as a 3D coverflow driven by scroll. On desktop the section is tall and its stage sticks to the screen:
 * scrolling slides the cover cards past a centre point, rotating, scaling and fading the neighbours in perspective.
 * On phones, tablets and with reduced motion it becomes a plain vertical list.
 */
export function Projects() {
  const cine = useMediaQuery('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  // scroll progress -> --pos (eased), the single value every card's transform is computed from
  useEffect(() => {
    const el = sec.current, st = stage.current;
    if (!cine || !el || !st) return;
    let cur = 0, raf = 0, visible = false;
    const tick = () => {
      const r = el.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
      const target = p * (N - 1);
      cur = Math.abs(cur - target) < 0.0004 ? target : lerp(cur, target, 0.13);
      st.style.setProperty('--pos', cur.toFixed(4));
      if (fill.current) fill.current.style.transform = `scaleX(${p})`;
      const a = Math.round(cur);
      setActive((v) => (v === a ? v : a));
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    }, { rootMargin: '10% 0px' });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [cine]);

  const goTo = (i: number) => {
    const el = sec.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    glideTo(top + (i / (N - 1)) * (el.offsetHeight - window.innerHeight));
  };

  // the active card leans toward the pointer
  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 9}deg`);
    e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 7}deg`);
  };
  const untilt = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--ry', '0deg'); e.currentTarget.style.setProperty('--rx', '0deg'); };

  const head = (
    <div className="cf-head">
      <div>
        <p className="eyebrow">Selected work</p>
        <SplitText id="workH" segs={[{ t: 'Four projects, four ' }, { t: 'different worlds.', em: true }]} />
      </div>
      {cine && <div className="cf-count" aria-hidden="true"><span>{pad(active + 1)} / {pad(N)}</span><span className="cf-line"><span ref={fill} /></span><span className="cf-hint">Scroll</span></div>}
    </div>
  );

  if (!cine) {
    return (
      <section ref={sec} id="work" className="work cf" aria-labelledby="workH">
        <div className="wrap">
          {head}
          <ul className="cf-list">
            {PROJECTS.map((p, i) => (
              <li key={p.key}>
                <article aria-labelledby={`pn-${p.key}`}>
                  <div className={`cf-card cf-static cv-${p.key}`}><Cover k={p.key} /></div>
                  <Info p={p} i={i} />
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  const cur = PROJECTS[active];
  return (
    <section ref={sec} id="work" className="work cf is-cine" aria-labelledby="workH" style={{ '--n': N } as CSSProperties}>
      <div className="cf-sticky" data-world={cur.key}>
        {PROJECTS.map((p, i) => (<div key={p.key} className={`cf-glow glow-${p.key}${i === active ? ' on' : ''}`} aria-hidden="true" />))}
        <div className="wrap cf-wrap">
          {head}
          <div ref={stage} className="cf-stage" style={{ '--pos': 0 } as CSSProperties} role="group" aria-label="Project covers. Scroll to move between projects">
            {PROJECTS.map((p, i) => {
              const on = i === active;
              const inner = <Cover k={p.key} />;
              const props = {
                className: `cf-card cv-${p.key}${on ? ' is-on' : ''}`,
                style: { '--i': i, zIndex: 10 - Math.abs(i - active) } as CSSProperties,
                onPointerMove: on ? tilt : undefined,
                onPointerLeave: on ? untilt : undefined,
                'data-cursor-label': on ? (p.url ? 'View' : '') : 'Show', 'data-cursor-state': 'card',
              };
              if (on && p.url) return <a key={p.key} {...props} href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name}: open the live site`}>{inner}<span className="cf-open" aria-hidden="true">Open &#8599;</span></a>;
              if (on) return <div key={p.key} {...props} aria-label={p.name}>{inner}</div>;
              return <button key={p.key} type="button" {...props} onClick={() => goTo(i)} aria-label={`Show ${p.name}`}>{inner}</button>;
            })}
            <div className="cf-floor" aria-hidden="true" />
          </div>
          <article className="cf-panel" aria-labelledby={`pn-${cur.key}`} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cur.key} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: [0.77, 0, 0.18, 1] }}>
                <Info p={cur} i={active} />
              </motion.div>
            </AnimatePresence>
          </article>
        </div>
      </div>
    </section>
  );
}
