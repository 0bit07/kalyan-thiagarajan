// All copy and coordinates for the room + computer live here.

// ---- 3D room layout (metres-ish). Floor y=0. Walls: left x=-8, back z=-5, right x=8.
export type V3 = [number, number, number];

export type Station = {
  id: string;
  key: string;
  feet: V3; // where the character stops
  cam: V3; // camera position while here
  look: V3; // camera target while here
  zone: string;
  title: string;
  tagline: string;
  line: string;
  tags: string[];
};

export const CHAR_HEIGHT = 1.82;

export const STATIONS: Station[] = [
  {
    id: 'spawn',
    key: '01',
    feet: [-6.3, 0, 3.7],
    cam: [-2.0, 2.0, 6.2],
    look: [-7.2, 1.45, 2.6],
    zone: 'SPAWN · WINDOW',
    title: 'Welcome in',
    tagline: 'Chennai, India · open to relocation',
    line: "Hey, I'm Kalyan. Welcome to my room. Excuse the mess, I'll show you around.",
    tags: ['Backend engineer', 'Night owl', 'Chennai'],
  },
  {
    id: 'sports',
    key: 'Q',
    feet: [-6.2, 0, 1.0],
    cam: [-2.2, 2.0, 3.0],
    look: [-7.2, 1.2, -0.4],
    zone: 'PEDAL BAY',
    title: 'Cycling · Football · Badminton',
    tagline: 'Anything that makes me sweat and smile',
    line: 'Weekend rides, five-a-side football, a shuttle smash after work. If there is a game, count me in.',
    tags: ['Road cycling', 'Football', 'Badminton'],
  },
  {
    id: 'gym',
    key: 'E',
    feet: [-4.5, 0, -3.5],
    cam: [-3.4, 2.1, 1.0],
    look: [-5.6, 1.3, -4.4],
    zone: 'IRON PIT',
    title: 'Gym guy',
    tagline: 'Show up. Add a rep. Repeat.',
    line: 'The gym is non-negotiable. Same habit I bring to code: show up every day and get a little better.',
    tags: ['Strength training', 'Consistency', 'Discipline'],
  },
  {
    id: 'shoes',
    key: 'C',
    feet: [-1.9, 0, -3.5],
    cam: [-1.7, 2.0, 0.9],
    look: [-2.9, 1.4, -4.6],
    zone: 'SOLE STASH',
    title: 'Sneakerhead',
    tagline: 'Every pair has a story',
    line: "Okay, I might have a slight shoe problem. Don't count them. Please.",
    tags: ['Sneakers', 'Fits', 'Collecting'],
  },
  {
    id: 'family',
    key: '♥',
    feet: [2.3, 0, -3.5],
    cam: [1.6, 2.0, 0.9],
    look: [0.6, 1.7, -4.6],
    zone: 'SQUAD WALL',
    title: 'My squad',
    tagline: 'The people I play for',
    line: 'My squad. Dad, Mum, my sister, Grandma, Grandpa and my girlfriend. Everything I build, I build for them.',
    tags: ['Dad', 'Mum', 'Sister', 'Grandma', 'Grandpa', 'Girlfriend'],
  },
  {
    id: 'chill',
    key: 'X',
    feet: [6.3, 0, -3.4],
    cam: [5.0, 2.0, 1.0],
    look: [4.6, 1.4, -4.6],
    zone: 'CHILL ZONE',
    title: 'Movies · Books · The Weeknd',
    tagline: 'Headphones on. Always.',
    line: 'Movie nights, a book now and then, and The Weeknd on repeat. These grey headphones basically live on my head.',
    tags: ['Movies', 'Reading', 'The Weeknd', 'Over-ear always'],
  },
  {
    id: 'ideas',
    key: 'Z',
    feet: [6.5, 0, -1.3],
    cam: [2.4, 2.0, 0.6],
    look: [7.6, 1.6, -2.6],
    zone: 'IDEA LAB',
    title: 'Plan → Build → Ship',
    tagline: 'Ideas do not stay on the wall for long',
    line: 'This wall is where new ideas land. I plan them, then I cannot stop until they are built.',
    tags: ['Side projects', 'Product thinking', 'Shipping'],
  },
  {
    id: 'desk',
    key: '⏎',
    feet: [6.2, 0, 2.2],
    cam: [2.6, 2.0, 3.6],
    look: [7.6, 1.25, 0.5],
    zone: 'COMMAND DESK',
    title: 'Where the work happens',
    tagline: 'Click the monitor to log in',
    line: 'And this is where the real work happens. Click the monitor, I will show you what I have built.',
    tags: ['Java', 'Python', 'Distributed systems'],
  },
];


export const PROFILE = {
  name: 'Kalyan Thiagarajan Manivannan',
  short: 'Kalyan',
  handle: '0bit07',
  role: 'Backend & Full-Stack Software Engineer',
  location: 'Chennai, Tamil Nadu, India',
  relocation: 'Open to relocation',
  email: 'kalyanthiagarajanm@gmail.com',
  github: 'https://github.com/0bit07',
  linkedin: 'https://www.linkedin.com/in/kalyan-thiagarajan-m',
  resume: '/Kalyan_Thiagarajan_Resume.pdf',
  summary:
    'Backend and full-stack engineer with 2+ years building scalable, high-reliability enterprise software in Java and Python. At ManageEngine (Zoho Corporation) I architect modular backend services, tune relational schemas and ship low-latency REST APIs. Strong on distributed systems, OO design patterns, concurrency and application security.',
};

export const STATS = [
  { value: '2+', label: 'Years in production' },
  { value: '80%', label: 'Fewer product bugs' },
  { value: 'CTF', label: 'Zoho Security finalist' },
  { value: 'Java', label: 'Main · Python secondary' },
];

