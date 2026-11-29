import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { FRIENDS } from './data';

// Zoomed-in view of a friends photo, with the story behind it.
export function FriendsLightbox({ group, onClose }: { group: number; onClose: () => void }) {
  const [gi, setGi] = useState(group);
  const [pi, setPi] = useState(0);
  const g = FRIENDS[gi];

  const go = (d: 1 | -1) => {
    // step through every photo, crossing into the next group at the ends
    if (pi + d >= 0 && pi + d < g.photos.length) return setPi(pi + d);
    const ng = (gi + d + FRIENDS.length) % FRIENDS.length;
    setGi(ng);
    setPi(d === 1 ? 0 : FRIENDS[ng].photos.length - 1);
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  return (
    <motion.div className="fl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="fl-card"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="fl-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <div className="fl-tabs">
          {FRIENDS.map((f, i) => (
            <button
              key={f.id}
              className={i === gi ? 'is-on' : ''}
              onClick={() => {
                setGi(i);
                setPi(0);
              }}
            >
              {f.title} <span>{f.when}</span>
            </button>
          ))}
        </div>
        <div className="fl-photo">
          <AnimatePresence mode="wait">
            <motion.img
              key={g.photos[pi]}
              src={g.photos[pi]}
              alt={`${g.title}, ${g.when}`}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            />
          </AnimatePresence>
          <button className="fl-nav fl-prev" onClick={() => go(-1)} aria-label="Previous photo">
            <ChevronLeft size={22} />
          </button>
          <button className="fl-nav fl-next" onClick={() => go(1)} aria-label="Next photo">
            <ChevronRight size={22} />
          </button>
          {g.photos.length > 1 && (
            <div className="fl-dots">
              {g.photos.map((_, i) => (
                <i key={i} className={i === pi ? 'on' : ''} />
              ))}
            </div>
          )}
        </div>
        <div className="fl-text">
          <div className="fl-kicker">{g.where}</div>
          <h3>
            {g.title} <span>· {g.when}</span>
          </h3>
          <p>{g.story}</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
