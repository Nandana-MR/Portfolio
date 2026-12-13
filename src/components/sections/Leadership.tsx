import { LEADERSHIP } from '../../data/content';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { HoverGroup, HoverItem } from '../HoverGroup';

export function Leadership() {
  return (
    <section id="leadership" aria-labelledby="leadH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">Leadership and volunteering</Reveal>
          <SplitText id="leadH" segs={[{ t: 'Showing up for ' }, { t: 'others.', em: true }]} />
        </div>
        <HoverGroup className="ld-list">
          {LEADERSHIP.map((r) => (
            <HoverItem key={r.title} id={r.title}><Reveal className="ld">
              <h3>{r.title}</h3>
              <p>{r.body}</p>
            </Reveal></HoverItem>
          ))}
        </HoverGroup>
      </div>
    </section>
  );
}
