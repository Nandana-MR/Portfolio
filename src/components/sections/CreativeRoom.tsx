import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Reveal } from '../Reveal';
import { SplitText } from '../SplitText';
import { useReducedMotion } from '../../hooks/useMedia';
import { clamp } from '../../lib/utils';

type WorldId = 'crochet' | 'music' | 'cooking' | 'reading';

const WORLDS: { id: WorldId; title: string }[] = [
  { id: 'crochet', title: 'Crochet Studio' },
  { id: 'music', title: 'Music Room' },
  { id: 'cooking', title: 'Cooking Studio' },
  { id: 'reading', title: 'Reading Nook' },
];

type Point = [number, number];
type Stroke = { tool: 'pen' | 'eraser'; color: string; size: number; points: Point[] };
type Operation = Stroke | { clear: true };

const INKS = [
  { name: 'Soft white', value: '#F1F0F5' },
  { name: 'Ice blue', value: '#80CFF0' },
  { name: 'Steel blue', value: '#26384F' },
  { name: 'Midnight', value: '#0B1020' },
];
const BRUSHES = [{ name: 'Fine', value: 3 }, { name: 'Medium', value: 8 }, { name: 'Broad', value: 18 }];

function paint(ctx: CanvasRenderingContext2D, stroke: Stroke, width: number, height: number) {
  ctx.save();
  ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const points = stroke.points.map(([x, y]): Point => [x * width, y * height]);
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0][0], points[0][1], stroke.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (points.length > 1) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i++) {
      const mid: Point = [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
      ctx.quadraticCurveTo(points[i][0], points[i][1], mid[0], mid[1]);
    }
    ctx.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function DrawingStudio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const operations = useRef<Operation[]>([]);
  const redo = useRef<Operation[]>([]);
  const live = useRef<Stroke | null>(null);
  const [ink, setInk] = useState(INKS[1].value);
  const [brush, setBrush] = useState(BRUSHES[1].value);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [, bump] = useState(0);

  const redraw = useCallback(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.clientWidth, c.clientHeight);
    operations.current.forEach((op) => {
      if ('clear' in op) ctx.clearRect(0, 0, c.clientWidth, c.clientHeight);
      else paint(ctx, op, c.clientWidth, c.clientHeight);
    });
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      c.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(c);
    return () => observer.disconnect();
  }, [redraw]);

  const point = (e: { clientX: number; clientY: number }): Point => {
    const r = canvas.current!.getBoundingClientRect();
    return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)];
  };
  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    live.current = { tool, color: ink, size: tool === 'eraser' ? Math.max(brush * 1.8, 14) : brush, points: [point(e)] };
  };
  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = live.current;
    const c = canvas.current;
    if (!stroke || !c) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) stroke.points.push(point(ev));
    redraw();
    paint(c.getContext('2d')!, stroke, c.clientWidth, c.clientHeight);
  };
  const end = () => {
    if (!live.current) return;
    operations.current.push(live.current);
    live.current = null;
    redo.current = [];
    redraw();
    bump((n) => n + 1);
  };
  const undo = () => {
    const op = operations.current.pop();
    if (!op) return;
    redo.current.push(op);
    redraw();
    bump((n) => n + 1);
  };
  const again = () => {
    const op = redo.current.pop();
    if (!op) return;
    operations.current.push(op);
    redraw();
    bump((n) => n + 1);
  };
  const clear = () => {
    if (!operations.current.length) return;
    operations.current.push({ clear: true });
    redo.current = [];
    redraw();
    bump((n) => n + 1);
  };
  const save = () => {
    const c = canvas.current;
    if (!c) return;
    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = '#F1F0F5';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c, 0, 0);
    out.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'nandana-craft-studio.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };
  const keys = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) again();
      else undo();
    }
  };

  return (
    <div className="craft-workspace" onKeyDown={keys}>
      <div className="craft-board" data-cursor-state="draw">
        <canvas ref={canvas} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
          role="img" aria-label="Interactive craft canvas" tabIndex={0} />
      </div>
      <div className="craft-tools" role="toolbar" aria-label="Craft drawing tools">
        <div className="craft-tool-group" aria-label="Ink colour">
          {INKS.map((color) => (
            <button key={color.value} type="button" className={`craft-swatch${tool === 'pen' && ink === color.value ? ' is-on' : ''}`}
              style={{ background: color.value }} aria-label={color.name} aria-pressed={tool === 'pen' && ink === color.value}
              onClick={() => { setInk(color.value); setTool('pen'); }} />
          ))}
        </div>
        <div className="craft-tool-group" aria-label="Brush size">
          {BRUSHES.map((b) => (
            <button key={b.value} type="button" className={`craft-brush${brush === b.value ? ' is-on' : ''}`}
              aria-label={`${b.name} brush`} aria-pressed={brush === b.value} onClick={() => setBrush(b.value)}>
              <i style={{ width: b.value + 4, height: b.value + 4 }} />
            </button>
          ))}
        </div>
        <div className="craft-tool-group">
          <button type="button" className={`room-button${tool === 'eraser' ? ' is-on' : ''}`} aria-pressed={tool === 'eraser'}
            onClick={() => setTool(tool === 'eraser' ? 'pen' : 'eraser')}>Eraser</button>
          <button type="button" className="room-button" onClick={undo} disabled={!operations.current.length}>Undo</button>
          <button type="button" className="room-button" onClick={again} disabled={!redo.current.length}>Redo</button>
          <button type="button" className="room-button" onClick={clear} disabled={!operations.current.length}>Clear</button>
          <button type="button" className="room-button room-button-primary" onClick={save}>Save drawing</button>
        </div>
      </div>
    </div>
  );
}

