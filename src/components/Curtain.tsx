import { useEffect, useRef } from 'react';
import { setCurtain } from '../lib/scroll';

/** The title-card that wipes over the screen between chapters. Its text is filled in by jumpTo(). */
export function Curtain() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setCurtain(ref.current); return () => setCurtain(null); }, []);
  return (
    <div ref={ref} className="curtain" aria-hidden="true">
      <div className="curtain-in"><span className="curtain-num" /><span className="curtain-title" /></div>
    </div>
  );
}
