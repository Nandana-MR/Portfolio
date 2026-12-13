import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MOODS, NEUTRAL, FACE_W, FACE_H, drawFace, type Face, type Mood } from '../../lib/robotFace';
import { clamp, lerp } from '../../lib/utils';
import { useIsMobile } from '../../hooks/useMedia';

/**
 * The signature character: a small white ceramic robot with a glossy black face screen, built from real 3D geometry
 * (ellipsoid body and head, capsule limbs) with physical materials, studio lighting, an environment for reflections and soft shadows.
 * The face is a canvas texture, so its eyes can change shape: happy, curious, excited, shy, thinking, sleepy, surprised, sad, waving.
 */
interface Props { variant: 'hero' | 'contact'; ready: boolean }

const PAL = { cream: '#F1F0F5', gold: '#80CFF0', ocean: '#0B1020', deep: '#0B1020', white: '#F7F8FB' };
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Reflections: a small procedural "photo studio" environment, so the glossy parts have something to reflect. */
function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.8;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
}

function Rig({ variant, ready }: Props) {
  const { gl } = useThree();
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const blob = useRef<THREE.Mesh>(null);
  const mobile = useIsMobile();

  // ---- materials and textures (created once, disposed on unmount)
  const kit = useMemo(() => {
    const white = new THREE.MeshPhysicalMaterial({ color: PAL.white, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.14 });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#04070d', roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 });
    const glow = new THREE.MeshStandardMaterial({ color: PAL.cream, emissive: PAL.gold, emissiveIntensity: 0.35, roughness: 0.3, toneMapped: false });
    const joint = new THREE.MeshStandardMaterial({ color: PAL.deep, roughness: 0.55, metalness: 0.2 });
    const gold = new THREE.MeshStandardMaterial({ color: PAL.gold, emissive: PAL.gold, emissiveIntensity: 1.0, roughness: 0.4, toneMapped: false });
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = FACE_W; faceCanvas.height = FACE_H;
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    faceTex.anisotropy = 4;
    const face = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    // soft contact shadow under the feet
    const sc = document.createElement('canvas'); sc.width = sc.height = 128;
    const sg = sc.getContext('2d')!;
    const grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(8,13,24,.85)'); grad.addColorStop(0.55, 'rgba(8,13,24,.35)'); grad.addColorStop(1, 'rgba(8,13,24,0)');
    sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(sc);
    const shadow = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    // the screen: a dome-shaped patch that follows the glass ellipsoid, so the face wraps the curve
    const faceGeo = new THREE.PlaneGeometry(1.56, 1.0, 36, 22);
    const pos = faceGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const v = 1 - (x / 0.92) ** 2 - (y / 0.68) ** 2;
      pos.setZ(i, 0.52 * Math.sqrt(Math.max(0.03, v)) + 0.012);
    }
    faceGeo.computeVertexNormals();
    return { white, glass, glow, joint, gold, face, shadow, faceGeo, faceCanvas, faceTex, shadowTex, ctx: faceCanvas.getContext('2d')! };
  }, []);
  useEffect(() => () => {
    kit.white.dispose(); kit.glass.dispose(); kit.joint.dispose(); kit.glow.dispose(); kit.gold.dispose(); kit.face.dispose(); kit.shadow.dispose();
    kit.faceGeo.dispose(); kit.faceTex.dispose(); kit.shadowTex.dispose();
  }, [kit]);

  // ---- behaviour state (plain object: it changes every frame, React never needs to know)
  const st = useRef({
    t: 0, px: 0, py: 0, hasPointer: false, lastMove: -99, touch: false,
    face: { ...NEUTRAL } as Face, mood: 'happy' as Mood, base: 'happy' as Mood,
    forced: null as Mood | null, forcedUntil: 0, tilt: 0, bounce: 0,
    blinkAt: 2.2, blinkT: -1, wx: 0, wy: 0, nextWander: 1.5, wanderMood: null as Mood | null, wanderUntil: 0,
    x: 0, vx: 0, phase: 0, y: 0, vy: 0, squash: 0, hopTilt: 0,
    waveT: -1, wasNear: false, nearSince: 0, scrollY: 0, scrollAt: 0, lastSurprise: -99, goodbye: false,
    lastDraw: 0, clickIx: 0, started: false, sleeping: false, wakeUntil: 0,
  });

  const setForced = (mood: Mood, secs: number) => { const s = st.current; s.forced = mood; s.forcedUntil = s.t + secs; };
  const hop = () => { const s = st.current; if (s.y <= 0.001) s.vy = 5.4; };
  const wave = () => { const s = st.current; s.waveT = 0; };

  useEffect(() => {
    const s = st.current;
    const contact = variant === 'contact';
    const onMove = (e: PointerEvent) => {
      s.px = e.clientX; s.py = e.clientY; s.hasPointer = true; s.touch = e.pointerType === 'touch';
      if (s.sleeping) { s.sleeping = false; setForced('surprised', 0.8); }
      s.lastMove = s.t;
    };
    const onLeave = () => { setForced('sad', 1.2); s.hasPointer = false; };
    const onMood = (e: Event) => { const d = (e as CustomEvent<{ mood: Mood; secs?: number }>).detail; if (d?.mood) setForced(d.mood, d.secs ?? 2); };
    const onCheer = () => { hop(); setForced('excited', 2.2); };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    // look at interactive things: hovering a link or button makes the hero robot curious
    let lastLook = 0;
    const onOver = (e: PointerEvent) => {
      if (contact || s.touch || s.t - lastLook < 1.2) return;
      if ((e.target as Element | null)?.closest?.('a,button')) { lastLook = s.t; setForced(Math.random() < 0.35 ? 'playful' : 'curious', 0.9); }
    };
    document.addEventListener('pointerover', onOver);
    document.documentElement.addEventListener('pointerleave', onLeave);
    const onWave = () => wave();
    // the farewell robot in the contact section listens to the form; the hero robot ignores it
    if (contact) {
      window.addEventListener('robot:mood', onMood);
      window.addEventListener('robot:cheer', onCheer);
      window.addEventListener('robot:wave', onWave);
    }
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('robot:mood', onMood);
      window.removeEventListener('robot:cheer', onCheer);
      window.removeEventListener('robot:wave', onWave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  // greeting: wave hello as soon as the page is ready (hero) or when the contact scene appears (farewell)
  useEffect(() => {
    if (!ready) return;
    if (variant !== 'hero') return; // the contact robot waves when it scrolls into view instead
    const id = window.setTimeout(() => { wave(); }, 700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, variant]);

  useFrame((state, delta) => {
    const s = st.current;
    const dt = Math.min(0.05, delta);
    s.t += dt;
    // cinematic camera: dolly in as the hero scrolls away, with a gentle pointer parallax
    if (variant === 'hero') {
      const push = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1);
      const cam = state.camera;
      const px = s.hasPointer ? (s.px / window.innerWidth) * 2 - 1 : 0, py = s.hasPointer ? 1 - (s.py / window.innerHeight) * 2 : 0;
      const tz = lerp(9.2, 6.6, push), tx = px * 0.35, ty = lerp(1.95, 1.75, push) + py * 0.12;
      cam.position.x = lerp(cam.position.x, tx, 0.06);
      cam.position.y = lerp(cam.position.y, ty, 0.06);
      cam.position.z = lerp(cam.position.z, tz, 0.08);
      cam.lookAt(0, lerp(1.85, 1.7, push), 0);
    }
    const el = state.gl.domElement;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height * 0.36;
    const span = Math.max(Math.min(rect.width, 520), 280);
    const px = s.hasPointer ? s.px : cx, py = s.hasPointer ? s.py : cy; // before the first move, look straight at the visitor
    const dxRaw = px - cx, dyRaw = py - cy;
    const dx = clamp(dxRaw / span, -1, 1), dy = clamp(dyRaw / span, -1, 1);
    const dist = Math.hypot(dxRaw, dyRaw);
    const idle = s.t - s.lastMove > 3.2;

    // ---- scroll reactions (hero): look up as content rises over it, wave goodbye, startle on fast scrolls
    let scrollLook = 0;
    if (variant === 'hero') {
      const sy = window.scrollY, vh = window.innerHeight;
      const p = clamp(sy / vh, 0, 1.2);
      scrollLook = p;
      const speed = Math.abs(sy - s.scrollY) / Math.max(dt, 0.001);
      s.scrollY = sy;
      if (speed > 2600 && s.t - s.lastSurprise > 3) { s.lastSurprise = s.t; setForced('surprised', 0.8); }
      if (p > 0.5 && !s.goodbye) { s.goodbye = true; wave(); }
      if (p < 0.15) s.goodbye = false;
    }

    // ---- idle wandering: look around with a purpose (curious, thinking), then settle
    if (idle && s.t > s.nextWander) {
      s.wx = rand(-0.9, 0.9); s.wy = rand(-0.45, 0.45); s.nextWander = s.t + rand(1.7, 3.6);
      const r = Math.random();
      if (r < 0.22) { s.wanderMood = 'thinking'; s.wanderUntil = s.t + 1.6; }
      else if (r < 0.4) { s.wanderMood = 'curious'; s.wanderUntil = s.t + 1.4; }
    }
    if (s.t - s.lastMove > 20 && !s.sleeping && s.started) s.sleeping = true;

    // ---- proximity: lean in when the cursor comes close, look let down when it leaves quickly
    const near = !s.touch && s.hasPointer && dist < Math.max(rect.width * 0.55, 230);
    if (near && !s.wasNear) { s.wasNear = true; s.nearSince = s.t; }
    if (!near && s.wasNear) { s.wasNear = false; if (s.t - s.nearSince > 0.8) setForced('sad', 0.9); }

    // ---- choose the mood by priority
    let mood: Mood = 'happy';
    if (s.sleeping) mood = 'sleepy';
    else if (s.waveT >= 0) mood = 'wave';
    else if (s.forced && s.t < s.forcedUntil) mood = s.forced;
    else if (near) mood = 'curious';
    else if (s.wanderMood && s.t < s.wanderUntil) mood = s.wanderMood;
    else if (!idle) mood = 'happy';
    if (!s.started && s.t > 0.2) s.started = true;
    s.mood = mood;
    const def = MOODS[mood];

    // ---- ease the face toward the mood
    const target: Face = { ...NEUTRAL, ...def.face };
    const wantLook: [number, number] = def.look ?? (idle ? [s.wx, s.wy] : [dx, dy]);
    target.lx = wantLook[0]; target.ly = wantLook[1];
    const k = 1 - Math.exp(-dt * 9);
    const f = s.face;
    (Object.keys(target) as (keyof Face)[]).forEach((key) => { f[key] = lerp(f[key], target[key], key === 'lx' || key === 'ly' ? 1 - Math.exp(-dt * 14) : k); });

    // blink at natural, random intervals (slower and lazier when sleepy)
    if (s.blinkT < 0 && s.t > s.blinkAt) { s.blinkT = 0; s.blinkAt = s.t + (mood === 'sleepy' ? rand(1.2, 2.2) : rand(2.2, 5.2)); }
    let blink = 1;
    if (s.blinkT >= 0) {
      s.blinkT += dt / (mood === 'sleepy' ? 0.42 : 0.17);
      blink = 1 - Math.sin(Math.min(1, s.blinkT) * Math.PI);
      if (s.blinkT >= 1) s.blinkT = -1;
    }
    if (s.t - s.lastDraw > 1 / 24) {
      drawFace(kit.ctx, f, blink, s.t);
      kit.faceTex.needsUpdate = true;
      s.lastDraw = s.t;
    }

    // ---- body motion
    // walking: shuffle toward the cursor when it is off to one side
    const xTarget = variant === 'contact' ? 0 : idle ? (s.touch ? Math.sin(s.t * 0.35) * 0.9 : 0) : clamp(dx * 1.9, -1.7, 1.7);
    s.vx = lerp(s.vx, (xTarget - s.x) * 3.2, 0.2);
    s.x += s.vx * dt;
    const walk = clamp(Math.abs(s.vx) * 1.6, 0, 1);
    s.phase += dt * (4 + walk * 9);

    // hop physics with a little squash and stretch
    if (s.y > 0 || s.vy > 0) {
      s.vy -= 16 * dt; s.y += s.vy * dt;
      if (s.y <= 0) { s.y = 0; if (s.vy < -2) s.squash = 1; s.vy = 0; }
    }
    s.squash = Math.max(0, s.squash - dt * 5);
    const stretch = clamp(s.vy * 0.016, -0.06, 0.09) - s.squash * 0.09;
    const bounce = def.bounce ? Math.abs(Math.sin(s.t * 9)) * 0.08 : 0;
    const breathe = Math.sin(s.t * 1.8) * 0.012;

    const r = root.current, b = body.current, h = head.current;
    if (!r || !b || !h) return;
    r.position.set(s.x, s.y + bounce + Math.abs(Math.sin(s.phase)) * 0.05 * walk, 0);
    r.scale.set(1 - stretch * 0.5, 1 + stretch + breathe, 1 - stretch * 0.5);
    r.rotation.z = lerp(r.rotation.z, -s.vx * 0.12, 0.2);
    r.rotation.y = lerp(r.rotation.y, clamp(dx, -1, 1) * 0.28 * (idle ? 0 : 1) + clamp(s.vx * 0.55, -0.6, 0.6), 0.08);

    // head follows the cursor (with a lag), then tilts with the mood
    const yaw = (idle ? s.wx * 0.5 : dx) * 0.6;
    const pitch = (idle ? s.wy * 0.3 : dy * 0.34) - scrollLook * 0.28;
    s.tilt = lerp(s.tilt, def.tilt, 0.1);
    h.rotation.y = lerp(h.rotation.y, yaw, 0.1);
    h.rotation.x = lerp(h.rotation.x, pitch, 0.1);
    h.rotation.z = lerp(h.rotation.z, s.tilt * (dx >= 0 ? 1 : -1) * 0.9, 0.1);
    h.position.y = 2.2 + Math.sin(s.t * 1.8 + 0.4) * 0.012;

    // legs and arms
    if (legL.current && legR.current) {
      legL.current.rotation.x = Math.sin(s.phase) * 0.55 * walk;
      legR.current.rotation.x = -Math.sin(s.phase) * 0.55 * walk;
    }
    if (armL.current && armR.current) {
      const swing = Math.sin(s.phase) * 0.35 * walk;
      let armRz = 0.14 + Math.sin(s.t * 1.8) * 0.02;
      let armLz = -0.14 - Math.sin(s.t * 1.8) * 0.02;
      let armRx = swing, armLx = -swing;
      if (s.waveT >= 0) {
        s.waveT += dt;
        const up = Math.min(1, s.waveT / 0.35) * Math.min(1, Math.max(0, (2.4 - s.waveT) / 0.35));
        armRz = lerp(armRz, 2.45 + Math.sin(s.waveT * 11) * 0.32, up);
        armRx = lerp(armRx, 0, up);
        if (s.waveT > 2.4) s.waveT = -1;
      }
      if (mood === 'excited') { armRz = 1.2 + Math.sin(s.t * 14) * 0.2; armLz = -1.2 - Math.sin(s.t * 14 + 1) * 0.2; }
      if (mood === 'shy') { armRz = 0.5; armLz = -0.5; armRx = 0.6; armLx = 0.6; }
      if (mood === 'thinking') { armLz = -0.6; armLx = -1.1; }
      armR.current.rotation.z = lerp(armR.current.rotation.z, armRz, 0.18);
      armR.current.rotation.x = lerp(armR.current.rotation.x, armRx, 0.18);
      armL.current.rotation.z = lerp(armL.current.rotation.z, armLz, 0.18);
      armL.current.rotation.x = lerp(armL.current.rotation.x, armLx, 0.18);
    }
    if (blob.current) {
      const hgt = clamp(s.y / 2.2, 0, 1);
      const sc = 3.1 * (1 - hgt * 0.35);
      blob.current.scale.set(sc, sc, 1);
      blob.current.position.x = s.x;
      (blob.current.material as THREE.MeshBasicMaterial).opacity = 0.9 - hgt * 0.4;
    }
  });

  // ---- clicking or tapping the robot: hop, tilt and show a new reaction each time
  const reactions: [Mood, number][] = [['excited', 1.8], ['surprised', 1.0], ['shy', 1.6], ['playful', 1.8], ['happy', 1.6]];
  const onClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const s = st.current;
    const [m, secs] = reactions[s.clickIx % reactions.length];
    s.clickIx += 1;
    hop(); setForced(m, secs);
    s.lastMove = s.t; s.sleeping = false;
  };

  const shadows = !mobile;
  return (
    <>
      <mesh ref={blob} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={kit.shadow}><planeGeometry args={[1, 1]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={shadows}>
        <planeGeometry args={[14, 14]} />
        <shadowMaterial opacity={0.28} />
      </mesh>
      <group
        ref={root}
        onPointerDown={onClick}
      >
        <group ref={body}>
          {/* torso: a soft bean */}
          <mesh position={[0, 1.25, 0]} scale={[0.74, 0.7, 0.62]} material={kit.white} castShadow={shadows}><sphereGeometry args={[1, 48, 32]} /></mesh>
          {/* glowing neck ring */}
          <mesh position={[0, 1.93, 0.02]} rotation={[Math.PI / 2 - 0.08, 0, 0]} scale={[1, 0.8, 1]} material={kit.gold}><torusGeometry args={[0.34, 0.04, 16, 48]} /></mesh>
          {/* arms: short rounded stubs with a glowing cuff */}
          {[-1, 1].map((sd) => (
            <group key={sd} ref={sd < 0 ? armL : armR} position={[sd * 0.8, 1.78, 0]}>
              <mesh position={[0, -0.3, 0]} material={kit.white} castShadow={shadows}><capsuleGeometry args={[0.2, 0.26, 10, 24]} /></mesh>
              <group position={[0, -0.6, 0]} rotation={[0, sd * Math.PI / 2, 0]}>
                <mesh position={[0, 0, 0.0]} material={kit.gold}><torusGeometry args={[0.09, 0.028, 12, 28]} /></mesh>
                <mesh position={[0, 0, -0.01]} material={kit.glow}><circleGeometry args={[0.085, 24]} /></mesh>
              </group>
            </group>
          ))}
          {/* legs: short stubs, glowing strip on each foot */}
          {[-1, 1].map((sd) => (
            <group key={sd} ref={sd < 0 ? legL : legR} position={[sd * 0.34, 0.78, 0]}>
              <mesh position={[0, -0.28, 0]} material={kit.white} castShadow={shadows}><capsuleGeometry args={[0.2, 0.14, 10, 24]} /></mesh>
              <mesh position={[0, -0.6, 0.1]} scale={[0.36, 0.19, 0.46]} material={kit.white} castShadow={shadows}><sphereGeometry args={[1, 24, 18]} /></mesh>
              <mesh position={[0, -0.6, 0.545]} rotation={[0, 0, Math.PI / 2]} material={kit.gold}><capsuleGeometry args={[0.022, 0.15, 4, 12]} /></mesh>
            </group>
          ))}
        </group>

        <group ref={head} position={[0, 2.2, 0]}>
          <mesh position={[0, 0.62, 0]} scale={[1.2, 0.96, 1.0]} material={kit.white} castShadow={shadows}><sphereGeometry args={[1, 64, 44]} /></mesh>
          <mesh position={[0, 0.6, 0.5]} scale={[0.92, 0.68, 0.52]} material={kit.glass}><sphereGeometry args={[1, 48, 32]} /></mesh>
          <mesh position={[0, 0.6, 0.5]} geometry={kit.faceGeo} material={kit.face} renderOrder={2} />
          {/* ear discs with a glowing ring */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 1.16, 0.64, 0.02]} rotation={[0, sd * Math.PI / 2, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={kit.white} castShadow={shadows}><cylinderGeometry args={[0.27, 0.27, 0.16, 36]} /></mesh>
              <mesh position={[0, 0, 0.085]} material={kit.gold}><torusGeometry args={[0.17, 0.034, 14, 40]} /></mesh>
              <mesh position={[0, 0, 0.082]} material={kit.glow}><circleGeometry args={[0.15, 32]} /></mesh>
            </group>
          ))}
        </group>
      </group>
    </>
  );
}

