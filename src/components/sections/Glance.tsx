import { GLANCE } from '../../data/content';
import { CountUp } from '../CountUp';
import { Reveal } from '../Reveal';

export function Glance() {
  return (
    <div className="glance" aria-label="At a glance">
      <Reveal as="ul" className="gl">
        {GLANCE.map((g) => (<li key={g.label}><b><CountUp to={g.n} /></b><span>{g.label}</span></li>))}
      </Reveal>
    </div>
  );
}
