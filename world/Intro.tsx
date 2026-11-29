import { forwardRef } from 'react';
import { PROFILE } from './data';

// Agent-select style title card shown over the zoomed-in character.
export const Intro = forwardRef<HTMLDivElement>(function Intro(_, ref) {
  return (
    <div className="intro" ref={ref}>
      <div className="intro-stripes" />
      <div className="intro-left">
        <div className="intro-tag">
          <span className="dot" /> AGENT // {PROFILE.handle.toUpperCase()}
        </div>
        <h1 className="intro-name" data-text="KALYAN">
          KALYAN
        </h1>
        <div className="intro-sub">THIAGARAJAN MANIVANNAN</div>
        <div className="intro-meta">
          <div>
            <small>ROLE</small>
            <b>Backend Engineer</b>
          </div>
          <div>
            <small>BASE</small>
            <b>ManageEngine · Zoho</b>
          </div>
          <div>
            <small>ORIGIN</small>
            <b>Chennai, IN</b>
          </div>
        </div>
        <p className="intro-copy">
          Builds high-concurrency Java services by day. Rides, lifts and collects sneakers the rest of the time. Come inside.
        </p>
      </div>
      <div className="scroll-cue">
        <span>SCROLL TO ENTER</span>
        <i />
      </div>
    </div>
  );
});
