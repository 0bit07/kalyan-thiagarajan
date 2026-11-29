import type { RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bike, Dumbbell, Footprints, Heart, Headphones, Lightbulb, Monitor, House, FileDown, ChevronsRight } from 'lucide-react';
import { PROFILE, STATIONS } from './data';

const ICONS = [House, Bike, Dumbbell, Footprints, Heart, Headphones, Lightbulb, Monitor];

type Props = {
  visible: boolean;
  intro: boolean;
  active: number;
  reached: number;
  dotRef: RefObject<HTMLDivElement>;
  onJump: (i: number) => void;
  onSkip: () => void;
};

export function Hud({ visible, intro, active, reached, dotRef, onJump, onSkip }: Props) {
  const s = STATIONS[active];
  return (
    <div className={`hud ${visible ? '' : 'is-hidden'} ${intro ? 'is-intro' : ''}`}>
      {/* minimap */}
      <div className="minimap">
        <div className="minimap-head">
          <span>THE DEN</span>
          <span className="minimap-count">
            {String(active + 1).padStart(2, '0')}
            <em>/{String(STATIONS.length).padStart(2, '0')}</em>
          </span>
        </div>
        <div className="minimap-map">
          {STATIONS.map((st, i) => (
            <button
              key={st.id}
              className={`mm-tick ${i <= reached ? 'is-seen' : ''} ${i === active ? 'is-active' : ''}`}
              style={{ left: `${(i / (STATIONS.length - 1)) * 100}%` }}
              onClick={() => onJump(i)}
              aria-label={`Go to ${st.zone}`}
            />
          ))}
          <div className="mm-player" ref={dotRef} />
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={s.zone}
            className="minimap-zone"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
          >
            {s.zone}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* top right actions */}
      <div className="hud-actions">
        <a className="btn btn-ghost" href={PROFILE.resume} download>
          <FileDown size={16} /> <span>Resume PDF</span>
        </a>
        <button className="btn btn-red" onClick={onSkip}>
          <span>Skip to résumé</span> <ChevronsRight size={18} />
        </button>
      </div>

      {/* station card */}
      <div className="card-wrap">
      <AnimatePresence mode="wait">
        {!intro && (
        <motion.aside
          key={s.id}
          className="card"
          initial={{ opacity: 0, x: -40, clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' }}
          animate={{ opacity: 1, x: 0, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }}
          exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }}
          transition={{ duration: 0.45, ease: [0.2, 0.9, 0.2, 1] }}
        >
          <div className="card-key">{s.key}</div>
          <div className="card-body">
            <div className="card-zone">{s.zone}</div>
            <h3>{s.title}</h3>
            <p>{s.tagline}</p>
            <div className="chips">
              {s.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        </motion.aside>
        )}
      </AnimatePresence>
      </div>

      {/* ability bar */}
      <nav className="abilities" aria-label="Room stops">
        {STATIONS.map((st, i) => {
          const Icon = ICONS[i];
          return (
            <button
              key={st.id}
              className={`ability ${i <= reached ? 'is-unlocked' : ''} ${i === active ? 'is-active' : ''}`}
              onClick={() => onJump(i)}
              title={st.title}
            >
              <Icon size={20} strokeWidth={2.2} />
              <span className="ability-key">{st.key}</span>
            </button>
          );
        })}
      </nav>

      <div className="hint">
        <span>SCROLL</span> or <kbd>←</kbd>
        <kbd>→</kbd> to walk · click things
      </div>
    </div>
  );
}