function CrochetStudio() {
  return (
    <div className="session-layout">
      <div className="session-copy">
        <h2>Crochet Studio</h2>
        <p>Yarn, colour and a little room to experiment.</p>
        <div className="yarn-line-art" aria-hidden="true"><i /><i /><i /></div>
      </div>
      <DrawingStudio />
    </div>
  );
}

const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
const MODES = [
  { id: 'calm', label: 'Calm', base: 174.61 },
  { id: 'focus', label: 'Focus', base: 220 },
  { id: 'bright', label: 'Bright', base: 261.63 },
];

function MusicRoom() {
  const reduced = useReducedMotion();
  const audio = useRef<AudioContext | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [mode, setMode] = useState(MODES[0]);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => { void audio.current?.close(); }, []);
  const context = () => {
    const ac = audio.current ?? (audio.current = new AudioContext());
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  };
  const playNote = (frequency: number, index: number) => {
    const ac = context();
    const oscillator = ac.createOscillator();
    const gain = ac.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(.12, ac.currentTime + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + .8);
    oscillator.connect(gain).connect(ac.destination);
    oscillator.start();
    oscillator.stop(ac.currentTime + .85);
    setActive(index);
    window.setTimeout(() => setActive(null), reduced ? 0 : 420);
  };
  const toggleSoundscape = () => {
    if (playing) {
      void audio.current?.close();
      audio.current = null;
      setPlaying(false);
      return;
    }
    const ac = context();
    [1, 1.25, 1.5].forEach((ratio, i) => {
      const oscillator = ac.createOscillator();
      const gain = ac.createGain();
      oscillator.type = i === 1 ? 'triangle' : 'sine';
      oscillator.frequency.value = mode.base * ratio;
      gain.gain.setValueAtTime(.0001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(.035, ac.currentTime + .7);
      oscillator.connect(gain).connect(ac.destination);
      oscillator.start();
    });
    setPlaying(true);
  };

  return (
    <div className="session-layout music-layout">
      <div className="session-copy">
        <h2>Music Room</h2>
        <p>A room for rhythm, tone and quiet sound.</p>
      </div>
      <div className="music-room">
        <div className={`music-visual${playing ? ' is-playing' : ''}${active !== null ? ' is-note' : ''}`} aria-hidden="true">
          <div className="music-halo"><i /><i /><i /></div>
          <div className="sound-bars">
            {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
          </div>
          <div className="mic-stand"><span /><i /></div>
        </div>
        <div className="music-console">
          <div className="mode-picker" role="group" aria-label="Listening mood">
            {MODES.map((item) => (
              <button key={item.id} type="button" className={mode.id === item.id ? 'is-on' : ''} aria-pressed={mode.id === item.id}
                onClick={() => { if (playing) { void audio.current?.close(); audio.current = null; setPlaying(false); } setMode(item); }}>
                {item.label}
              </button>
            ))}
          </div>
          <button type="button" className="listen-button" aria-pressed={playing} onClick={toggleSoundscape}>
            <span>{playing ? 'Pause' : 'Play'} <b>{mode.label} soundscape</b></span><i aria-hidden="true">{playing ? '||' : '>'}</i>
          </button>
        </div>
        <div className="keyboard" role="group" aria-label="Playable keyboard">
          {NOTES.map((frequency, i) => (
            <button key={frequency} type="button" className={active === i ? 'is-active' : ''} onClick={() => playNote(frequency, i)}
              aria-label={`Play note ${i + 1}`}><span>{i + 1}</span></button>
          ))}
        </div>
      </div>
    </div>
  );
}

type IngredientId = 'tomato' | 'onion' | 'spice' | 'herbs';
const INGREDIENTS: { id: IngredientId; label: string; note: string }[] = [
  { id: 'tomato', label: 'Tomato', note: 'Bright and ripe' },
  { id: 'onion', label: 'Onion', note: 'Sweet and crisp' },
  { id: 'spice', label: 'Spice', note: 'Warm and earthy' },
  { id: 'herbs', label: 'Herbs', note: 'Fresh and fragrant' },
];

function IngredientArt({ id }: { id: IngredientId }) {
  if (id === 'tomato') return (
    <svg viewBox="0 0 120 100" role="img" aria-label="A red tomato">
      <defs><radialGradient id="tomato-red" cx="35%" cy="24%" r="75%"><stop offset="0" stopColor="#ff6a52" /><stop offset=".55" stopColor="#c72d32" /><stop offset="1" stopColor="#741c22" /></radialGradient></defs>
      <ellipse cx="60" cy="85" rx="34" ry="7" fill="#0B1020" opacity=".28" />
      <path d="M20 56c0-25 18-40 40-40s40 15 40 40c0 25-18 40-40 40S20 81 20 56Z" fill="url(#tomato-red)" />
      <path d="M60 19l-8-10 12 5 8-11 2 12 14-2-11 9 8 7-16-4-7 13-4-14-15 3 10-10-7-8Z" fill="#2f6b43" />
      <path d="M35 42c7-10 17-15 27-15" fill="none" stroke="#ffb6a8" strokeWidth="5" strokeLinecap="round" opacity=".55" />
    </svg>
  );
  if (id === 'onion') return (
    <svg viewBox="0 0 120 100" role="img" aria-label="A white onion">
      <defs><radialGradient id="onion-white" cx="32%" cy="22%" r="72%"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#e9e2d7" /><stop offset="1" stopColor="#b89faa" /></radialGradient></defs>
      <ellipse cx="60" cy="87" rx="30" ry="6" fill="#0B1020" opacity=".24" />
      <path d="M58 15c8 18 31 27 31 50 0 18-13 31-29 31S31 83 31 65c0-23 21-33 27-50Z" fill="url(#onion-white)" />
      <path d="M58 16c-1-8 4-13 11-15" fill="none" stroke="#8a756f" strokeWidth="4" strokeLinecap="round" />
      <path d="M43 65c4 13 14 20 24 20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </svg>
  );
  if (id === 'spice') return (
    <svg viewBox="0 0 120 100" role="img" aria-label="A bowl of warm spice">
      <ellipse cx="60" cy="86" rx="38" ry="7" fill="#0B1020" opacity=".25" />
      <path d="M22 45h76l-8 38H30Z" fill="#b66b3c" />
      <ellipse cx="60" cy="45" rx="38" ry="15" fill="#d18a54" />
      <ellipse cx="60" cy="43" rx="31" ry="10" fill="#7d3f29" />
      {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={36 + (i * 17) % 49} cy={39 + (i * 11) % 10} r={1.5 + i % 2} fill="#c77d45" />)}
    </svg>
  );
  return (
    <svg viewBox="0 0 120 100" role="img" aria-label="Fresh green herbs">
      <ellipse cx="60" cy="87" rx="37" ry="7" fill="#0B1020" opacity=".22" />
      <path d="M58 83C57 57 67 34 82 20" fill="none" stroke="#4f814b" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 83C56 58 43 37 27 25" fill="none" stroke="#4f814b" strokeWidth="4" strokeLinecap="round" />
      <path d="M49 53c-16-10-22-19-15-24 11-3 21 9 22 20M68 48c13-15 24-18 29-10-1 11-14 18-27 16M55 67c-15-5-24-3-24 5 7 8 18 5 25-2M67 66c14-7 24-4 26 4-6 9-18 7-26 1" fill="#6e9a61" />
    </svg>
  );
}

