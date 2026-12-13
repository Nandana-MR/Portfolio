import { useId, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '../hooks/useMedia';

/** "Show more" toggle with an animated height. Button and panel are linked for assistive tech. */
export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div className="disc">
      <button className="tg" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className="tg-sign" aria-hidden="true">{open ? '−' : '+'}</span>{label}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} className="disc-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.5, ease: [0.77, 0, 0.18, 1] }} style={{ overflow: 'hidden' }}>
            <div className="disc-in">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Chips({ items }: { items: string[] }) {
  return <ul className="chips">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
}
