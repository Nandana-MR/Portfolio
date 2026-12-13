import { SKILL_GROUPS } from '../../data/content';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { HoverGroup, HoverItem } from '../HoverGroup';

export function Skills() {
  return (
    <section id="skills" aria-labelledby="skillsH">
      <div className="wrap">
        <div className="sec-head">
          <Reveal as="p" className="eyebrow">Skills</Reveal>
          <SplitText id="skillsH" segs={[{ t: 'Honest labels for ' }, { t: 'where I am today.', em: true }]} />
        </div>
        <HoverGroup className="sk-groups">
          {SKILL_GROUPS.map((g) => (
            <HoverItem key={g.title} id={g.title} className="sk-group"><Reveal>
              <h3>{g.title}</h3>
              <ul>
                {g.items.map(([name, level]) => (
                  <li key={name}>
                    <span>{name}</span><em>{level}</em>
                  </li>
                ))}
              </ul>
            </Reveal></HoverItem>
          ))}
        </HoverGroup>
      </div>
    </section>
  );
}