const DISHES = [
  { ids: ['tomato', 'onion', 'spice'], name: 'Velvet Tomato Bowl', note: 'Warm tomato, soft onion and a quiet trace of spice.' },
  { ids: ['tomato', 'herbs'], name: 'Garden Bright', note: 'A fresh tomato plate lifted by fragrant herbs.' },
  { ids: ['onion', 'spice'], name: 'Warm Spice Cloud', note: 'Sweet onion folded into a deep, earthy warmth.' },
];

function DishArt({ selected }: { selected: IngredientId[] }) {
  const tomato = selected.includes('tomato');
  const herbs = selected.includes('herbs');
  return (
    <svg viewBox="0 0 280 180" role="img" aria-label="A finished dish created from your ingredients">
      <defs><radialGradient id="dish-sauce" cx="45%" cy="35%" r="70%"><stop offset="0" stopColor={tomato ? '#e85743' : '#c89a68'} /><stop offset="1" stopColor={tomato ? '#8d2026' : '#6f4a39'} /></radialGradient></defs>
      <ellipse cx="140" cy="150" rx="94" ry="18" fill="#0B1020" opacity=".42" />
      <ellipse cx="140" cy="93" rx="108" ry="61" fill="#F1F0F5" />
      <ellipse cx="140" cy="93" rx="89" ry="47" fill="#d9d8d8" />
      <ellipse cx="140" cy="93" rx="72" ry="36" fill="url(#dish-sauce)" />
      {tomato && <><circle cx="112" cy="82" r="17" fill="#be2f33" /><circle cx="155" cy="104" r="13" fill="#d84738" /></>}
      {selected.includes('onion') && <><circle cx="132" cy="104" r="13" fill="#eee6dc" /><circle cx="169" cy="80" r="10" fill="#e8ded2" /></>}
      {selected.includes('spice') && <circle cx="103" cy="111" r="9" fill="#8a4a30" />}
      {herbs && <><path d="M130 82c18-18 31-16 34-8-10 11-21 14-34 8Z" fill="#4f814b" /><path d="M169 106c15-14 26-12 29-4-9 8-18 11-29 4Z" fill="#6e9a61" /></>}
      <path d="M70 76c28-34 113-43 150-5" fill="none" stroke="#fff" strokeWidth="4" opacity=".45" />
    </svg>
  );
}

