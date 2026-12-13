import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useMedia';
import { clamp, lerp } from '../lib/utils';

/**
 * The hero companion: a small clay-style robot drawn in SVG (no WebGL, so it is light and always works).
 * It looks and leans toward the cursor, blinks, looks around when you stop moving, waves when you arrive at the top of the page,
 * waddles toward the cursor and hops when clicked. With reduced motion it stays as a still figure.
 */
interface Props { ready: boolean; hero: React.RefObject<HTMLElement | null> }

export function Robot({ ready, hero }: Props) {
  const reduced = useReducedMotion();
  const svg = useRef<SVGSVGElement>(null);
  const api = useRef<{ hop: () => void; wave: () => void }>({ hop() {}, wave() {} });

  useEffect(() => {
    const root = svg.current;
    if (!root || reduced) return;
    const q = (s: string) => root.querySelector<SVGGElement>(s)!;
    const el = { all: q('.r-all'), shadow: q('.r-shadow'), head: q('.r-head'), eyes: q('.r-eyes'), eyeL: q('.r-eye-l'), eyeR: q('.r-eye-r'), armR: q('.r-arm-r'), armL: q('.r-arm-l'), legL: q('.r-leg-l'), legR: q('.r-leg-r'), ant: q('.r-ant'), bulb: q('.r-bulb') };

    const s = {
      px: -1, py: -1, lastMove: -1e9, lookX: 0, lookY: 0, wanderX: 0, wanderY: 0, nextWander: 0,
      x: 0, vel: 0, phase: 0, waveT: -1, arm: 8,
      hopT: -1, nextBlink: 2200, blinkT: -1, t: 0, pointerHere: false,
    };
    let raf = 0, last = performance.now();

    api.current.hop = () => { if (s.hopT < 0) s.hopT = 0; };
    api.current.wave = () => { s.waveT = 0; };

    const onMove = (e: PointerEvent) => { s.px = e.clientX; s.py = e.clientY; s.lastMove = performance.now(); };
    window.addEventListener('pointermove', onMove, { passive: true });

    // waving: on first arrival (after the loader), when the pointer first enters the hero, and when you scroll back up to the top
    let away = false;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > window.innerHeight * 0.9) away = true;
      else if (away && y < 60) { away = false; s.waveT = 0; }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const heroEl = hero.current;
    const enter = () => { if (!s.pointerHere) { s.pointerHere = true; s.waveT = 0; } };
    const leave = () => { s.pointerHere = false; };
    heroEl?.addEventListener('pointerenter', enter);
    heroEl?.addEventListener('pointerleave', leave);

    const set = (n: Element, v: string) => n.setAttribute('transform', v);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (window.scrollY > window.innerHeight * 1.2) return; // hero is covered, don't spend frames
      s.t += dt;
      const r = root.getBoundingClientRect();
      const k = r.width / 300; // px per svg unit
      const cx = r.left + 150 * k, hy = r.top + 150 * k;

      // where to look: the cursor while it's moving, otherwise wander
      const idle = now - s.lastMove > 3000;
      let tx: number, ty: number;
      if (idle) {
        if (now > s.nextWander) { s.wanderX = (Math.random() * 2 - 1) * 0.9; s.wanderY = (Math.random() * 2 - 1) * 0.5; s.nextWander = now + 1400 + Math.random() * 1800; }
        tx = s.wanderX; ty = s.wanderY;
      } else {
        tx = clamp((s.px - (cx + s.x * k)) / 420, -1, 1);
        ty = clamp((s.py - hy) / 320, -1, 1);
      }
      s.lookX = lerp(s.lookX, tx, 0.1);
      s.lookY = lerp(s.lookY, ty, 0.1);

      // walking: drift toward the cursor's side of the stage, a little at a time
      let target = 0;
      if (!idle && s.pointerHere) target = clamp(((s.px - cx) / k) * 0.55, -62, 62);
      const diff = target - s.x;
      const step = clamp(diff, -50 * dt, 50 * dt);
      s.x += Math.abs(diff) > 2 ? step : 0;
      s.vel = lerp(s.vel, Math.abs(step) / Math.max(dt, 0.001) / 50, 0.15);
      s.phase += s.vel * dt * 11;
      const walk = s.vel;

      // hop
      let hopY = 0, sx = 1, sy = 1;
      if (s.hopT >= 0) {
        s.hopT += dt / 0.75;
        const h = s.hopT;
        if (h < 0.16) { const a = h / 0.16; sx = 1 + 0.08 * a; sy = 1 - 0.1 * a; }
        else if (h < 0.84) { const a = (h - 0.16) / 0.68; hopY = -Math.sin(a * Math.PI) * 64; sx = 1 - 0.04 * Math.sin(a * Math.PI); sy = 1 + 0.07 * Math.sin(a * Math.PI); }
        else if (h < 1) { const a = (h - 0.84) / 0.16; sx = 1 + 0.08 * (1 - a); sy = 1 - 0.1 * (1 - a); }
        else s.hopT = -1;
      }
      const breathe = 1 + Math.sin(s.t * 2.2) * 0.008;
      const bob = -Math.abs(Math.sin(s.phase)) * 3 * walk;
      const rot = Math.sin(s.phase) * 4.5 * walk;
      set(el.all, `translate(${s.x.toFixed(2)} ${(hopY + bob).toFixed(2)}) rotate(${rot.toFixed(2)} 150 320) translate(150 320) scale(${(sx).toFixed(3)} ${(sy * breathe).toFixed(3)}) translate(-150 -320)`);
      set(el.shadow, `translate(${s.x.toFixed(2)} 0) translate(150 336) scale(${(1 - Math.min(1, -hopY / 64) * 0.35).toFixed(3)} 1) translate(-150 -336)`);

      // head and eyes
      set(el.head, `translate(${(s.lookX * 4).toFixed(2)} ${(s.lookY * 2.5).toFixed(2)}) rotate(${(s.lookX * 7).toFixed(2)} 150 178)`);
      set(el.eyes, `translate(${(s.lookX * 9).toFixed(2)} ${(s.lookY * 6).toFixed(2)})`);

      // blink
      if (s.blinkT < 0 && now > s.nextBlink) { s.blinkT = 0; s.nextBlink = now + 2400 + Math.random() * 3200; }
      let eyeY = 1;
      if (s.blinkT >= 0) { s.blinkT += dt / 0.17; eyeY = 1 - Math.sin(Math.min(1, s.blinkT) * Math.PI) * 0.92; if (s.blinkT >= 1) s.blinkT = -1; }
      if (s.hopT >= 0.16 && s.hopT < 0.84) eyeY = Math.min(eyeY, 0.55); // happy squint mid-hop
      set(el.eyeL, `translate(125 122) scale(1 ${eyeY.toFixed(3)}) translate(-125 -122)`);
      set(el.eyeR, `translate(175 122) scale(1 ${eyeY.toFixed(3)}) translate(-175 -122)`);

      // arms: right arm waves for ~2.4s, otherwise both swing gently when walking
      let armTarget = 8 + Math.sin(s.phase) * 14 * walk;
      const armL = 8 - Math.sin(s.phase) * 14 * walk;
      if (s.waveT >= 0) {
        s.waveT += dt;
        if (s.waveT < 2.4) armTarget = 148 + Math.sin(s.waveT * 11) * 15; else s.waveT = -1;
      }
      s.arm = lerp(s.arm, armTarget, s.waveT >= 0 ? 0.2 : 0.14);
      set(el.armR, `rotate(${(-s.arm).toFixed(2)} 217 214)`);
      set(el.armL, `rotate(${armL.toFixed(2)} 83 214)`);
      set(el.legL, `rotate(${(Math.sin(s.phase) * 22 * walk).toFixed(2)} 127 288)`);
      set(el.legR, `rotate(${(-Math.sin(s.phase) * 22 * walk).toFixed(2)} 173 288)`);

      // antenna sway and a pulsing bulb
      set(el.ant, `rotate(${(Math.sin(s.t * 1.7) * 6 - s.lookX * 4 - rot * 0.6).toFixed(2)} 150 70)`);
      el.bulb.style.opacity = String(0.55 + Math.sin(s.t * 3) * 0.25);
    };

    // first wave once the page is revealed
    const first = ready ? window.setTimeout(() => { s.waveT = 0; }, 900) : 0;
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); window.clearTimeout(first);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll);
      heroEl?.removeEventListener('pointerenter', enter); heroEl?.removeEventListener('pointerleave', leave);
    };
  }, [reduced, ready, hero]);

  return (
    <div className="robot">
      <svg ref={svg} viewBox="0 0 300 360" role="img" aria-label="A friendly clay robot that follows your cursor, waves and hops when clicked" onClick={() => api.current.hop()}>
        <defs>
          <linearGradient id="rBody" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".5" stopColor="#EEF2F8" /><stop offset="1" stopColor="#C3CEDF" /></linearGradient>
          <linearGradient id="rLimb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F4F6FA" /><stop offset="1" stopColor="#C3CEDF" /></linearGradient>
          <linearGradient id="rHead" x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".55" stopColor="#F1F4F9" /><stop offset="1" stopColor="#D5DDEA" /></linearGradient>
          <linearGradient id="rScreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#05070D" /><stop offset="1" stopColor="#0B1020" /></linearGradient>
          <radialGradient id="rShine"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <radialGradient id="rGround"><stop offset="0" stopColor="#000" stopOpacity=".5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          <radialGradient id="rGlow"><stop offset="0" stopColor="#80CFF0" stopOpacity=".9" /><stop offset="1" stopColor="#80CFF0" stopOpacity="0" /></radialGradient>
        </defs>
        <g className="r-shadow"><ellipse cx="150" cy="336" rx="86" ry="14" fill="url(#rGround)" /></g>
        <g className="r-all">
          <g className="r-leg-l"><rect x="116" y="280" width="22" height="34" rx="11" fill="url(#rLimb)" /><ellipse cx="124" cy="318" rx="23" ry="11" fill="url(#rBody)" /></g>
          <g className="r-leg-r"><rect x="162" y="280" width="22" height="34" rx="11" fill="url(#rLimb)" /><ellipse cx="176" cy="318" rx="23" ry="11" fill="url(#rBody)" /></g>
          <g className="r-arm-l"><rect x="70" y="208" width="26" height="62" rx="13" fill="url(#rLimb)" /><circle cx="83" cy="272" r="14" fill="url(#rBody)" /></g>
          <rect x="98" y="188" width="104" height="104" rx="44" fill="url(#rBody)" />
          <ellipse cx="124" cy="212" rx="22" ry="9" transform="rotate(-24 124 212)" fill="url(#rShine)" />
          <circle cx="150" cy="244" r="21" fill="#0B1020" stroke="#80CFF0" strokeWidth="3" />
          <text x="150" y="252" textAnchor="middle" fontSize="23" fontStyle="italic" fontWeight="600" fill="#80CFF0" fontFamily="Fraunces, Georgia, serif">N</text>
          <g className="r-arm-r"><rect x="204" y="208" width="26" height="62" rx="13" fill="url(#rLimb)" /><circle cx="217" cy="272" r="14" fill="url(#rBody)" /></g>
          <rect x="136" y="176" width="28" height="20" rx="8" fill="#26384F" />
          <g className="r-ant"><rect x="147.5" y="44" width="5" height="28" rx="2.5" fill="#80CFF0" /><g className="r-bulb"><circle cx="150" cy="40" r="17" fill="url(#rGlow)" /></g><circle cx="150" cy="40" r="9" fill="#80CFF0" /></g>
          <g className="r-head">
            <circle cx="74" cy="126" r="13" fill="url(#rBody)" /><circle cx="226" cy="126" r="13" fill="url(#rBody)" />
            <rect x="78" y="68" width="144" height="116" rx="52" fill="url(#rHead)" />
            <ellipse cx="114" cy="86" rx="26" ry="9" transform="rotate(-18 114 86)" fill="url(#rShine)" />
            <rect x="94" y="90" width="112" height="72" rx="32" fill="url(#rScreen)" />
            <circle cx="108" cy="148" r="6" fill="#80CFF0" opacity=".55" /><circle cx="192" cy="148" r="6" fill="#80CFF0" opacity=".55" />
            <g className="r-eyes">
              <g className="r-eye-l"><ellipse cx="125" cy="122" rx="16" ry="19" fill="#80CFF0" opacity=".2" /><ellipse cx="125" cy="122" rx="10" ry="13" fill="#80CFF0" /><circle cx="121.5" cy="117" r="3.2" fill="#fff" /></g>
              <g className="r-eye-r"><ellipse cx="175" cy="122" rx="16" ry="19" fill="#80CFF0" opacity=".2" /><ellipse cx="175" cy="122" rx="10" ry="13" fill="#80CFF0" /><circle cx="171.5" cy="117" r="3.2" fill="#fff" /></g>
            </g>
            <path d="M139 147 Q150 155 161 147" fill="none" stroke="#80CFF0" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      </svg>
      <button type="button" className="sr" onClick={() => api.current.hop()}>Make the robot hop</button>
    </div>
  );
}
