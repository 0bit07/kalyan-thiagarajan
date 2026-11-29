import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'motion/react';
import { Character, CHAR_VB, type Pose } from './Character';
import { Hud } from './Hud';
import { Intro } from './Intro';
import { Computer } from './Computer';
import { Loader } from './Loader';
import { CHAR_HEIGHT, STATIONS, type V3 } from './data';
import { createRoom, SCREEN, type Room } from './three/scene';

// ---- scroll timeline ------------------------------------------------------
const N = STATIONS.length - 1;
const INTRO_A = 0.045; // close-up → wide reveal
const SPAWN_ARRIVE = 0.09; // wide → first stop
const FIRST_DWELL_END = 0.12;
const SEG = (1 - FIRST_DWELL_END) / N;
const WALK_SHARE = 0.55;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Key = { p: number; v: number[] };
function interp(keys: Key[], p: number) {
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (p <= b.p) {
      const t = smooth(clamp((p - a.p) / (b.p - a.p || 1)));
      return a.v.map((x, k) => lerp(x, b.v[k], t));
    }
  }
  return keys[keys.length - 1].v;
}

const CHAR_KEYS: Key[] = (() => {
  const k: Key[] = [
    { p: 0, v: STATIONS[0].feet },
    { p: FIRST_DWELL_END, v: STATIONS[0].feet },
  ];
  for (let i = 1; i <= N; i++) {
    const p0 = FIRST_DWELL_END + (i - 1) * SEG;
    k.push({ p: p0 + SEG * WALK_SHARE, v: STATIONS[i].feet });
    k.push({ p: p0 + SEG, v: STATIONS[i].feet });
  }
  return k;
})();

function buildCamKeys(aspect: number): Key[] {
  const portrait = aspect < 1;
  const pull = portrait ? 1.65 : aspect < 1.3 ? 1.2 : 1;
  const station = (i: number) => {
    const s = STATIONS[i];
    const look = new THREE.Vector3(...s.look);
    const pos = new THREE.Vector3(...s.cam).sub(look).multiplyScalar(pull).add(look);
    return [...pos.toArray(), ...look.toArray()];
  };
  const s0 = STATIONS[0];
  const head = new THREE.Vector3(s0.feet[0], 1.56, s0.feet[2]);
  const dir = new THREE.Vector3(...s0.cam).sub(head).setY(0).normalize();
  const cPos = head.clone().addScaledVector(dir, portrait ? 1.9 : 1.45).add(new THREE.Vector3(0, 0.08, 0));
  const fwd = head.clone().sub(cPos).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const cLook = portrait ? head.clone().add(new THREE.Vector3(0, -0.28, 0)) : head.clone().addScaledVector(right, -0.42);
  const wLook = new THREE.Vector3(0, 0.6, -0.8);
  const wDir = new THREE.Vector3(0.12, 0.55, 1).normalize();
  const wDist = 16.5 * Math.max(1, Math.pow(1.6 / aspect, 0.85));
  const wPos = wLook.clone().addScaledVector(wDir, wDist);

  const k: Key[] = [
    { p: 0, v: [...cPos.toArray(), ...cLook.toArray()] },
    { p: INTRO_A, v: [...wPos.toArray(), ...wLook.toArray()] },
    { p: SPAWN_ARRIVE, v: station(0) },
    { p: FIRST_DWELL_END, v: station(0) },
  ];
  for (let i = 1; i <= N; i++) {
    const p0 = FIRST_DWELL_END + (i - 1) * SEG;
    k.push({ p: p0 + SEG * WALK_SHARE, v: station(i) });
    k.push({ p: p0 + SEG, v: station(i) });
  }
  return k;
}

function stationP(i: number) {
  if (i <= 0) return 0.105;
  if (i >= N) return 1;
  return FIRST_DWELL_END + (i - 1) * SEG + SEG * 0.8;
}

type Phase = 'room' | 'pov-in' | 'computer' | 'pov-out';