function CookingStudio() {
  const [selected, setSelected] = useState<IngredientId[]>([]);
  const [cooking, setCooking] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const add = (id: IngredientId) => {
    setSelected((items) => items.includes(id) ? items : [...items, id]);
    setRevealed(false);
  };
  const remove = (id: IngredientId) => {
    setSelected((items) => items.filter((item) => item !== id));
    setRevealed(false);
  };
  const cook = () => {
    if (!selected.length || cooking) return;
    setCooking(true);
    setRevealed(false);
    timer.current = window.setTimeout(() => { setCooking(false); setRevealed(true); }, 1400);
  };
  const dish = DISHES.find((item) => item.ids.every((id) => selected.includes(id as IngredientId))) ?? {
    name: selected.length ? 'A Little Imagination' : 'An Empty Pan',
    note: selected.length ? 'The ingredients have become something entirely their own.' : 'Add an ingredient to begin.',
  };

  return (
    <div className="session-layout cooking-layout">
      <div className="session-copy">
        <h2>Cooking Studio</h2>
        <p>A tiny kitchen for playful combinations.</p>
      </div>
      <div className={`kitchen-studio${cooking ? ' is-cooking' : ''}`}>
        <div className="ingredient-tray" aria-label="Natural ingredient tray">
          {INGREDIENTS.map((item) => (
            <button key={item.id} type="button" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', item.id)}
              className={`ingredient ingredient-${item.id}${selected.includes(item.id) ? ' is-added' : ''}`}
              aria-pressed={selected.includes(item.id)} onClick={() => selected.includes(item.id) ? remove(item.id) : add(item.id)}>
              <span className="ingredient-art"><IngredientArt id={item.id} /></span>
              <span><b>{item.label}</b></span>
              <i aria-hidden="true">{selected.includes(item.id) ? 'Added' : '+'}</i>
            </button>
          ))}
        </div>
        <div className="kitchen-counter">
          <div className="kitchen-backsplash" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
          <div className="kitchen-shelf" aria-hidden="true"><span /><span /><span /></div>
          <div className="pan-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/plain') as IngredientId;
            if (INGREDIENTS.some((item) => item.id === id)) add(id);
          }} aria-label="Cooking pan drop zone">
            <div className="pan-shadow" aria-hidden="true" />
            <div className="pan-handle" aria-hidden="true" />
            <div className="pan-rim" aria-hidden="true" />
            <div className="pan-inside" aria-hidden="true">
              {selected.map((id, i) => (
                <motion.span key={id} className={`pan-ingredient pan-${id}`} initial={{ y: -90, x: i % 2 ? 24 : -24, opacity: 0, rotate: -18 }}
                  animate={{ y: 0, x: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 14, delay: i * .08 }}>
                  <IngredientArt id={id} />
                </motion.span>
              ))}
            </div>
            <div className="steam" aria-hidden="true"><i /><i /><i /></div>
            <div className="sizzle" aria-hidden="true"><i /><i /><i /><i /></div>
          </div>
          <div className="counter-controls">
            <button type="button" className="room-button room-button-primary" disabled={!selected.length || cooking} onClick={cook}>
              {cooking ? 'Cooking...' : 'Cook'}
            </button>
            <button type="button" className="recipe-reset" disabled={!selected.length} onClick={() => { setSelected([]); setRevealed(false); }}>Clear</button>
          </div>
          <AnimatePresence>
            {revealed && (
              <motion.div className="dish-reveal" role="status" initial={{ opacity: 0, y: 28, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>
                <div className="dish-art"><DishArt selected={selected} /></div>
                <div><h3>{dish.name}</h3><p>{dish.note}</p></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

const NOTES_PAGES = [
  { label: 'Questions', title: 'Questions worth keeping', text: 'What is the most interesting part of this idea? What would I test first?' },
  { label: 'Ideas', title: 'Ideas to revisit', text: 'A place for half-formed thoughts, unexpected connections and possible experiments.' },
  { label: 'Reflection', title: 'A page for reflection', text: 'Learning feels better when I make room to notice what changed along the way.' },
];

function ReadingNook() {
  const reduced = useReducedMotion();
  const [page, setPage] = useState(0);
  const note = NOTES_PAGES[page];
  return (
    <div className="session-layout reading-layout">
      <div className="session-copy">
        <h2>Reading Nook</h2>
        <p>Notes, questions and ideas worth keeping.</p>
      </div>
      <div className="reading-stage">
        <div className="shelf" aria-label="Reading note shelf">
          {NOTES_PAGES.map((item, i) => (
            <button key={item.label} type="button" className={page === i ? 'is-on' : ''} onClick={() => setPage(i)} aria-pressed={page === i}>
              <span>{String(i + 1).padStart(2, '0')}</span>{item.label}
            </button>
          ))}
        </div>
        <motion.button type="button" className="reading-page" onClick={() => setPage((n) => (n + 1) % NOTES_PAGES.length)}
          key={page} initial={{ opacity: 0, rotateY: reduced ? 0 : -20 }} animate={{ opacity: 1, rotateY: 0 }}
          transition={{ duration: reduced ? 0 : .55 }} aria-label="Turn to the next reading note">
          <span>Reading note / {String(page + 1).padStart(2, '0')}</span>
          <h3>{note.title}</h3>
          <p>{note.text}</p>
          <b>Turn page &rarr;</b>
        </motion.button>
      </div>
    </div>
  );
}

function Session({ id }: { id: WorldId }) {
  if (id === 'crochet') return <CrochetStudio />;
  if (id === 'music') return <MusicRoom />;
  if (id === 'cooking') return <CookingStudio />;
  return <ReadingNook />;
}

export function CreativeRoom() {
  const [active, setActive] = useState<WorldId | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const world = WORLDS.find((item) => item.id === active);
  const next = active ? WORLDS[(WORLDS.findIndex((item) => item.id === active) + 1) % WORLDS.length] : null;

  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    back.current?.focus();
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setActive(null); };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', escape);
    };
  }, [active]);

  return (
    <>
      <section id="beyond" aria-labelledby="roomH">
        <div className="wrap">
          <div className="sec-head">
            <Reveal as="p" className="eyebrow">Beyond code</Reveal>
            <SplitText id="roomH" segs={[{ t: 'Curiosity, ' }, { t: 'in Other Forms.', em: true }]} />
            <Reveal as="p" className="lede">Four personal worlds for making, listening, cooking and reading.</Reveal>
          </div>
          <div className="room-museum">
            <div className="museum-axis" aria-hidden="true"><span>Curiosity</span><i /></div>
            <div className="atlas-stage">
              <div className="atlas-core" aria-hidden="true"><span>Explore</span><strong>My creative<br />other forms.</strong><i /></div>
              {WORLDS.map((item) => (
                <motion.button key={item.id} type="button" className={`world-node world-node-${item.id}`} onClick={() => setActive(item.id)}
                  data-cursor-label="Enter" data-cursor-state="card"
                  initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .25 }}
                  transition={{ duration: .65 }}>
                  <span className="world-portal" aria-hidden="true"><i /><i /><i /></span>
                  <strong>{item.title}</strong>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </section>
      {createPortal(
        <AnimatePresence>
          {active && world && (
            <motion.div className="room-session" role="dialog" aria-modal="true" aria-labelledby="session-title"
              data-lenis-prevent initial={{ clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)' }}
              exit={{ clipPath: 'inset(100% 0 0 0)' }} transition={{ duration: .75, ease: [0.77, 0, 0.18, 1] }}>
              <div className="session-topbar">
                <button ref={back} type="button" className="session-back" onClick={() => setActive(null)}><span aria-hidden="true">&larr;</span> Curiosity</button>
                <p id="session-title">{world.title}</p>
                {next && <button type="button" className="session-next" onClick={() => setActive(next.id)}>Next world <span aria-hidden="true">&rarr;</span></button>}
              </div>
              <motion.div key={active} className="session-body" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25, duration: .55 }}>
                <Session id={active} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