export default function RobotScene({ variant, ready }: Props) {
  const mobile = useIsMobile();
  const [active, setActive] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);

  // render only while the robot can be seen
  useEffect(() => {
    if (variant === 'hero') {
      const on = () => setActive(window.scrollY < window.innerHeight * 1.15);
      window.addEventListener('scroll', on, { passive: true });
      on();
      return () => window.removeEventListener('scroll', on);
    }
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => {
      setActive(e[0].isIntersecting);
      if (e[0].isIntersecting) window.setTimeout(() => window.dispatchEvent(new Event('robot:wave')), 500); // farewell wave
    }, { rootMargin: '80px', threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [variant]);

  return (
    <div className="robot3d" ref={wrap} data-cursor-state="robot">
      <Canvas
        shadows={!mobile}
        frameloop={active ? 'always' : 'never'}
        dpr={[1, mobile ? 1.5 : 2]}
        camera={{ fov: 30, near: 0.1, far: 50, position: [0, 1.95, 9.2] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ camera }) => camera.lookAt(0, 1.85, 0)}
        aria-hidden="true"
      >
        <Studio />
        <hemisphereLight args={['#F1F0F5', '#0B1020', 0.55]} />
        <pointLight position={[-4, 2.5, -2.5]} intensity={4} distance={10} color={PAL.gold} />
        <directionalLight position={[3.5, 6, 5]} intensity={1.7} color={PAL.cream} castShadow={!mobile} shadow-mapSize={[1024, 1024]} shadow-radius={5} shadow-bias={-0.0004}>
          <orthographicCamera attach="shadow-camera" args={[-4.5, 4.5, 4.5, -4.5, 0.5, 24]} />
        </directionalLight>
        <Rig variant={variant} ready={ready} />
      </Canvas>
    </div>
  );
}