export const EXPERIENCE = [
  {
    role: 'Software Developer',
    company: 'ManageEngine · Mobile Device Manager Plus',
    org: 'Zoho Corporation',
    period: 'Jul 2024 — Present',
    location: 'Chennai, India',
    live: true,
    points: [
      ['Enterprise backend', 'Design, build and maintain high-availability device management modules in Java: real-time policy enforcement, device enrollment and high-concurrency workflows across global iOS, macOS and enterprise fleets.'],
      ['API & architecture', 'Architected modular RESTful services and internal microservice integrations, improving maintainability, extensibility and throughput across product teams.'],
      ['Database optimisation', 'Designed normalised relational schemas and tuned complex SQL, cutting API latency and keeping transactions consistent under heavy load.'],
      ['Quality & delivery', 'Peer code reviews, technical design specs and JUnit / Mockito test suites, contributing to an 80% reduction in product bugs.'],
      ['Collaboration', 'Work with product, QA and security to scope requirements, clear production bottlenecks and roll features out iteratively.'],
    ],
  },
];

export const EDUCATION = {
  degree: 'B.E. Computer Science and Engineering',
  school: 'Sri Krishna College of Technology, Coimbatore',
  year: 'Graduated 2024',
};

export const ARSENAL = [
  { cls: 'PRIMARY', name: 'Languages', items: ['Java · Core, Multithreading, JVM', 'Python', 'JavaScript / TypeScript', 'SQL'] },
  { cls: 'TACTICAL', name: 'Backend & Frameworks', items: ['Spring Boot', 'Microservices', 'FastAPI · Uvicorn', 'Node.js', 'REST APIs', 'Webhooks'] },
  { cls: 'SUPPORT', name: 'Data & Caching', items: ['PostgreSQL', 'MySQL', 'H2', 'Supabase', 'Schema design', 'Caching'] },
  { cls: 'UTILITY', name: 'DevOps & Testing', items: ['Docker', 'Git', 'CI/CD', 'Linux', 'Railway', 'Vercel', 'JUnit', 'Mockito'] },
  { cls: 'RECON', name: 'Architecture & Security', items: ['GoF design patterns', 'Distributed systems', 'Concurrency', 'App security · OWASP', 'Reverse engineering · Ghidra', 'HTTP/S & load balancing'] },
  { cls: 'SIDEARM', name: 'Frontend & Design', items: ['React', 'Remotion', 'Figma', 'UI asset systems'] },
];

export const PROJECTS = [
  {
    name: 'Bharat Voice AI',
    kind: 'Real-time WhatsApp voice assistant',
    stack: ['Python', 'FastAPI', 'Uvicorn', 'WhatsApp Cloud API', 'Webhooks'],
    text: 'Async, low-latency webhook server for real-time audio ingestion, speech orchestration and conversational AI replies over WhatsApp. Resilient error handling, payload validation and non-blocking I/O across external APIs.',
    featured: true,
  },
  {
    name: 'E-Commerce Distributed Architecture Suite',
    kind: 'Fault-tolerant microservices backend',
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker'],
    text: 'Distributed transaction management, connection pooling and caching for high-volume order processing. Containerised multi-service deploys with strict separation of concerns and GoF patterns.',
    featured: true,
  },
  {
    name: 'AI Workflow & Automation Prototypes',
    kind: 'Backend experiments',
    stack: ['FastAPI', 'Node.js', 'React', 'Docker'],
    text: 'Pet projects exploring distributed API gateways, containerised deployments and AI-driven backend workflows.',
    featured: true,
  },
  {
    name: 'Find Your Turf',
    kind: 'Mobile app',
    stack: ['Cross-platform', 'App Store', 'Play Store'],
    text: 'End-to-end release preparation and cross-platform publishing workflows for iOS and Android.',
    featured: false,
  },
  {
    name: 'Fitzen',
    kind: 'Gym app UI & visual suite',
    stack: ['UI/UX', 'Vector systems'],
    text: 'Full visual identity: app and adaptive icons, splash, auth hero and empty states in charcoal and papaya orange.',
    featured: false,
  },
  {
    name: 'Social Deception Game',
    kind: 'Online party game art',
    stack: ['Game UI', 'Asset design'],
    text: 'Role and policy cards, casino-style boards and a cast of neo-noir character avatars.',
    featured: false,
  },
];

export const ACCOLADES = [
  { tier: 'FINALIST', title: 'Zoho Security Capture The Flag', when: 'Oct 2025', text: 'Top finalist across web exploitation, blind SQL injection, directory traversal, steganography and V8/d8 reverse engineering with Ghidra.' },
  { tier: 'CERTIFIED', title: 'Anthropic · Claude Code in Action', when: 'Mar 2026', text: 'Model Context Protocol, tool search and deterministic hooks for structured AI workflows.' },
  { tier: 'CERTIFIED', title: 'Anthropic · AI Fluency: Foundations', when: 'Mar 2026', text: 'The 4D AI fluency framework for working with AI systems.' },
  { tier: 'COMPLETED', title: 'Qualcomm Academy', when: 'Mar 2026', text: 'Technical course enrolment and training.' },
  { tier: 'RECRUITER', title: 'Campus recruitment for ManageEngine', when: '2025', text: 'Represented ManageEngine in campus technical hiring drives, including Coimbatore.' },
  { tier: 'COMMUNITY', title: 'GDG DevFest Chennai', when: '2025 · 2026', text: 'DevFest 2025 at IIT Madras Research Park and GDG DevFest Chennai 2026.' },
];