export function Experience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const charRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<Room | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [pose, setPose] = useState<Pose>('wave');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [active, setActive] = useState(0);
  const [reached, setReached] = useState(0);
  const [walking, setWalking] = useState(false);
  const [phase, setPhase] = useState<Phase>('room');
  const [inIntro, setInIntro] = useState(true);
  const [hover, setHover] = useState(false);

  const sp = useRef(0);
  const pov = useRef({ v: 0, from: 0, to: 0, start: 0, dur: 1300 });
  const phaseRef = useRef<Phase>('room');
  phaseRef.current = phase;
  const activeRef = useRef(0);
  activeRef.current = active;

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  const startPov = useCallback(
    (to: 0 | 1) => {
      pov.current = { v: pov.current.v, from: pov.current.v, to, start: performance.now(), dur: reduced ? 1 : to ? 1500 : 1100 };
      const ph: Phase = to ? 'pov-in' : 'pov-out';
      setPhase(ph);
      phaseRef.current = ph;
    },
    [reduced],
  );

  const openComputer = useCallback(() => {
    if (phaseRef.current !== 'room') return;
    if (sp.current < 0.97) {
      window.scrollTo(0, maxScroll());
      sp.current = 1;
    }
    document.documentElement.classList.add('locked');
    startPov(1);
  }, [startPov]);

  const closeComputer = useCallback(() => {
    if (phaseRef.current !== 'computer') return;
    startPov(0);
  }, [startPov]);

  const jumpTo = useCallback((i: number) => {
    if (phaseRef.current !== 'room') return;
    window.scrollTo({ top: stationP(i) * maxScroll(), behavior: 'auto' });
  }, []);

  // ---- three.js + main loop -----------------------------------------------
  useEffect(() => {
    let raf = 0;
    let disposed = false;
    let cleanupExtra = () => {};
    let camKeys: Key[] = [];
    let W = 0;
    let H = 0;

    const fonts = ['40px Anton', '600 30px "Chakra Petch"', '700 30px "Chakra Petch"', '500 20px "JetBrains Mono"', '600 20px "JetBrains Mono"'];
    Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => null))).then(() => {
      if (disposed || !canvasRef.current) return;
      const room = createRoom(canvasRef.current);
      roomRef.current = room;
      const onResize = () => {
        W = window.innerWidth;
        H = window.innerHeight;
        room.resize(W, H);
        camKeys = buildCamKeys(W / H);
      };
      onResize();
      window.addEventListener('resize', onResize);
      setReady(true);

      const camPos = new THREE.Vector3();
      const camLook = new THREE.Vector3();
      const feet = new THREE.Vector3();
      const head = new THREE.Vector3();
      const tmp = new THREE.Vector3();
      const tmp2 = new THREE.Vector3();
      const lookV = new THREE.Vector3();

      let lastT = performance.now();
      const prevFeet = new THREE.Vector3(...STATIONS[0].feet);
      let prevSX = 0;
      let lastMove = 0;
      let curWalking = false;
      let curFacing: 1 | -1 = 1;
      let curActive = 0;
      let curReached = 0;
      let curPose: Pose = 'wave';
      let curIntro = true;
      let deskLive = false;

      const toScreen = (v: THREE.Vector3) => {
        tmp2.copy(v).project(room.camera);
        return { x: (tmp2.x + 1) * 0.5 * W, y: (1 - tmp2.y) * 0.5 * H, behind: tmp2.z > 1 };
      };

      const frame = (now: number) => {
        const dt = Math.min(100, now - lastT);
        lastT = now;
        const t = now / 1000;

        const target = phaseRef.current === 'room' ? clamp(window.scrollY / maxScroll()) : sp.current;
        const k = reduced ? 1 : 1 - Math.pow(1 - 0.085, dt / 16.67);
        sp.current += (target - sp.current) * k;
        if (Math.abs(target - sp.current) < 1e-5) sp.current = target;
        const p = sp.current;

        const nowIntro = p < 0.04;
        if (nowIntro !== curIntro) {
          curIntro = nowIntro;
          setInIntro(nowIntro);
        }

        // character position
        const fv = interp(CHAR_KEYS, p);
        feet.set(fv[0], fv[1], fv[2]);
        const moved = feet.distanceTo(prevFeet);
        prevFeet.copy(feet);
        if (moved > 0.0015) lastMove = now;
        const isWalking = now - lastMove < 140;
        if (isWalking !== curWalking) {
          curWalking = isWalking;
          setWalking(isWalking);
        }

        let idx = 0;
        let best = Infinity;
        STATIONS.forEach((s, i) => {
          const d = Math.hypot(s.feet[0] - feet.x, s.feet[2] - feet.z);
          if (d < best) {
            best = d;
            idx = i;
          }
        });
        if (idx !== curActive) {
          curActive = idx;
          setActive(idx);
        }
        if (idx > curReached) {
          curReached = idx;
          setReached(idx);
        }
        let nextPose: Pose = 'idle';
        if (isWalking) nextPose = 'walk';
        else if (idx === N) nextPose = 'point';
        else if (idx === 0 && p < FIRST_DWELL_END) nextPose = 'wave';
        if (nextPose !== curPose) {
          curPose = nextPose;
          setPose(nextPose);
        }
        const live = idx === N && !isWalking && phaseRef.current === 'room';
        if (live !== deskLive) {
          deskLive = live;
          room.setDeskLive(live);
        }

        // camera
        const cv = interp(camKeys, p);
        camPos.set(cv[0], cv[1], cv[2]);
        camLook.set(cv[3], cv[4], cv[5]);
        if (!reduced) {
          camPos.x += Math.sin(t * 0.45) * 0.035;
          camPos.y += Math.sin(t * 0.6) * 0.025;
        }
        const pv = pov.current;
        if (pv.v !== pv.to) {
          const tt = clamp((now - pv.start) / pv.dur);
          pv.v = lerp(pv.from, pv.to, tt);
          if (tt >= 1) {
            pv.v = pv.to;
            if (pv.to === 1) setPhase('computer');
            else {
              setPhase('room');
              document.documentElement.classList.remove('locked');
            }
          }
        }
        if (pv.v > 0) {
          const e = easeInOut(pv.v);
          const half = THREE.MathUtils.degToRad(room.camera.fov / 2);
          const d = Math.min(SCREEN.h / 2 / Math.tan(half), SCREEN.w / 2 / (Math.tan(half) * (W / H))) * 0.97;
          camPos.lerp(tmp.set(SCREEN.center.x - d, SCREEN.center.y, SCREEN.center.z), e);
          camLook.lerp(SCREEN.center, e);
        }
        room.camera.position.copy(camPos);
        room.camera.lookAt(camLook);
        room.camera.updateMatrixWorld();

        room.charShadow.position.set(feet.x, 0.016, feet.z);
        room.tick(t, dt / 1000);
        room.renderer.render(room.scene, room.camera);

        // project the character into screen space
        const fs = toScreen(feet);
        head.copy(feet).add(tmp.set(0, CHAR_HEIGHT, 0));
        const hs = toScreen(head);
        const hPx = fs.y - hs.y;
        const el = charRef.current;
        if (el) {
          const svgH = (hPx * CHAR_VB.h) / (CHAR_VB.feet - CHAR_VB.top);
          const svgW = (svgH * CHAR_VB.w) / CHAR_VB.h;
          const x = fs.x - svgW * 0.507;
          const y = fs.y - (svgH * CHAR_VB.feet) / CHAR_VB.h;
          el.style.width = `${svgW}px`;
          el.style.height = `${svgH}px`;
          el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          el.style.opacity = String(fs.behind ? 0 : clamp(1 - pv.v * 2.5));
        }

        let f: 1 | -1 = curFacing;
        if (isWalking) {
          const dx = fs.x - prevSX;
          if (Math.abs(dx) > 0.4) f = dx > 0 ? 1 : -1;
        } else {
          lookV.set(...(STATIONS[idx].look as V3));
          f = toScreen(lookV).x >= fs.x ? 1 : -1;
        }
        prevSX = fs.x;
        if (f !== curFacing) {
          curFacing = f;
          setFacing(f);
        }

        if (anchorRef.current) {
          const bw = Math.min(380, W * 0.82);
          const left = clamp(hs.x - bw * 0.3, 12, W - bw - 12);
          anchorRef.current.style.transform = `translate3d(${left}px, ${Math.max(150, hs.y - 14)}px, 0)`;
          anchorRef.current.style.width = `${bw}px`;
          anchorRef.current.style.setProperty('--tail', `${clamp(hs.x - left, 24, bw - 24)}px`);
        }

        if (introRef.current) {
          const o = clamp(1 - p / 0.03);
          introRef.current.style.opacity = String(o);
          introRef.current.style.visibility = o <= 0 ? 'hidden' : 'visible';
          introRef.current.style.transform = `translate3d(${-(1 - o) * 80}px,0,0)`;
        }
        if (dotRef.current) {
          let prog = 0;
          if (p > FIRST_DWELL_END) {
            const i = (p - FIRST_DWELL_END) / SEG;
            const seg = Math.floor(i);
            prog = Math.min(N, seg + smooth(clamp((i - seg) / WALK_SHARE)));
          }
          dotRef.current.style.left = `${(prog / N) * 100}%`;
        }

        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      cleanupExtra = () => {
        window.removeEventListener('resize', onResize);
        room.dispose();
      };
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanupExtra();
      roomRef.current = null;
    };
  }, [reduced]);

  const onCanvasClick = (e: React.MouseEvent) => {
    const room = roomRef.current;
    if (!room || phaseRef.current !== 'room') return;
    const hit = room.pick(e.clientX, e.clientY);
    if (hit === 'monitor') openComputer();
    else if (hit === 'football') room.kick();
  };
  const onCanvasMove = (e: React.MouseEvent) => {
    const room = roomRef.current;
    if (!room || phaseRef.current !== 'room') return;
    const h = !!room.pick(e.clientX, e.clientY);
    if (h !== hover) setHover(h);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === 'computer') {
        if (e.key === 'Escape') closeComputer();
        return;
      }
      if (phaseRef.current !== 'room') return;
      const a = activeRef.current;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        jumpTo(Math.min(N, a + 1));
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        jumpTo(Math.max(0, a - 1));
      } else if ((e.key === 'Enter' || e.key.toLowerCase() === 'e') && a === N) {
        openComputer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [jumpTo, openComputer, closeComputer]);

  const station = STATIONS[active];
  const inRoom = phase === 'room';
  const showBubble = !walking && inRoom && loaded && !inIntro;

  return (
    <>
      <div className="scroll-track" style={{ height: `${STATIONS.length * 115 + 100}vh` }} />

      <div className={`stage ${inRoom ? '' : 'is-pov'}`}>
        <canvas ref={canvasRef} className="gl" onClick={onCanvasClick} onMouseMove={onCanvasMove} style={{ cursor: hover ? 'pointer' : 'default' }} />

        <div className={`char-el ${facing === -1 ? 'is-left' : ''}`} ref={charRef}>
          <Character pose={pose} uid="room" />
        </div>

        <div className="bubble-anchor" ref={anchorRef}>
          <AnimatePresence mode="wait">
            {showBubble && (
              <motion.div
                key={station.id}
                className="bubble"
                initial={{ opacity: 0, y: 14, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96, transition: { duration: 0.12 } }}
                transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              >
                <Typewriter text={station.line} />
                {active === N && (
                  <button className="bubble-cta" onClick={openComputer}>
                    Log in to the computer ⏎
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="vignette" />
        <div className="grain" />

        <Intro ref={introRef} />

        <Hud visible={inRoom && loaded} intro={inIntro} active={active} reached={reached} dotRef={dotRef} onJump={jumpTo} onSkip={openComputer} />

        <AnimatePresence>{phase === 'computer' && <Computer key="os" onClose={closeComputer} />}</AnimatePresence>
        {phase === 'computer' && <div className="flash" />}
      </div>

      <AnimatePresence>{!(loaded && ready) && <Loader key="loader" onDone={() => setLoaded(true)} skip={reduced} />}</AnimatePresence>
    </>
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
