// All copy and coordinates for the room + computer live here.

// ---- Isometric room layout. Floor y=0. Room spans x,z in [-6, 6].
// Walls: left wall at x=-6, right (back) wall at z=-6. Camera looks from +x,+y,+z.
export type V3 = [number, number, number];

export type Station = {
  id: string;
  label: string; // hotspot label
  side: 'left' | 'right' | 'top' | 'bottom';
  feet: [number, number]; // where Kalyan stands (x, z)
  anchor: V3; // hotspot ring position
  title: string;
  tagline: string;
  line: string; // what Kalyan says
  tags: string[];
  cta?: 'computer';
};

export const CHAR_HEIGHT = 1.85;
export const SPAWN: [number, number] = [0.4, 0.8];

export const STATIONS: Station[] = [
  {
    id: 'desk',
    label: 'WORK DESK',
    side: 'left',
    feet: [-3.9, 3.4],
    anchor: [-5.3, 1.1, 3.4],
    title: 'Where the work happens',
    tagline: 'Software Developer · ManageEngine (Zoho)',
    line: "This is my battle station. Java services by day, side projects by night. Click the laptop, I'll show you what I've built.",
    tags: ['Java', 'Python', 'Distributed systems'],
    cta: 'computer',
  },
  {
    id: 'ideas',
    label: 'IDEA BOARD',
    side: 'left',
    feet: [-4.4, 1.6],
    anchor: [-5.95, 2.4, 2.6],
    title: 'Plan → Build → Ship',
    tagline: 'Ideas never stay on the wall for long',
    line: 'New ideas land on this board. I plan them, then I can\'t stop until they\'re built.',
    tags: ['Side projects', 'Product thinking', 'Shipping'],
  },
  {
    id: 'bike',
    label: "THE H'NESS",
    side: 'right',
    feet: [2.75, -1.85],
    anchor: [4.0, 1.15, -2.6],
    title: "Honda H'ness CB350",
    tagline: 'Full glossy black. My favourite thing with an engine.',
    line: "Meet my H'ness. Glossy black, that thump, open roads. Best way to clear my head.",
    tags: ['Motorcycles', 'Weekend rides', 'Glossy black'],
  },
  {
    id: 'bed',
    label: 'THE BED',
    side: 'top',
    feet: [-3.0, -2.3],
    anchor: [-4.6, 0.85, -2.3],
    title: 'Recharge station',
    tagline: 'Big rides and late deploys all end here',
    line: "Yes, I do sleep. Long rides, heavy sessions and late debugging nights all end right here. Best ideas show up just before I doze off.",
    tags: ['Sleep', 'Recovery', 'Late-night ideas'],
  },
  {
    id: 'squad',
    label: 'MY SQUAD',
    side: 'left',
    feet: [-3.4, -4.3],
    anchor: [-3.9, 2.6, -5.95],
    title: 'My squad',
    tagline: 'The people I play for',
    line: 'Dad, Mum, my sister, Grandma, Grandpa and my girlfriend. Everything I build, I build for them.',
    tags: ['Dad', 'Mum', 'Sister', 'Grandma', 'Grandpa', 'Girlfriend'],
  },
  {
    id: 'friends',
    label: 'MY PEOPLE',
    side: 'bottom',
    feet: [0.7, -4.35],
    anchor: [0.7, 0.95, -5.6],
    title: 'The people who made me',
    tagline: 'School, college and work',
    line: "These frames are my people: school, college and the Zoho crew. Click a photo and I'll tell you about them.",
    tags: ['SRV Boys', 'SKCT', 'Team Zoho'],
  },
  {
    id: 'music',
    label: 'MUSIC CORNER',
    side: 'right',
    feet: [-1.0, -4.2],
    anchor: [-1.4, 1.1, -5.5],
    title: 'Movies · Books · The Weeknd',
    tagline: 'Headphones on. Always.',
    line: 'Vinyl spinning, The Weeknd on repeat, a movie or a book after. My grey over-ears basically live on me.',
    tags: ['The Weeknd', 'Movies', 'Reading', 'Over-ear always'],
  },
  {
    id: 'shelves',
    label: 'THE SHELVES',
    side: 'right',
    feet: [2.6, -4.0],
    anchor: [3.6, 1.3, -5.45],
    title: 'Sneakerhead',
    tagline: 'Every pair has a story',
    line: "Okay, I might have a slight shoe problem. Don't count them. Please.",
    tags: ['Sneakers', 'Fits', 'Collecting'],
  },
  {
    id: 'sports',
    label: 'SPORTS',
    side: 'right',
    feet: [3.0, 0.2],
    anchor: [4.2, 0.4, 0.8],
    title: 'Cycling · Football · Badminton',
    tagline: 'If there is a game, count me in',
    line: 'Weekend rides, five-a-side football, a shuttle smash after work. Kick that ball, go on.',
    tags: ['Road cycling', 'Football', 'Badminton'],
  },
  {
    id: 'gym',
    label: 'HOME GYM',
    side: 'bottom',
    feet: [1.4, 2.6],
    anchor: [2.4, 0.6, 3.6],
    title: 'Gym guy',
    tagline: 'Show up. Add a rep. Repeat.',
    line: 'The gym is non-negotiable. Same habit I bring to code: show up every day and get a little better.',
    tags: ['Strength training', 'Consistency', 'Discipline'],
  },
];

export const PROFILE = {
  name: 'Kalyan Thiagarajan Manivannan',
  short: 'Kalyan',
  handle: '0bit07',
  role: 'Software Developer · Java & Python',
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

// Friends on the sideboard. Click a frame (or a chip on the card) to open the photo with its story.
export type FriendGroup = { id: string; title: string; when: string; where: string; photos: string[]; story: string };
export const FRIENDS: FriendGroup[] = [
  {
    id: 'srv',
    title: 'SRV Boys',
    when: '2016 – 2020',
    where: 'School',
    photos: ['/friends/srv-1.jpg', '/friends/srv-2.jpg'],
    story:
      "My school gang. Four years of growing up together, and we never really stopped. Late-night hangouts, hill trips, and a group chat that never goes quiet. They're still the first people I call.",
  },
  {
    id: 'skct',
    title: 'SKCT',
    when: '2020 – 2024',
    where: 'College · Sri Krishna College of Technology',
    photos: ['/friends/skct.jpg'],
    story:
      'Engineering with this lot was never boring. Project deadlines, last-minute builds, trips and a lot of laughing at things only we found funny. Four years that taught me how to build with people.',
  },
  {
    id: 'zoho',
    title: 'Team Zoho',
    when: '2024',
    where: 'Work · ManageEngine, Zoho Corporation',
    photos: ['/friends/zoho.jpg'],
    story:
      'The crew I ship with at Zoho. Code reviews and production fixes during the week, team outings like this one when we get the chance. Good engineers, better people.',
  },
];

// Her photos open from the heart on the family wall.
export const US: FriendGroup[] = [
  {
    id: 'us',
    title: 'Us',
    when: '',
    where: 'My girlfriend',
    photos: ['/us/2.jpg', '/us/1.jpg', '/us/3.jpg', '/us/4.jpg'],
    story:
      "My favourite person. Theme parks, long drives, mirror selfies and quiet evenings: she's in all my best memories, and she's the reason I keep pushing to be better.",
  },
];
