import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, SkipBack, SkipForward, Play, Pause, FileText, ArrowRight } from 'lucide-react';
import { Computer, type TabId } from './Computer';
import { Loader } from './Loader';
import { CHAR_HEIGHT, FRIENDS, SPAWN, STATIONS, US } from './data';
import { FriendsLightbox } from './Friends';
import { LiquidCursor, setCursorHint } from './LiquidCursor';
import { LandingFX } from './LandingFX';

const HINTS: Record<string, string> = { computer: 'Open', bike: 'Rev', football: 'Kick', us: 'View', friend: 'View' };
import { createRoom, ISO_DIR, type Room } from './three/scene';
import { loadCharacter, type CutOut } from './sprite';
import { buildGrid, blocked, findPath, type Grid } from './pathfind';
import { Playlist, SONGS } from './song';

type Phase = 'intro' | 'entering' | 'room' | 'pov-in' | 'computer' | 'pov-out';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const SCREEN_RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const SCREEN_UP = new THREE.Vector3(-1, 0, -1).normalize();
const SPEED = 2.7;

const NAV: { label: string; tab: TabId }[] = [
  { label: 'Work', tab: 'career' },
  { label: 'Projects', tab: 'contracts' },
  { label: 'About', tab: 'profile' },
  { label: 'Contact', tab: 'comms' },
];

