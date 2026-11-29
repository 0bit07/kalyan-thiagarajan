import { useEffect, useRef } from 'react';

// Landing-page background: a field of cream/red specks that scatter away from the pointer
// and spring back home, with a soft ink trail that swirls and fades behind the cursor.
// Runs only while the landing page is up; still frame for reduced motion.
export function LandingFX() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    type Dot = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; r: number; c: string; tw: number };
    let dots: Dot[] = [];
    type Ink = { x: number; y: number; vx: number; vy: number; life: number; r: number; hue: 0 | 1 };
    const ink: Ink[] = [];
    const m = { x: -9999, y: -9999, px: -9999, py: -9999, active: false };

    const build = () => {
      const pr = Math.min(devicePixelRatio, 2);
      const box = cv.getBoundingClientRect();
      W = box.width;
      H = box.height;
      cv.width = W * pr;
      cv.height = H * pr;
      ctx.setTransform(pr, 0, 0, pr, 0, 0);
      const gap = W < 700 ? 30 : 26;
      dots = [];
      for (let y = gap / 2; y < H; y += gap)
        for (let x = gap / 2; x < W; x += gap) {
          if (Math.random() < 0.45) continue;
          const hx = x + (Math.random() - 0.5) * gap * 0.8;
          const hy = y + (Math.random() - 0.5) * gap * 0.8;
          const red = Math.random() < 0.12;
          dots.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, r: red ? 1.6 : 0.8 + Math.random() * 1.1, c: red ? '255,70,85' : '243,233,214', tw: Math.random() * 6 });
        }
    };
    build();

    const move = (x: number, y: number) => {
      const box = cv.getBoundingClientRect();
      m.x = x - box.left;
      m.y = y - box.top;
      if (!m.active) {
        m.px = m.x;
        m.py = m.y;
      }
      m.active = true;
    };
    const pm = (e: PointerEvent) => move(e.clientX, e.clientY);
    const tm = (e: TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY);
    addEventListener('pointermove', pm, { passive: true });
    addEventListener('touchmove', tm, { passive: true });
    addEventListener('resize', build);

    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);

      // ink: drop blobs along the pointer path, let them drift, swell and fade
      if (m.active && !reduced) {
        const d = Math.hypot(m.x - m.px, m.y - m.py);
        const n = Math.min(6, Math.floor(d / 10));
        for (let i = 0; i < n; i++) {
          const k = i / Math.max(1, n);
          ink.push({
            x: m.px + (m.x - m.px) * k,
            y: m.py + (m.y - m.py) * k,
            vx: (m.x - m.px) * 0.6 + (Math.random() - 0.5) * 30,
            vy: (m.y - m.py) * 0.6 + (Math.random() - 0.5) * 30,
            life: 1,
            r: 10 + Math.random() * 14,
            hue: Math.random() < 0.35 ? 1 : 0,
          });
        }
        m.px = m.x;
        m.py = m.y;
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = ink.length - 1; i >= 0; i--) {
        const p = ink[i];
        p.life -= dt * 0.7;
        if (p.life <= 0) {
          ink.splice(i, 1);
          continue;
        }
        // a gentle curl so the trail swirls instead of just fading
        const curl = Math.sin(p.y * 0.012 + t * 1.3) * 40;
        p.vx = p.vx * Math.pow(0.12, dt) + curl * dt;
        p.vy = p.vy * Math.pow(0.12, dt) + Math.cos(p.x * 0.012 + t) * 40 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += dt * 26;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        const a = p.life * p.life * 0.16;
        g.addColorStop(0, p.hue ? `rgba(255,70,85,${a})` : `rgba(243,233,214,${a * 0.8})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // particle field: pushed away from the pointer, springs back home
      const R = 130;
      for (const p of dots) {
        if (!reduced) {
          const dx = p.x - m.x;
          const dy = p.y - m.y;
          const dd = dx * dx + dy * dy;
          if (dd < R * R && dd > 0.01) {
            const d = Math.sqrt(dd);
            const f = (1 - d / R) * 1400;
            p.vx += (dx / d) * f * dt;
            p.vy += (dy / d) * f * dt;
          }
          p.vx += (p.hx - p.x) * 9 * dt;
          p.vy += (p.hy - p.y) * 9 * dt;
          p.vx *= Math.pow(0.02, dt);
          p.vy *= Math.pow(0.02, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        const off = Math.min(1, Math.hypot(p.x - p.hx, p.y - p.hy) / 40);
        const a = 0.22 + off * 0.6 + Math.sin(t * 1.5 + p.tw) * 0.08;
        ctx.fillStyle = `rgba(${p.c},${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + off * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', pm);
      removeEventListener('touchmove', tm);
      removeEventListener('resize', build);
    };
  }, []);

  return <canvas ref={ref} className="landing-fx" aria-hidden="true" />;
}
