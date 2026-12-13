import { useEffect, useRef } from 'react';

/**
 * Liquid Ether, in the portfolio palette: a small stable-fluids simulation (velocity + two dye fields) that reacts to the cursor,
 * drifts on its own when nobody is moving (autoDemo), bursts on click and fades with `persistence`.
 * Midnight Navy is the base, Ice Blue the flowing accent, Soft White the soft highlight.
 * It runs on a tiny grid on the CPU and is stretched smoothly over the canvas, so it stays cheap and needs no WebGL.
 */
interface Props {
  mouseForce?: number;
  persistence?: number;
  autoDemo?: boolean;
  autoSpeed?: number;
  autoIntensity?: number;
  clickBurst?: boolean;
  /** draw a single still frame instead of animating (reduced motion) */
  still?: boolean;
  className?: string;
}

const BASE: [number, number, number] = [8, 13, 24];
const GOLD: [number, number, number] = [121, 200, 240];
const CREAM: [number, number, number] = [240, 241, 247];

export function LiquidEther({ mouseForce = 20, persistence = 0.75, autoDemo = true, autoSpeed = 0.5, autoIntensity = 2.2, clickBurst = true, still = false, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = box.current, canvas = cv.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const NX = 72; // grid width; height follows the aspect ratio
    let NY = 40, W = NX + 2, H = NY + 2, SZ = W * H;
    let u = new Float32Array(SZ), v = new Float32Array(SZ), u0 = new Float32Array(SZ), v0 = new Float32Array(SZ);
    let dg = new Float32Array(SZ), dc = new Float32Array(SZ), dg0 = new Float32Array(SZ), dc0 = new Float32Array(SZ);
    let p = new Float32Array(SZ), div = new Float32Array(SZ);
    const off = document.createElement('canvas');
    const octx = off.getContext('2d');
    if (!octx) return;
    let img = octx.createImageData(NX, NY);

    const alloc = () => {
      W = NX + 2; H = NY + 2; SZ = W * H;
      [u, v, u0, v0, dg, dc, dg0, dc0, p, div] = Array.from({ length: 10 }, () => new Float32Array(SZ));
      off.width = NX; off.height = NY; img = octx.createImageData(NX, NY);
    };
    const resize = () => {
      const r = host.getBoundingClientRect();
      const res = 0.5;
      canvas.width = Math.max(2, Math.round(r.width * res)); canvas.height = Math.max(2, Math.round(r.height * res));
      const ny = Math.max(16, Math.round(NX * (r.height / Math.max(1, r.width))));
      if (ny !== NY) { NY = ny; alloc(); }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const I = (x: number, y: number) => x + y * W;
    const splat = (nx: number, ny: number, vx: number, vy: number, amt: number, rad: number, which: 0 | 1) => {
      const cx = nx * NX, cy = ny * NY, r2 = rad * rad;
      for (let y = Math.max(1, Math.floor(cy - rad)); y <= Math.min(NY, Math.ceil(cy + rad)); y++) {
        for (let x = Math.max(1, Math.floor(cx - rad)); x <= Math.min(NX, Math.ceil(cx + rad)); x++) {
          const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
          if (d2 > r2) continue;
          const f = 1 - d2 / r2, i = I(x, y);
          u[i] += vx * f; v[i] += vy * f;
          if (which === 0) dg[i] = Math.min(1.4, dg[i] + amt * f); else dc[i] = Math.min(1.4, dc[i] + amt * f);
        }
      }
    };
    const bnd = (b: number, x: Float32Array) => {
      for (let i = 1; i <= NX; i++) { x[I(i, 0)] = b === 2 ? -x[I(i, 1)] : x[I(i, 1)]; x[I(i, NY + 1)] = b === 2 ? -x[I(i, NY)] : x[I(i, NY)]; }
      for (let j = 1; j <= NY; j++) { x[I(0, j)] = b === 1 ? -x[I(1, j)] : x[I(1, j)]; x[I(NX + 1, j)] = b === 1 ? -x[I(NX, j)] : x[I(NX, j)]; }
    };
    const advect = (b: number, d: Float32Array, d0: Float32Array, uu: Float32Array, vv: Float32Array, dt: number) => {
      const dt0 = dt * NX;
      for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
        let x = i - dt0 * uu[I(i, j)], y = j - dt0 * vv[I(i, j)];
        x = Math.min(NX + 0.5, Math.max(0.5, x)); y = Math.min(NY + 0.5, Math.max(0.5, y));
        const i0 = Math.floor(x), j0 = Math.floor(y), s1 = x - i0, t1 = y - j0;
        d[I(i, j)] = (1 - s1) * ((1 - t1) * d0[I(i0, j0)] + t1 * d0[I(i0, j0 + 1)]) + s1 * ((1 - t1) * d0[I(i0 + 1, j0)] + t1 * d0[I(i0 + 1, j0 + 1)]);
      }
      bnd(b, d);
    };
    const project = () => {
      for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
        div[I(i, j)] = -0.5 * (u[I(i + 1, j)] - u[I(i - 1, j)] + v[I(i, j + 1)] - v[I(i, j - 1)]) / NX;
        p[I(i, j)] = 0;
      }
      bnd(0, div); bnd(0, p);
      for (let k = 0; k < 10; k++) {
        for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) p[I(i, j)] = (div[I(i, j)] + p[I(i - 1, j)] + p[I(i + 1, j)] + p[I(i, j - 1)] + p[I(i, j + 1)]) / 4;
        bnd(0, p);
      }
      for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
        u[I(i, j)] -= 0.5 * NX * (p[I(i + 1, j)] - p[I(i - 1, j)]);
        v[I(i, j)] -= 0.5 * NX * (p[I(i, j + 1)] - p[I(i, j - 1)]);
      }
      bnd(1, u); bnd(2, v);
    };
    const step = (dt: number) => {
      u0.set(u); v0.set(v);
      advect(1, u, u0, u0, v0, dt); advect(2, v, v0, u0, v0, dt);
      project();
      dg0.set(dg); dc0.set(dc);
      advect(0, dg, dg0, u, v, dt); advect(0, dc, dc0, u, v, dt);
      const keep = 0.9 + persistence * 0.09, damp = 0.985;
      for (let i = 0; i < SZ; i++) { dg[i] *= keep; dc[i] *= keep; u[i] *= damp; v[i] *= damp; }
    };
    const paint = () => {
      const d = img.data;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const k = I(i + 1, j + 1), g = Math.min(1, dg[k]), c = Math.min(1, dc[k]) * 0.55, o = (j * NX + i) * 4;
        d[o] = BASE[0] + (GOLD[0] - BASE[0]) * g + (CREAM[0] - BASE[0]) * c * (1 - g * 0.5);
        d[o + 1] = BASE[1] + (GOLD[1] - BASE[1]) * g + (CREAM[1] - BASE[1]) * c * (1 - g * 0.5);
        d[o + 2] = BASE[2] + (GOLD[2] - BASE[2]) * g + (CREAM[2] - BASE[2]) * c * (1 - g * 0.5);
        d[o + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
    };

    // pointer input (the loader sits on top of the page, so listen on the window)
    let lx = -1, ly = -1, lastInput = -99;
    const local = (e: PointerEvent) => { const r = host.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const; };
    const move = (e: PointerEvent) => {
      const [nx, ny] = local(e);
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
      if (lx >= 0) {
        const vx = (nx - lx) * mouseForce * 5, vy = (ny - ly) * mouseForce * 5;
        splat(nx, ny, vx, vy, 0.5, 4.5, 0);
        splat(nx, ny, 0, 0, 0.35, 3, 1);
      }
      lx = nx; ly = ny; lastInput = performance.now();
    };
    const burst = (e: PointerEvent) => {
      if (!clickBurst) return;
      const [nx, ny] = local(e);
      for (let a = 0; a < 8; a++) { const t = (a / 8) * 6.283; splat(nx, ny, Math.cos(t) * mouseForce * 0.5, Math.sin(t) * mouseForce * 0.5, 0.7, 5, a % 2 === 0 ? 0 : 1); }
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', burst, { passive: true });

    // autoDemo: a slow invisible hand draws loops while the visitor is still
    let t = 0, raf = 0, last = performance.now(), ax = 0.5, ay = 0.5;
    const auto = (dt: number) => {
      if (!autoDemo || performance.now() - lastInput < 1800) return;
      t += dt * autoSpeed;
      const nx = 0.5 + 0.32 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 3.1), ny = 0.5 + 0.28 * Math.cos(t * 0.9) + 0.08 * Math.sin(t * 2.3);
      const vx = (nx - ax) * 60 * autoIntensity, vy = (ny - ay) * 60 * autoIntensity;
      splat(nx, ny, vx, vy, 0.45, 5, 0);
      splat(nx, ny, 0, 0, 0.3, 3.5, 1);
      ax = nx; ay = ny;
    };

    if (still) {
      for (let k = 0; k < 90; k++) { auto(0.05); step(0.05); }
      paint();
    } else {
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        auto(dt); step(Math.max(dt, 0.016)); paint();
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', burst);
    };
  }, [mouseForce, persistence, autoDemo, autoSpeed, autoIntensity, clickBurst, still]);

  return (
    <div ref={box} className={`liquid-ether ${className}`} aria-hidden="true">
      <canvas ref={cv} className="liquid-ether__canvas" />
    </div>
  );
}
