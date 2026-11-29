import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { FRIENDS, type FriendGroup } from './data';

// Zoomed-in view of a friends photo, with the story behind it.
export function FriendsLightbox({ groups = FRIENDS, group, onClose }: { groups?: FriendGroup[]; group: number; onClose: () => void }) {
  const [gi, setGi] = useState(group);
  const [pi, setPi] = useState(0);
  const g = groups[gi];

  const go = (d: 1 | -1) => {
    // step through every photo, crossing into the next group at the ends
    if (pi + d >= 0 && pi + d < g.photos.length) return setPi(pi + d);
    const ng = (gi + d + groups.length) % groups.length;
    setGi(ng);
    setPi(d === 1 ? 0 : groups[ng].photos.length - 1);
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
        <div className={`fl-tabs ${groups.length < 2 ? 'is-single' : ''}`}>
          {groups.map((f, i) => (
            <button
              key={f.id}
              className={i === gi ? 'is-on' : ''}
              onClick={() => {
                setGi(i);
                setPi(0);
              }}
            >
              {f.title} {f.when && <span>{f.when}</span>}
            </button>
          ))}
        </div>
        <div className="fl-photo">
          <AnimatePresence mode="wait">
            <motion.div key={g.photos[pi]} className="fl-img" initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <ProtectedPhoto src={g.photos[pi]} label={`${g.title}${g.when ? `, ${g.when}` : ''}`} />
            </motion.div>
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
            {g.title} {g.when && <span>· {g.when}</span>}
          </h3>
          <p>{g.story}</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Draws the photo onto a canvas instead of an <img>, so there's no "Save image as",
// no drag-out and no long-press save. (A determined visitor can still screenshot it.)
function ProtectedPhoto({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const cv = ref.current;
      if (!cv) return;
      cv.width = img.naturalWidth;
      cv.height = img.naturalHeight;
      const c = cv.getContext('2d')!;
      c.drawImage(img, 0, 0);
      // a light watermark in the corner
      c.font = `600 ${Math.round(cv.width / 40)}px Poppins, sans-serif`;
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.textAlign = 'right';
      c.fillText('© Kalyan Thiagarajan', cv.width - cv.width / 50, cv.height - cv.width / 50);
    };
    img.src = src;
  }, [src]);
  return <canvas ref={ref} className="fl-canvas" role="img" aria-label={label} />;
}