export function Experience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef<Room | null>(null);
  const gridRef = useRef<Grid | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const introRef = useRef<HTMLDivElement>(null);
  const music = useRef<Playlist | null>(null);
  const [friendsAt, setFriendsAt] = useState<number | null>(null);
  const friendsOpen = useRef(false);
  const [usOpen, setUsOpen] = useState(false);
  friendsOpen.current = friendsAt !== null || usOpen;
  // Personal photos: blank the screen when a screenshot shortcut is pressed or the window loses focus.
  // This deters casual saving; nothing in a browser can fully stop a screenshot.
  const [shield, setShield] = useState(false);
  useEffect(() => {
    let t = 0;
    const on = (ms = 2500) => {
      setShield(true);
      window.clearTimeout(t);
      if (ms) t = window.setTimeout(() => setShield(false), ms);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || (e.metaKey && e.shiftKey) || (e.key === 's' && (e.metaKey || e.ctrlKey))) {
        if (e.key === 's') e.preventDefault();
        on();
      }
    };
    const blur = () => on(0);
    const focus = () => setShield(false);
    const vis = () => (document.hidden ? on(0) : setShield(false));
    const noMenu = (e: MouseEvent) => e.preventDefault();
    const noDrag = (e: DragEvent) => e.preventDefault();
    window.addEventListener('keydown', key, true);
    window.addEventListener('keyup', key, true);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', vis);
    document.addEventListener('contextmenu', noMenu);
    document.addEventListener('dragstart', noDrag);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('keyup', key, true);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', vis);
      document.removeEventListener('contextmenu', noMenu);
      document.removeEventListener('dragstart', noDrag);
    };
  }, []);
  const [songIdx, setSongIdx] = useState(0);

  const [sprites, setSprites] = useState<{ full: CutOut; bust: CutOut } | null>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [phase, setPhase] = useState<Phase>('intro');
  useEffect(() => {
    document.documentElement.dataset.cursorMode = phase === 'computer' || phase === 'pov-in' ? 'os' : '';
    setCursorHint(null);
  }, [phase]);
  const [near, setNear] = useState(-1);
  const [walking, setWalking] = useState(false);
  const [hover, setHover] = useState(false);
  const [tab, setTab] = useState<TabId>('profile');
  const [menu, setMenu] = useState(false);
  const [playing, setPlaying] = useState(false);

  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const nearRef = useRef(-1);
  nearRef.current = near;

  // movement state
  const pos = useRef(new THREE.Vector2(SPAWN[0], SPAWN[1]));
  const path = useRef<[number, number][]>([]);
  const keys = useRef(new Set<string>());
  const pov = useRef({ v: 0, from: 0, to: 0, start: 0, dur: 1200 });
  const intro = useRef({ v: 0, start: 0 });
  const userZoom = useRef(typeof window !== 'undefined' && window.innerWidth < window.innerHeight ? 1.7 : 2.1);

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    loadCharacter().then(setSprites);
  }, []);

  const enter = useCallback(() => {
    if (phaseRef.current !== 'intro') return;
    intro.current.start = performance.now();
    setPhase('entering');
    phaseRef.current = 'entering';
  }, []);

  const startPov = useCallback(
    (to: 0 | 1) => {
      pov.current = { v: pov.current.v, from: pov.current.v, to, start: performance.now(), dur: reduced ? 1 : to ? 2300 : 1000 };
      const ph: Phase = to ? 'pov-in' : 'pov-out';
      setPhase(ph);
      phaseRef.current = ph;
    },
    [reduced],
  );

  const openComputer = useCallback(
    (t: TabId = 'profile') => {
      setTab(t);
      setMenu(false);
      if (phaseRef.current === 'intro' || phaseRef.current === 'entering') {
        intro.current.v = 1;
        phaseRef.current = 'room';
      }
      if (phaseRef.current !== 'room') return;
      path.current = [];
      startPov(1);
    },
    [startPov],
  );

  const closeComputer = useCallback(() => {
    if (phaseRef.current === 'computer') startPov(0);
  }, [startPov]);

  const walkTo = useCallback((x: number, z: number) => {
    const g = gridRef.current;
    if (!g) return;
    path.current = findPath(g, pos.current.x, pos.current.y, x, z);
  }, []);

  const goStation = useCallback(
    (i: number) => {
      if (phaseRef.current === 'intro') enter();
      const s = STATIONS[i];
      walkTo(s.feet[0], s.feet[1]);
    },
    [enter, walkTo],
  );

  // ---- three.js + main loop -----------------------------------------------
  useEffect(() => {
    if (!sprites || !canvasRef.current) return;
    const room = createRoom(canvasRef.current, sprites.full, CHAR_HEIGHT);
    roomRef.current = room;
    gridRef.current = buildGrid(room.obstacles);
    let W = 0;
    let H = 0;
    const onResize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      room.resize(W, H);
    };
    onResize();
    window.addEventListener('resize', onResize);
    setReady(true);

    const camTarget = new THREE.Vector3(SPAWN[0], 1.05, SPAWN[1]);
    let camZoom = userZoom.current;
    const v3 = new THREE.Vector3();
    const tgt = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const bars = new Uint8Array(new ArrayBuffer(32));
    let last = performance.now();
    let walkPhase = 0;
    let facing: 1 | -1 = 1;
    let curNear = -1;
    let curWalking = false;
    let deskLive = false;
    let raf = 0;

    const toScreen = (v: THREE.Vector3) => {
      tmp.copy(v).project(room.camera);
      return { x: (tmp.x + 1) * 0.5 * W, y: (1 - tmp.y) * 0.5 * H };
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const ph = phaseRef.current;
      const g = gridRef.current!;
      const p = pos.current;

      // --- movement
      let mx = 0;
      let mz = 0;
      if (ph === 'room') {
        const k = keys.current;
        const up = +(k.has('w') || k.has('arrowup')) - +(k.has('s') || k.has('arrowdown'));
        const right = +(k.has('d') || k.has('arrowright')) - +(k.has('a') || k.has('arrowleft'));
        if (up || right) {
          path.current = [];
          const dx = SCREEN_UP.x * up + SCREEN_RIGHT.x * right;
          const dz = SCREEN_UP.z * up + SCREEN_RIGHT.z * right;
          const l = Math.hypot(dx, dz);
          mx = (dx / l) * SPEED * dt;
          mz = (dz / l) * SPEED * dt;
        } else if (path.current.length) {
          const [tx, tz] = path.current[0];
          const dx = tx - p.x;
          const dz = tz - p.y;
          const d = Math.hypot(dx, dz);
          const step = SPEED * dt;
          if (d <= step) {
            mx = dx;
            mz = dz;
            path.current.shift();
          } else {
            mx = (dx / d) * step;
            mz = (dz / d) * step;
          }
        }
      }
      const ox = p.x;
      const oz = p.y;
      if (mx && !blocked(g, p.x + mx, p.y)) p.x += mx;
      if (mz && !blocked(g, p.x, p.y + mz)) p.y += mz;
      const vx = p.x - ox;
      const vz = p.y - oz;
      const moving = Math.hypot(vx, vz) > 1e-4;
      if (mx || mz) if (!moving) path.current = [];
      if (moving) {
        walkPhase += Math.hypot(vx, vz) * 7.2; // stride tied to distance so feet don't slide
        const s = vx * SCREEN_RIGHT.x + vz * SCREEN_RIGHT.z;
        if (Math.abs(s) > 1e-4) facing = s > 0 ? 1 : -1;
      }
      if (moving !== curWalking) {
        curWalking = moving;
        setWalking(moving);
      }

      // --- nearest station
      let idx = -1;
      let best = 1.15;
      STATIONS.forEach((s, i) => {
        const d = Math.hypot(s.feet[0] - p.x, s.feet[1] - p.y);
        if (d < best) {
          best = d;
          idx = i;
        }
      });
      if (idx !== curNear) {
        curNear = idx;
        setNear(idx);
      }
      if (idx >= 0 && !moving) {
        const a = STATIONS[idx].anchor;
        const s = (a[0] - p.x) * SCREEN_RIGHT.x + (a[2] - p.y) * SCREEN_RIGHT.z;
        facing = s >= 0 ? 1 : -1;
      }
      // the laptop wakes to its sign-in screen as soon as he's at the desk, and stays on it while we zoom in
      const live = (idx >= 0 && STATIONS[idx].cta === 'computer') || ph === 'pov-in' || ph === 'computer';
      if (live !== deskLive) {
        deskLive = live;
        room.setDeskLive(live);
      }
      room.setChar(p.x, p.y, facing, walkPhase, moving, t);

      // --- camera: follows him up close
      tgt.set(p.x, 1.05, p.y);
      let zoomT = userZoom.current;
      if (idx >= 0 && !moving) {
        const a = STATIONS[idx].anchor;
        tgt.set(lerp(p.x, a[0], 0.42), lerp(1.05, a[1], 0.35), lerp(p.y, a[2], 0.42));
        zoomT = userZoom.current * 1.12;
      }
      const damp = 1 - Math.pow(0.02, dt);
      camTarget.lerp(tgt, damp);
      camZoom = lerp(camZoom, zoomT, 1 - Math.pow(0.0004, dt));

      // intro zoom-out
      if (ph === 'entering') {
        intro.current.v = clamp((now - intro.current.start) / (reduced ? 1 : 1100));
        if (intro.current.v >= 1) {
          setPhase('room');
          phaseRef.current = 'room';
        }
      }
      const iv = easeInOut(intro.current.v);
      let zoom = camZoom;
      v3.copy(camTarget);
      if (iv < 1) {
        const closeZoom = W < H ? 3.6 : 5.2;
        const head = tmp.set(p.x, 1.42, p.y);
        if (W > H) head.addScaledVector(SCREEN_RIGHT, -0.55);
        zoom = Math.exp(lerp(Math.log(closeZoom), Math.log(camZoom), iv));
        v3.lerpVectors(head.clone(), camTarget, iv);
      }

      // POV into the laptop
      const pv = pov.current;
      if (pv.v !== pv.to) {
        const k = clamp((now - pv.start) / pv.dur);
        pv.v = lerp(pv.from, pv.to, k);
        if (k >= 1) {
          pv.v = pv.to;
          const next: Phase = pv.to ? 'computer' : 'room';
          setPhase(next);
          phaseRef.current = next;
        }
      }
      // swing the camera round to face the screen head-on and push in until it fills the view
      camDir.copy(ISO_DIR);
      let camDist = 60;
      if (pv.v > 0) {
        // stage 1: glide over to the desk and turn to face the screen; stage 2: push into it
        const a = easeInOut(clamp(pv.v / 0.55));
        const b = easeInOut(clamp((pv.v - 0.4) / 0.6));
        const halfH = Math.min(0.19, 0.3 / (W / H)) * 0.96;
        const zp = room.baseHalf() / halfH;
        const zDesk = room.baseHalf() / 1.1;
        const z1 = Math.exp(lerp(Math.log(zoom), Math.log(zDesk), a));
        zoom = Math.exp(lerp(Math.log(z1), Math.log(zp), b));
        v3.lerp(room.laptop, a);
        camDir.lerp(room.laptopNormal, easeInOut(clamp((pv.v - 0.1) / 0.55))).normalize();
        camDist = Math.exp(lerp(Math.log(60), Math.log(0.55), a));
      }

      room.camera.position.copy(v3).addScaledVector(camDir, camDist);
      room.camera.lookAt(v3);
      room.camera.zoom = zoom;
      room.camera.updateProjectionMatrix();
      room.tick(t, dt);
      room.renderer.render(room.scene, room.camera);

      // --- overlays
      const showLabels = ph === 'room' && pv.v === 0;
      STATIONS.forEach((s, i) => {
        const el = labelRefs.current[i];
        if (!el) return;
        const sp = toScreen(v3.set(...s.anchor));
        el.style.transform = `translate3d(${sp.x}px, ${sp.y}px, 0)`;
        el.style.opacity = showLabels ? (curNear === i ? '1' : '0.92') : '0';
        el.style.pointerEvents = showLabels ? 'auto' : 'none';
      });
      if (anchorRef.current) {
        // float the bubble beside his head, never over his face
        const hs = toScreen(v3.copy(room.charHead()));
        const fs = toScreen(v3.set(p.x, 0, p.y));
        const charPx = Math.max(60, fs.y - hs.y);
        const bw = Math.min(270, W * 0.62);
        const gap = Math.max(26, charPx * 0.2);
        let left = hs.x + gap;
        let side: 'r' | 'l' = 'r';
        if (left + bw > W - 12) {
          left = hs.x - gap - bw;
          side = 'l';
        }
        left = clamp(left, 12, W - bw - 12);
        const bottom = Math.max(150, hs.y + charPx * 0.1);
        anchorRef.current.style.transform = `translate3d(${left}px, ${bottom}px, 0)`;
        anchorRef.current.style.width = `${bw}px`;
        anchorRef.current.style.setProperty('--tail', `${side === 'r' ? 22 : bw - 22}px`);
        anchorRef.current.dataset.side = side;
      }
      if (introRef.current) {
        const o = 1 - clamp(intro.current.v * 2.2);
        introRef.current.style.opacity = String(o);
        introRef.current.style.visibility = o <= 0 ? 'hidden' : 'visible';
        introRef.current.style.setProperty('--k', String(intro.current.v));
      }
      {
        const gen = music.current?.playing;
        if (gen) music.current!.levels(bars);
        barRefs.current.forEach((b, i) => {
          if (!b) return;
          const v = gen
            ? 0.25 + (bars[(i * 2 + 1) % 32] / 255) * 1.1
            : 0.25 + Math.abs(Math.sin(i * 1.7)) * 0.25;
          b.style.transform = `scaleY(${v})`;
        });
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      room.dispose();
      roomRef.current = null;
    };
  }, [sprites, reduced]);

  // ---- input -----------------------------------------------------------------
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (friendsOpen.current) return; // the photo viewer has the keyboard
      if (phaseRef.current === 'computer') {
        if (k === 'escape') closeComputer();
        return;
      }
      if (phaseRef.current === 'intro' && ['enter', ' ', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        enter();
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keys.current.add(k);
      }
      if ((k === 'e' || k === 'enter') && nearRef.current >= 0 && STATIONS[nearRef.current].cta === 'computer') openComputer('profile');
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const wheel = (e: WheelEvent) => {
      if (phaseRef.current === 'intro') {
        if (e.deltaY > 0) enter();
        return;
      }
      if (phaseRef.current === 'room') userZoom.current = clamp(userZoom.current * Math.exp(-e.deltaY * 0.003), 0.95, 3.2);
    };
    let touchY = 0;
    const ts = (e: TouchEvent) => (touchY = e.touches[0].clientY);
    const tm = (e: TouchEvent) => {
      if (phaseRef.current === 'intro' && touchY - e.touches[0].clientY > 30) enter();
    };
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('touchstart', ts, { passive: true });
    window.addEventListener('touchmove', tm, { passive: true });
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('touchstart', ts);
      window.removeEventListener('touchmove', tm);
      window.removeEventListener('blur', blur);
    };
  }, [enter, openComputer, closeComputer]);

  const onCanvasClick = (e: React.MouseEvent) => {
    const room = roomRef.current;
    if (!room) return;
    if (phaseRef.current === 'intro') return enter();
    if (phaseRef.current !== 'room') return;
    const hit = room.pick(e.clientX, e.clientY);
    if (hit === 'computer') return openComputer('profile');
    if (hit === 'football') {
      room.kick();
      return goStation(STATIONS.findIndex((s) => s.id === 'sports'));
    }
    if (hit === 'bike') {
      room.rev();
      return goStation(STATIONS.findIndex((s) => s.id === 'bike'));
    }
    if (hit === 'us') {
      setUsOpen(true);
      return goStation(STATIONS.findIndex((s) => s.id === 'squad'));
    }
    if (hit?.startsWith('friend:')) {
      setFriendsAt(Number(hit.slice(7)));
      return goStation(STATIONS.findIndex((s) => s.id === 'friends'));
    }
    const f = room.pickFloor(e.clientX, e.clientY);
    if (f) walkTo(f.x, f.z);
  };
  const onCanvasMove = (e: React.MouseEvent) => {
    const room = roomRef.current;
    if (!room || phaseRef.current !== 'room') return setCursorHint(null);
    const p = room.pick(e.clientX, e.clientY);
    setCursorHint(p ? HINTS[p.split(':')[0]] : null);
    const h = !!p;
    if (h !== hover) setHover(h);
  };

  const getMusic = () => {
    if (!music.current) {
      const m = new Playlist(SONGS);
      m.onChange = () => {
        setPlaying(m.playing);
        setSongIdx(m.index);
      };
      music.current = m;
    }
    return music.current;
  };
  const toggleMusic = () => {
    const m = getMusic();
    if (m.playing) m.pause();
    else m.play();
  };
  const skip = (d: 1 | -1) => getMusic().skip(d);

  const inRoom = phase === 'room';
  const station = near >= 0 ? STATIONS[near] : null;
  const showBubble = inRoom && !walking && !!station;

  return (
    <div className={`den ${inRoom ? 'is-room' : ''} phase-${phase}`}>
      <canvas ref={canvasRef} className="gl" onClick={onCanvasClick} onMouseMove={onCanvasMove} style={{ cursor: hover ? 'pointer' : phase === 'room' ? 'crosshair' : 'default' }} />

      {/* hotspot labels */}
      <div className="labels" aria-label="Places in the room">
        {STATIONS.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => (labelRefs.current[i] = el)}
            className={`label label--${s.side} ${near === i ? 'is-near' : ''}`}
            onClick={() => goStation(i)}
            data-cursor="Go"
          >
            <span className="ring" />
            <span className="leader" />
            <span className="label-text">{s.label}</span>
          </button>
        ))}
      </div>

      {/* speech bubble */}
      <div className="bubble-anchor" ref={anchorRef}>
        <AnimatePresence mode="wait">
          {showBubble && station && (
            <motion.div
              key={station.id}
              className="bubble"
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            >
              <Typewriter text={station.line} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* header */}
      <header className="topbar">
        <button className="brand" onClick={() => goStation(0)}>
          <b>THE DEN</b>
          <span>KALYAN THIAGARAJAN</span>
        </button>
        <nav className={`nav ${menu ? 'is-open' : ''}`}>
          {NAV.map((n) => (
            <button key={n.label} onClick={() => openComputer(n.tab)}>
              {n.label}
            </button>
          ))}
          <a className="nav-resume" href="/resume/">
            <FileText size={16} /> Resume
          </a>
        </nav>
        <button className="burger" onClick={() => setMenu((m) => !m)} aria-label="Menu">
          {menu ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* station card */}
      <AnimatePresence mode="wait">
        {inRoom && station && !walking && (
          <motion.aside
            key={station.id}
            className="spot-card"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10, transition: { duration: 0.12 } }}
            transition={{ duration: 0.3, ease: [0.2, 0.9, 0.2, 1] }}
          >
            <div className="spot-kicker">{station.label}</div>
            <h3>{station.title}</h3>
            <p>{station.tagline}</p>
            <div className="spot-tags">
              {station.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            {station.cta === 'computer' && (
              <button className="spot-cta" onClick={() => openComputer('profile')}>
                Open my résumé <ArrowRight size={16} />
              </button>
            )}
            {station.id === 'bike' && (
              <button className="spot-cta spot-cta--ghost" onClick={() => roomRef.current?.rev()}>
                Rev it 🏍️
              </button>
            )}
            {station.id === 'squad' && (
              <button className="spot-cta spot-cta--ghost" onClick={() => setUsOpen(true)}>
                Us ❤️
              </button>
            )}
            {station.id === 'friends' &&
              FRIENDS.map((f, i) => (
                <button key={f.id} className="spot-cta spot-cta--ghost" onClick={() => setFriendsAt(i)}>
                  {f.title} · {f.when.replace(/20(\d\d)/g, "'$1")}
                </button>
              ))}
            {station.id === 'sports' && (
              <button className="spot-cta spot-cta--ghost" onClick={() => roomRef.current?.kick()}>
                Kick the ball ⚽
              </button>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      <div className={`roam-hint ${inRoom ? '' : 'is-hidden'}`}>
        <kbd>W</kbd>
        <kbd>A</kbd>
        <kbd>S</kbd>
        <kbd>D</kbd>
        <span>/ Click to roam · Scroll to zoom</span>
      </div>

      {/* music player */}
      <div className={`player ${phase === 'intro' ? 'is-hidden' : ''}`}>
        <button onClick={() => skip(-1)} aria-label="Previous track">
          <SkipBack size={18} fill="currentColor" />
        </button>
        <button onClick={toggleMusic} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
        <button onClick={() => skip(1)} aria-label="Next track">
          <SkipForward size={18} fill="currentColor" />
        </button>
        <div className="wave" title={SONGS[songIdx].name}>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} ref={(el) => (barRefs.current[i] = el)} />
          ))}
        </div>
        <div className="track">{SONGS[songIdx].name}</div>
      </div>

      {/* intro */}
      {sprites && (
        <div className="intro" ref={introRef} onClick={enter}>
          {(phase === 'intro' || phase === 'entering') && <LandingFX />}
          <div className="intro-copy">
            <div className="intro-hi">Hey, I'm</div>
            <h1>Kalyan.</h1>
            <p className="intro-role">Backend Engineer. Java, Python and distributed systems.</p>
            <p className="intro-body">This is my room. It's a little messy, but everything I love is in here. Walk around, poke at things, and check the laptop for the work.</p>
            <div className="intro-ctas">
              <button className="intro-cta" onClick={enter} data-cursor="Enter">
                Step inside <ArrowRight size={18} />
              </button>
              <a className="intro-cta intro-cta--ghost" href="/resume/" onClick={(e) => e.stopPropagation()} data-cursor="Read">
                <FileText size={17} /> 30-second résumé
              </a>
            </div>
            <div className="intro-scroll">scroll, tap or press enter</div>
          </div>
          <div className="intro-art">
            <i className="spark s1">✦</i>
            <i className="spark s2">✧</i>
            <i className="spark s3">✦</i>
            <img src={sprites.bust.url} alt="Illustration of Kalyan" />
          </div>
        </div>
      )}

      <AnimatePresence>{usOpen && <FriendsLightbox key="us" groups={US} group={0} onClose={() => setUsOpen(false)} />}</AnimatePresence>
      {shield && (
        <div className="shield">
          <b>THE DEN</b>
          <span>Photos are private. Come back to keep exploring.</span>
        </div>
      )}
      <AnimatePresence>{friendsAt !== null && <FriendsLightbox key="friends" group={friendsAt} onClose={() => setFriendsAt(null)} />}</AnimatePresence>
      <AnimatePresence>{phase === 'computer' && <Computer key="os" initialTab={tab} bustUrl={sprites?.bust.url} onClose={closeComputer} />}</AnimatePresence>
      {phase === 'computer' && <div className="flash" />}
      <LiquidCursor />

      <AnimatePresence>{!(loaded && ready) && <Loader key="loader" onDone={() => setLoaded(true)} skip={reduced} />}</AnimatePresence>
    </div>
  );
}

function Typewriter({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          window.clearInterval(id);
          return v;
        }
        return v + 2;
      });
    }, 18);
    return () => window.clearInterval(id);
  }, [text]);
  return (
    <p>
      {text.slice(0, n)}
      <span className="ghost">{text.slice(n)}</span>
    </p>
  );
}
