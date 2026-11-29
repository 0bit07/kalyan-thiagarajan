import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

const TIPS = [
  'Tip: the football is kickable.',
  'Tip: WASD or click the floor to walk around.',
  'Tip: Work, Projects and Resume are in the top right.',
  "Tip: click the H'ness.",
];

export function Loader({ onDone, skip }: { onDone: () => void; skip: boolean }) {
  const [pct, setPct] = useState(0);
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (skip) {
      done.current();
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const v = Math.min(100, ((t - start) / 1500) * 100);
      setPct(v);
      if (v < 100) raf = requestAnimationFrame(tick);
      else setTimeout(() => done.current(), 250);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [skip]);

  return (
    <motion.div
      className="loader"
      onClick={onDone}
      exit={{ clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)', transition: { duration: 0.6, ease: [0.7, 0, 0.2, 1] } }}
    >
      <div className="loader-inner">
        <div className="loader-label">LOADING</div>
        <div className="loader-title">THE DEN</div>
        <div className="loader-sub">Kalyan Thiagarajan · tidying up the room (a little)</div>
        <div className="loader-bar">
          <i style={{ width: `${pct}%` }} />
        </div>
        <div className="loader-row">
          <span>{tip}</span>
          <span>{Math.round(pct)}%</span>
        </div>
      </div>
    </motion.div>
  );
}
