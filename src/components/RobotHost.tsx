import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Robot as FlatRobot } from './Robot';
import { hasWebGL } from '../lib/utils';
import { useReducedMotion } from '../hooks/useMedia';

// three.js loads in its own chunk after first paint, so the page text appears immediately
const RobotScene = lazy(() => import('./scene/RobotScene'));

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * Shows the real 3D robot. Without WebGL, or when the visitor prefers reduced motion, or if 3D fails to start,
 * a still, lightweight picture of the robot takes its place so nothing is ever blank and nothing blocks the page.
 */
export function RobotHost({ variant, ready, hero }: { variant: 'hero' | 'contact'; ready: boolean; hero?: React.RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion();
  const [ok, setOk] = useState(false);
  useEffect(() => { setOk(hasWebGL()); }, []);
  const fallback = variant === 'hero' && hero ? <FlatRobot ready={ready} hero={hero} /> : null;
  if (!ok || reduced) return <>{fallback}</>;
  return (
    <Boundary fallback={fallback}>
      <Suspense fallback={null}>
        <RobotScene variant={variant} ready={ready} />
      </Suspense>
    </Boundary>
  );
}
