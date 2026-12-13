import { useRef } from 'react';
import { CERTS, type Cert } from '../../data/content';
import { config } from '../../config';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { HoverGroup, HoverItem } from '../HoverGroup';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useFinePointer, useReducedMotion } from '../../hooks/useMedia';

/** Each card names a certificate and opens the shared Drive folder where the originals are kept. */
function Plate({ cert }: { cert: Cert }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const tilt = fine && !reduced;
  const move = (e: React.PointerEvent) => {
    if (!tilt || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const s = ref.current.style;
    s.setProperty('--ry', `${(x - 0.5) * 7}deg`); s.setProperty('--rx', `${(0.5 - y) * 7}deg`);
    s.setProperty('--mx', `${x * 100}%`); s.setProperty('--my', `${y * 100}%`);
  };
  const leave = () => { ref.current?.style.setProperty('--ry', '0deg'); ref.current?.style.setProperty('--rx', '0deg'); };
  return (
    <a ref={ref} className="plate" href={config.certificatesUrl} target="_blank" rel="noopener noreferrer" data-cursor-label="Open"
      aria-label={`${cert.title}, ${cert.issuer}. Opens the certificate folder in Google Drive`} onPointerMove={move} onPointerLeave={leave}>
      <p className="plate-issuer">{cert.issuer}</p>
      <h3>{cert.title}</h3>
      <div className="plate-foot">
        {cert.grade && <span className="grade">{cert.grade}</span>}
        <small>{cert.detail}</small>
        <span className="plate-open">Open certificate folder <span aria-hidden="true">&#8599;</span></span>
      </div>
    </a>
  );
}

export function Certifications() {
  const folderBtn = useMagnetic<HTMLAnchorElement>();
  return (
    <section id="credentials" aria-labelledby="credH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">Certifications</Reveal>
          <SplitText id="credH" segs={[{ t: 'Courses, finished ' }, { t: 'and certified.', em: true }]} />
        </div>
        <HoverGroup className="plates">
          {CERTS.map((c) => (
            <HoverItem key={c.title} id={c.title} className="plate-wrap"><Reveal variant="mask"><Plate cert={c} /></Reveal></HoverItem>
          ))}
        </HoverGroup>
        <Reveal className="proof">
          <p>All my certificates are kept in one shared Google Drive folder.</p>
          <a ref={folderBtn} className="btn btn-primary" href={config.certificatesUrl} target="_blank" rel="noopener noreferrer">Open certificate folder <span className="arr" aria-hidden="true">&#8599;</span></a>
        </Reveal>
      </div>
    </section>
  );
}
