import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import {
  User, Briefcase, Crosshair, FolderGit, Trophy, Radio, Power, Mail, Github, Linkedin, Download, MapPin, ExternalLink,
} from 'lucide-react';
import { Character } from './Character';
import { ACCOLADES, ARSENAL, EDUCATION, EXPERIENCE, PROFILE, PROJECTS, STATS } from './data';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'career', label: 'Career', icon: Briefcase },
  { id: 'arsenal', label: 'Arsenal', icon: Crosshair },
  { id: 'contracts', label: 'Projects', icon: FolderGit },
  { id: 'accolades', label: 'Accolades', icon: Trophy },
  { id: 'comms', label: 'Contact', icon: Radio },
] as const;
type TabId = (typeof TABS)[number]['id'];

const BOOT = [
  '0BIT.OS v7 · secure boot',
  '[ OK ] mounting /home/kalyan',
  '[ OK ] loading agent profile: 0bit07',
  '[ OK ] warming up the JVM',
  '[ OK ] connecting to postgres',
  '[ OK ] bug count: down 80%',
  '> welcome back. take a look around.',
];

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.2, 0.9, 0.2, 1] as const } },
};

export function Computer({ onClose }: { onClose: () => void }) {
  const [booted, setBooted] = useState(false);
  const [lines, setLines] = useState(0);
  const [tab, setTab] = useState<TabId>('profile');

  useEffect(() => {
    if (booted) return;
    if (lines >= BOOT.length) {
      const t = setTimeout(() => setBooted(true), 380);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setLines((n) => n + 1), lines === 0 ? 150 : 110);
    return () => clearTimeout(t);
  }, [lines, booted]);

  return (
    <motion.div
      className="os"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.25 } }}
      transition={{ duration: 0.25 }}
    >
      <div className="os-scan" />
      {!booted ? (
        <div className="boot" onClick={() => setBooted(true)}>
          {BOOT.slice(0, lines).map((l, i) => (
            <div key={i} className={l.startsWith('[ OK ]') ? 'ok' : l.startsWith('>') ? 'prompt' : 'head'}>
              {l.startsWith('[ OK ]') ? (
                <>
                  <b>[ OK ]</b>
                  {l.slice(6)}
                </>
              ) : (
                l
              )}
            </div>
          ))}
          <span className="caret-block" />
          <small>click to skip</small>
        </div>
      ) : (
        <div className="os-shell">
          <header className="os-top">
            <div className="os-logo">
              <span>0BIT</span>.OS
            </div>
            <nav className="os-tabs">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button key={t.id} className={tab === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
                    <Icon size={15} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
            <button className="os-exit" onClick={onClose}>
              <Power size={15} />
              <span>Back to room</span>
              <kbd>ESC</kbd>
            </button>
          </header>

          <div className="os-body">
            <AgentCard />
            <main className="os-main">
              <AnimatePresence mode="wait">
                <motion.section
                  key={tab}
                  className="panel"
                  variants={list}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }}
                >
                  {tab === 'profile' && <ProfileTab go={setTab} />}
                  {tab === 'career' && <CareerTab />}
                  {tab === 'arsenal' && <ArsenalTab />}
                  {tab === 'contracts' && <ProjectsTab />}
                  {tab === 'accolades' && <AccoladesTab />}
                  {tab === 'comms' && <CommsTab />}
                </motion.section>
              </AnimatePresence>
            </main>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function AgentCard() {
  return (
    <aside className="agent">
      <div className="agent-portrait">
        <div className="agent-bg">KALYAN</div>
        <Character pose="idle" className="agent-char" uid="agent" />
      </div>
      <div className="agent-info">
        <div className="agent-handle">AGENT // {PROFILE.handle.toUpperCase()}</div>
        <h2>{PROFILE.name}</h2>
        <div className="agent-role">{PROFILE.role}</div>
        <div className="agent-status">
          <i /> Software Developer @ ManageEngine
        </div>
        <div className="agent-loc">
          <MapPin size={14} /> {PROFILE.location} · {PROFILE.relocation}
        </div>
        <div className="agent-links">
          <a href={`mailto:${PROFILE.email}`} aria-label="Email">
            <Mail size={17} />
          </a>
          <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <Linkedin size={17} />
          </a>
          <a href={PROFILE.github} target="_blank" rel="noreferrer" aria-label="GitHub">
            <Github size={17} />
          </a>
          <a className="agent-dl" href={PROFILE.resume} download>
            <Download size={15} /> Résumé
          </a>
        </div>
      </div>
    </aside>
  );
}

function Title({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <motion.div variants={item} className="panel-title">
      <span>{kicker}</span>
      <h2>{children}</h2>
    </motion.div>
  );
}

function CountUp({ value }: { value: string }) {
  const num = parseInt(value, 10);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (Number.isNaN(num)) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      setN(Math.round(num * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [num]);
  if (Number.isNaN(num)) return <>{value}</>;
  return <>{value.replace(String(num), String(n))}</>;
}

function ProfileTab({ go }: { go: (t: TabId) => void }) {
  return (
    <>
      <Title kicker="01 · AGENT PROFILE">Backend engineer who ships</Title>
      <motion.p variants={item} className="lead">
        {PROFILE.summary}
      </motion.p>
      <motion.div variants={item} className="stats">
        {STATS.map((s) => (
          <div key={s.label} className="stat">
            <b>
              <CountUp value={s.value} />
            </b>
            <span>{s.label}</span>
          </div>
        ))}
      </motion.div>
      <motion.div variants={item} className="mission">
        <div className="mission-tag">CURRENT MISSION</div>
        <div className="mission-row">
          <div>
            <h3>Software Developer · ManageEngine Mobile Device Manager Plus</h3>
            <p>High-availability Java services for enrollment and real-time policy enforcement across global iOS and macOS fleets.</p>
          </div>
          <button className="btn btn-red" onClick={() => go('career')}>
            Match history →
          </button>
        </div>
      </motion.div>
      <motion.div variants={item} className="afk">
        <span className="afk-label">AFK</span>
        {['Cycling', 'Football', 'Gym', 'Badminton', 'Sneakers', 'Movies', 'The Weeknd', 'Books', 'Family first'].map((x) => (
          <span key={x} className="chip">
            {x}
          </span>
        ))}
      </motion.div>
    </>
  );
}

function CareerTab() {
  return (
    <>
      <Title kicker="02 · MATCH HISTORY">Career</Title>
      {EXPERIENCE.map((e) => (
        <motion.article variants={item} key={e.company} className="match">
          <div className="match-head">
            <div>
              {e.live && <span className="live">● LIVE</span>}
              <h3>{e.role}</h3>
              <div className="match-co">
                {e.company} <em>· {e.org}</em>
              </div>
            </div>
            <div className="match-when">
              <b>{e.period}</b>
              <span>{e.location}</span>
            </div>
          </div>
          <ol className="rounds">
            {e.points.map(([k, v], i) => (
              <motion.li variants={item} key={k}>
                <span className="round-n">R{i + 1}</span>
                <div>
                  <b>{k}</b>
                  <p>{v}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </motion.article>
      ))}
      <motion.article variants={item} className="match match--past">
        <div className="match-head">
          <div>
            <span className="tagline">TRAINING GROUNDS</span>
            <h3>{EDUCATION.degree}</h3>
            <div className="match-co">{EDUCATION.school}</div>
          </div>
          <div className="match-when">
            <b>{EDUCATION.year}</b>
            <span>Coimbatore, India</span>
          </div>
        </div>
      </motion.article>
    </>
  );
}

function ArsenalTab() {
  return (
    <>
      <Title kicker="03 · LOADOUT">Arsenal</Title>
      <div className="arsenal">
        {ARSENAL.map((g) => (
          <motion.div variants={item} key={g.name} className="weapon">
            <div className="weapon-cls">{g.cls}</div>
            <h3>{g.name}</h3>
            <div className="chips">
              {g.items.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}

function ProjectsTab() {
  return (
    <>
      <Title kicker="04 · CONTRACTS">Projects</Title>
      <div className="projects">
        {PROJECTS.map((p) => (
          <motion.article variants={item} key={p.name} className={`project ${p.featured ? 'is-featured' : ''}`}>
            {p.featured && <span className="featured">FEATURED</span>}
            <div className="project-kind">{p.kind}</div>
            <h3>{p.name}</h3>
            <p>{p.text}</p>
            <div className="chips">
              {p.stack.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          </motion.article>
        ))}
      </div>
      <motion.a variants={item} className="more" href={PROFILE.github} target="_blank" rel="noreferrer">
        More on GitHub <ExternalLink size={14} />
      </motion.a>
    </>
  );
}

function AccoladesTab() {
  return (
    <>
      <Title kicker="05 · CAREER STATS">Accolades</Title>
      <div className="accolades">
        {ACCOLADES.map((a) => (
          <motion.div variants={item} key={a.title} className="accolade">
            <div className={`tier tier--${a.tier.toLowerCase()}`}>{a.tier}</div>
            <div className="accolade-body">
              <div className="accolade-head">
                <h3>{a.title}</h3>
                <span>{a.when}</span>
              </div>
              <p>{a.text}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}

function CommsTab() {
  return (
    <>
      <Title kicker="06 · COMMS">Let's talk</Title>
      <motion.p variants={item} className="lead">
        Looking for a backend or full-stack engineer who cares about reliability, clean design and shipping? My inbox is open.
      </motion.p>
      <motion.a variants={item} className="comms-main" href={`mailto:${PROFILE.email}`}>
        <Mail size={22} />
        <div>
          <small>EMAIL</small>
          <b>{PROFILE.email}</b>
        </div>
        <span>→</span>
      </motion.a>
      <div className="comms-grid">
        <motion.a variants={item} href={PROFILE.linkedin} target="_blank" rel="noreferrer">
          <Linkedin size={20} />
          <div>
            <small>LINKEDIN</small>
            <b>kalyan-thiagarajan-m</b>
          </div>
        </motion.a>
        <motion.a variants={item} href={PROFILE.github} target="_blank" rel="noreferrer">
          <Github size={20} />
          <div>
            <small>GITHUB</small>
            <b>0bit07</b>
          </div>
        </motion.a>
        <motion.a variants={item} href={PROFILE.resume} download>
          <Download size={20} />
          <div>
            <small>RÉSUMÉ</small>
            <b>Download PDF</b>
          </div>
        </motion.a>
      </div>
      <motion.pre variants={item} className="term">
        <span>$</span> ping kalyan --location chennai{'\n'}
        <span className="ok">reply</span> from 0bit07: open to relocation, time=fast
      </motion.pre>
    </>
  );
}
