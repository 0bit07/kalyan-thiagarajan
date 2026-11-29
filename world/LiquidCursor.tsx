import { useEffect, useRef } from 'react';

// A liquid blob cursor drawn on a canvas: a lead drop with a tapering tail that chases it,
// so it reads as one stretchy drop of liquid. It stretches with speed, swells over anything
// clickable (with a short hint), turns into a red reticle inside the résumé OS, and sprays a
// few particles on every click. The blob inverts what's under it so it shows on dark and
// light surfaces. Only on devices with a real mouse; off for reduced motion.

let hint: string | null = null;
/** The 3D room sets this while the pointer is over something clickable. */
export function setCursorHint(text: string | null) {
  hint = text;
}

const TRAIL = 12; // points in the liquid tail

export function LiquidCursor() {
  const blobRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;
    document.documentElement.classList.add('has-liquid');

    const blob = blobRef.current!;
    const spark = sparkRef.current!;
    const bx = blob.getContext('2d')!;
    const sx = spark.getContext('2d')!;
    const size = () => {
      const pr = Math.min(devicePixelRatio, 2);
      for (const [cv, c] of [[blob, bx], [spark, sx]] as const) {
        cv.width = innerWidth * pr;
        cv.height = innerHeight * pr;
        c.setTransform(pr, 0, 0, pr, 0, 0);
      }
    };
    size();

    const mouse = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
    // every tail point is a little mass on a spring pulled toward the point ahead of it
    const pts = Array.from({ length: TRAIL }, () => ({ x: mouse.x, y: mouse.y, vx: 0, vy: 0 }));
    // jelly deformation: stretch follows speed through its own wobbly spring
    let stretch = 0;
    let stretchV = 0;
    let angle = 0;
    let grow = 0;
    let press = 0;
    let os = 0;
    type P = { x: number; y: number; vx: number; vy: number; life: number; r: number; c: string };
    const parts: P[] = [];
    let sparkDirty = false;

    let overDom: string | null = null;
    const domHint = (el: Element | null) => {
      const t = el?.closest('[data-cursor], a, button, .label, [role="button"]') as HTMLElement | null;
      return t ? (t.dataset.cursor ?? '') : null;
    };
    const move = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!mouse.seen) pts.forEach((p) => ((p.x = mouse.x), (p.y = mouse.y), (p.vx = 0), (p.vy = 0)));
      mouse.seen = true;
      overDom = domHint(e.target as Element);
    };
    const down = (e: PointerEvent) => {
      press = 1;
      const red = document.documentElement.dataset.cursorMode === 'os';
      const cols = red ? ['#FF4655', '#FF8A93', '#ECE8E1'] : ['#F3E9D6', '#E0453A', '#F5C542'];
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 90 + Math.random() * 220;
        parts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 1, r: 1.5 + Math.random() * 2.5, c: cols[i % cols.length] });
      }
    };
    const leave = () => (mouse.seen = false);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', down, { passive: true });
    document.addEventListener('pointerleave', leave);
    addEventListener('resize', size);

    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // springs, stepped at a fixed 240 Hz so the motion stays smooth at any frame rate
      const head = pts[0];
      let steps = Math.max(1, Math.round(dt * 240));
      const h = dt / steps;
      while (steps--) {
        // head: soft, slightly under-damped spring to the pointer (a touch of overshoot)
        head.vx += ((mouse.x - head.x) * 520 - head.vx * 30) * h;
        head.vy += ((mouse.y - head.y) * 520 - head.vy * 30) * h;
        head.x += head.vx * h;
        head.y += head.vy * h;
        // tail: each point chases the one ahead, looser toward the end so it whips and curls
        for (let i = 1; i < TRAIL; i++) {
          const a = pts[i - 1];
          const p = pts[i];
          const k = 900 - i * 45;
          const d = 26 + i * 0.6;
          p.vx += ((a.x - p.x) * k - (p.vx - a.vx) * d) * h;
          p.vy += ((a.y - p.y) * k - (p.vy - a.vy) * d) * h;
          p.x += p.vx * h;
          p.y += p.vy * h;
          // rope limit: a segment can only stretch so far, which keeps the drop compact
          const dx = p.x - a.x;
          const dy = p.y - a.y;
          const dl = Math.hypot(dx, dy);
          const SEG = 7;
          if (dl > SEG) {
            p.x = a.x + (dx / dl) * SEG;
            p.y = a.y + (dy / dl) * SEG;
          }
        }
      }
      const vx = head.vx;
      const vy = head.vy;
      const spd = Math.hypot(vx, vy);
      // jelly: stretch springs toward the speed and wobbles back when you stop
      const want = Math.min(0.9, spd / 2200);
      stretchV += ((want - stretch) * 260 - stretchV * 11) * dt;
      stretch += stretchV * dt;
      if (spd > 30) {
        const a = Math.atan2(vy, vx);
        let da = a - angle;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        angle += da * (1 - Math.pow(0.0001, dt));
      }
      const target = hint ?? overDom;
      grow += ((target !== null ? 1 : 0) - grow) * (1 - Math.pow(0.0008, dt));
      press += (0 - press) * (1 - Math.pow(0.003, dt));
      os += ((document.documentElement.dataset.cursorMode === 'os' ? 1 : 0) - os) * (1 - Math.pow(0.01, dt));
      blob.style.mixBlendMode = os > 0.5 ? 'normal' : 'difference';

      // ---- blob: tapering tail of circles from the last trail point up to the head
      bx.clearRect(0, 0, innerWidth, innerHeight);
      if (mouse.seen) {
        const R = 11 + grow * 17 - press * 3;
        const col = os > 0.5 ? '#FF4655' : '#F3E9D6';
        bx.fillStyle = col;
        // smooth Catmull-Rom curve through the tail points, drawn as a tapering ribbon of circles
        const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
          0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
        const at = (i: number) => pts[Math.max(0, Math.min(TRAIL - 1, i))];
        // sample the centreline, then fill one continuous tapered outline around it
        const samples = 40;
        const cx: number[] = [];
        const cy: number[] = [];
        const cw: number[] = [];
        for (let s = 0; s <= samples; s++) {
          const u = s / samples; // 0 = tail end, 1 = head
          const f = (1 - u) * (TRAIL - 1);
          const i = Math.min(TRAIL - 2, Math.floor(f));
          const t = f - i;
          cx.push(cr(at(i - 1).x, at(i).x, at(i + 1).x, at(i + 2).x, t));
          cy.push(cr(at(i - 1).y, at(i).y, at(i + 1).y, at(i + 2).y, t));
          cw.push(R * (0.1 + 0.9 * Math.pow(u, 1.4)) * (1 - grow * 0.4 * (1 - u)));
        }
        const L: [number, number][] = [];
        const Rr: [number, number][] = [];
        for (let s = 0; s <= samples; s++) {
          const a = Math.max(0, s - 1);
          const b = Math.min(samples, s + 1);
          let nx = -(cy[b] - cy[a]);
          let ny = cx[b] - cx[a];
          const nl = Math.hypot(nx, ny) || 1;
          nx /= nl;
          ny /= nl;
          L.push([cx[s] + nx * cw[s], cy[s] + ny * cw[s]]);
          Rr.push([cx[s] - nx * cw[s], cy[s] - ny * cw[s]]);
        }
        bx.beginPath();
        bx.moveTo(L[0][0], L[0][1]);
        for (let s = 1; s <= samples; s++) bx.lineTo(L[s][0], L[s][1]);
        for (let s = samples; s >= 0; s--) bx.lineTo(Rr[s][0], Rr[s][1]);
        bx.closePath();
        bx.fill();
        bx.beginPath();
        bx.arc(cx[0], cy[0], Math.max(0.6, cw[0]), 0, Math.PI * 2);
        bx.fill();
        // head: an ellipse squashed along the direction of travel
        bx.save();
        bx.translate(head.x, head.y);
        bx.rotate(angle);
        bx.scale(1 + stretch * 0.9, 1 - stretch * 0.35);
        bx.beginPath();
        bx.arc(0, 0, R, 0, Math.PI * 2);
        if (os > 0.5) {
          bx.lineWidth = 2.5;
          bx.strokeStyle = col;
          bx.stroke();
          bx.beginPath();
          bx.arc(0, 0, 2.5, 0, Math.PI * 2);
          bx.fill();
        } else bx.fill();
        bx.restore();
        // a tiny exact dot so clicks stay precise while the blob flows behind
        if (os < 0.5) {
          bx.beginPath();
          bx.arc(mouse.x, mouse.y, 2.2, 0, Math.PI * 2);
          bx.fill();
        }
      }
      if (label.current) {
        label.current.textContent = target || '';
        label.current.style.opacity = mouse.seen && target ? String(Math.min(1, grow * 1.4)) : '0';
        label.current.style.transform = `translate3d(${head.x}px, ${head.y}px, 0) translate(-50%, -50%)`;
      }

      // ---- click sparks (only touch the canvas while there are some)
      if (parts.length || sparkDirty) sx.clearRect(0, 0, innerWidth, innerHeight);
      sparkDirty = parts.length > 0;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt * 1.6;
        if (p.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        p.vx *= Math.pow(0.08, dt);
        p.vy = p.vy * Math.pow(0.08, dt) + 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        sx.globalAlpha = p.life;
        sx.fillStyle = p.c;
        sx.beginPath();
        sx.arc(p.x, p.y, p.r * (0.6 + p.life * 0.4), 0, Math.PI * 2);
        sx.fill();
      }
      sx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', down);
      document.removeEventListener('pointerleave', leave);
      removeEventListener('resize', size);
      document.documentElement.classList.remove('has-liquid');
    };
  }, []);

  return (
    <>
      <canvas className="liquid-blob" ref={blobRef} aria-hidden="true" />
      <canvas className="liquid-sparks" ref={sparkRef} aria-hidden="true" />
      <div className="liquid-label" ref={label} aria-hidden="true" />
    </>
  );
}
