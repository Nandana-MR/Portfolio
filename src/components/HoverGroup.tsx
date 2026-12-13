import { createContext, useContext, useId, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useReducedMotion } from '../hooks/useMedia';

interface Ctx { active: string | null; set: (id: string | null) => void; gid: string; reduced: boolean }
const HoverCtx = createContext<Ctx | null>(null);

/**
 * Animated card-background hover. Wrap a set of cards in <HoverGroup> and each in <HoverItem id="...">:
 * one soft highlight glides between whichever card the pointer (or keyboard focus) is on, with a spring,
 * and fades out when you leave the group.
 */
export function HoverGroup({ as = 'div', className, children, style }: { as?: ElementType; className?: string; children: ReactNode; style?: CSSProperties }) {
  const Tag = as;
  const gid = useId();
  const reduced = useReducedMotion();
  const [active, set] = useState<string | null>(null);
  return (
    <HoverCtx.Provider value={{ active, set, gid, reduced }}>
      <LayoutGroup id={gid}>
        <Tag className={className} style={style} onPointerLeave={() => set(null)}>{children}</Tag>
      </LayoutGroup>
    </HoverCtx.Provider>
  );
}

export function HoverItem({ id, as = 'div', className = '', children }: { id: string; as?: ElementType; className?: string; children: ReactNode }) {
  const c = useContext(HoverCtx);
  const Tag = as;
  if (!c) return <Tag className={className}>{children}</Tag>;
  return (
    <Tag className={`hv ${className}`} onPointerEnter={() => c.set(id)} onFocusCapture={() => c.set(id)} onBlurCapture={() => c.set(null)}>
      <AnimatePresence>
        {c.active === id && (
          <motion.span
            layoutId={`hv-${c.gid}`}
            className="hv-bg"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={c.reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34, mass: 0.9, opacity: { duration: 0.2 } }}
          />
        )}
      </AnimatePresence>
      <div className="hv-in">{children}</div>
    </Tag>
  );
}
