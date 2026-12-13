import { clamp } from './utils';

/**
 * The robot's face screen. Eyes, lids, brows-by-lid-slope, mouth and blush are drawn on a 2D canvas that the 3D model
 * uses as the glowing display. Every expression is just a set of numbers that ease toward a target, so moods blend smoothly.
 */
export type Mood = 'neutral' | 'happy' | 'curious' | 'excited' | 'shy' | 'thinking' | 'sleepy' | 'surprised' | 'sad' | 'wave' | 'playful';

export interface Face {
  open: number;   // eyelid opening 0..1
  happy: number;  // 0..1 crossfade from round eyes to smiling arcs
  sad: number;    // 0..1 slanted lids, outer corners lowered
  lid: number;    // 0..1 upper lid drooping over the eye
  wide: number;   // eye size multiplier
  mouth: number;  // -1 frown .. 1 smile
  o: number;      // 0..1 round "oh" mouth
  blush: number;  // 0..1
  spark: number;  // 0..1 little stars beside the eyes
  lx: number;     // eye look offset -1..1
  ly: number;
}

export const NEUTRAL: Face = { open: 1, happy: 0, sad: 0, lid: 0, wide: 1, mouth: 0.25, o: 0, blush: 0, spark: 0, lx: 0, ly: 0 };

export interface MoodDef { face: Partial<Face>; tilt: number; bounce: number; look?: [number, number] }

export const MOODS: Record<Mood, MoodDef> = {
  neutral:   { face: {}, tilt: 0, bounce: 0 },
  happy:     { face: { happy: 1, mouth: 0.85, blush: 0.25 }, tilt: 0.04, bounce: 0 },
  curious:   { face: { wide: 1.28, mouth: 0.05, open: 1 }, tilt: 0.22, bounce: 0 },
  excited:   { face: { happy: 0.8, wide: 1.2, mouth: 1, blush: 0.5, spark: 1 }, tilt: 0, bounce: 1 },
  shy:       { face: { open: 0.85, happy: 0.35, blush: 1, mouth: 0.3 }, tilt: 0.12, bounce: 0, look: [-0.9, 0.55] },
  thinking:  { face: { lid: 0.28, mouth: -0.05, wide: 0.95 }, tilt: -0.14, bounce: 0, look: [0.75, -0.75] },
  sleepy:    { face: { open: 0.4, lid: 0.55, mouth: 0.05, wide: 0.95 }, tilt: 0.1, bounce: 0 },
  surprised: { face: { wide: 1.5, o: 1, mouth: 0, open: 1 }, tilt: 0, bounce: 0 },
  sad:       { face: { sad: 1, lid: 0.3, mouth: -0.8, wide: 0.95 }, tilt: -0.08, bounce: 0, look: [0, 0.5] },
  playful:   { face: { happy: 1, mouth: 1, wide: 1.1, blush: 0.55, spark: 0.7 }, tilt: 0.3, bounce: 0, look: [0.6, -0.25] },
  wave:      { face: { happy: 0.95, mouth: 0.9, blush: 0.3, spark: 0.4 }, tilt: 0.06, bounce: 0 },
};

export const FACE_W = 512;
export const FACE_H = 328;
const GOLD = '#80CFF0';
const CREAM = '#F1F0F5';

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

export function drawFace(ctx: CanvasRenderingContext2D, f: Face, blink: number, t: number) {
  const W = FACE_W, H = FACE_H;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H); // black adds nothing when the texture is blended additively, so only the glow shows
  const cy = H * 0.45 + f.ly * 12;
  const rx = 36 * f.wide;
  const baseRy = 48 * f.wide;
  const op = clamp(f.open * blink, 0.05, 1);
  const ry = baseRy * op;

  for (const side of [-1, 1]) {
    const cx = W / 2 + side * 150 + f.lx * 22;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 12;

    // round eye
    ctx.globalAlpha = 1 - f.happy;
    if (ctx.globalAlpha > 0.01) {
      const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.35, 2, cx, cy, Math.max(rx, ry) * 1.15);
      g.addColorStop(0, CREAM);
      g.addColorStop(0.45, GOLD);
      g.addColorStop(1, '#80CFF0');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // lids are black shapes clipped to the eye
      if (f.lid > 0.01 || f.sad > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 1, ry + 1, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#000';
        if (f.lid > 0.01) ctx.fillRect(cx - rx - 3, cy - ry - 3, rx * 2 + 6, ry * 2 * f.lid + 3);
        if (f.sad > 0.01) {
          const outer = cx + side * rx;
          ctx.beginPath();
          ctx.moveTo(outer + side * 3, cy - ry - 3);
          ctx.lineTo(cx - side * rx - side * 3, cy - ry - 3);
          ctx.lineTo(outer + side * 3, cy - ry + ry * 1.5 * f.sad);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.shadowColor = GOLD;
        ctx.shadowBlur = 12;
      }
    }

    // smiling arc
    ctx.globalAlpha = f.happy * clamp(blink * 1.2, 0.15, 1);
    if (ctx.globalAlpha > 0.01) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 18, rx * 0.95, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }

    // sparkles beside the eyes
    if (f.spark > 0.02) {
      ctx.globalAlpha = f.spark * (0.55 + 0.45 * Math.sin(t * 9 + side));
      ctx.fillStyle = CREAM;
      star(ctx, cx + side * (rx + 26), cy - ry - 10, 11);
    }
  }

  // blush
  if (f.blush > 0.02) {
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 0.28 * f.blush;
    ctx.fillStyle = GOLD;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(W / 2 + side * 205, H * 0.66, 26, 13, 0, 0, Math.PI * 2); ctx.fill(); }
  }

  // mouth
  ctx.shadowBlur = 8;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  const my = H * 0.77;
  if (f.o > 0.05) {
    ctx.globalAlpha = f.o;
    ctx.beginPath();
    ctx.ellipse(W / 2, my + 4, 9 + 8 * f.o, 11 + 9 * f.o, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (Math.abs(f.mouth) > 0.04) {
    ctx.globalAlpha = clamp(Math.abs(f.mouth) * 2.2, 0, 1) * (1 - f.o);
    ctx.beginPath();
    ctx.moveTo(W / 2 - 26, my);
    ctx.quadraticCurveTo(W / 2, my + f.mouth * 34, W / 2 + 26, my);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}
