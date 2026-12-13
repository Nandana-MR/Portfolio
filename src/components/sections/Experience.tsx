import { EXPERIENCE } from '../../data/content';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { HoverGroup, HoverItem } from '../HoverGroup';

export function Experience() {
  return (
    <section id="experience" aria-labelledby="expH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">Experience</Reveal>
          <SplitText id="expH" segs={[{ t: 'Beyond the ' }, { t: 'classroom.', em: true }]} />
        </div>
        <HoverGroup className="xp-list">
          {EXPERIENCE.map((x) => (
            <HoverItem key={x.title} id={x.title} className={x.win ? 'win-item' : 'xr-item'}><Reveal className={x.win ? 'win' : 'xr'}>
              <span className="xp-tag">{x.tag}</span>
              {x.win && <span className="win-big" aria-hidden="true">First place</span>}
              <h3>{x.title}</h3>
              <p>{x.body}</p>
            </Reveal></HoverItem>
          ))}
        </HoverGroup>
      </div>
    </section>
  );
}
