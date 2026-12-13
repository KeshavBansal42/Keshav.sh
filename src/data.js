export const PROFILE = {
  name: 'Keshav Bansal',
  role: 'Student and Developer',
  bio: 'Student and Developer who builds across the whole stack — browser, server, database, and the odd bit of systems-level code. I like shipping things that actually run, from real-time apps to CLI tools.',
  location: 'IIT Roorkee',
  email: 'keshavbansal9a@gmail.com',
  github: 'https://github.com/KeshavBansal42',
  linkedin: 'https://www.linkedin.com/in/keshav-bansal-559788372',
}

export const PROJECTS = [
  {
    id: 'lords-of-larceny',
    name: 'Lords of Larceny',
    tagline: "Real-time strategy in the browser with a WebGL client and Go API.",
    description:
      'Real-time strategy built as a production-style full-stack system: a Pixi.js WebGL game client, authenticated Go API, and containerized Postgres persistence.',
    stack: ['React', 'TypeScript', 'Pixi.js', 'Go', 'PostgreSQL', 'Docker'],
    link: 'https://github.com/KeshavBansal42/Lords_of_Larceny',
    index: '01',
  },
  {
    id: 'gotorrent',
    name: 'goTorrent',
    tagline: "A BitTorrent client I wrote from scratch in Go.",
    description:
      'Parses bencode and torrent/magnet metadata, discovers and handshakes with peers, and downloads files concurrently across goroutines — a deep dive into networking and concurrency.',
    stack: ['Go', 'Networking', 'Concurrency', 'BitTorrent Protocol'],
    link: 'https://github.com/KeshavBansal42/goTorrent',
    index: '02',
  },
  {
    id: 'nash',
    name: 'Nash',
    tagline: "A team hackathon project built with Flutter and Node.js.",
    description:
      'A hackathon project combining Flutter on mobile with a Node/TypeScript + Socket.io + PostgreSQL backend for real-time bets, a balanced in-game economy, and live pot updates.',
    stack: ['Flutter', 'Dart', 'Node.js', 'TypeScript', 'Socket.io', 'PostgreSQL'],
    link: 'https://github.com/KeshavBansal42/Nash',
    team: true,
    index: '03',
  },
  {
    id: 'proximity',
    name: 'Proximity',
    tagline: "Android reminders triggered by location instead of time.",
    description:
      'Triggers reminders by location instead of time — an interactive OpenStreetMap, adjustable radius, background service, offline Hive storage, packaged as a CI-built Android APK.',
    stack: ['Flutter', 'Dart', 'Hive', 'OpenStreetMap', 'GitHub Actions'],
    link: 'https://github.com/KeshavBansal42/Proximity',
    index: '04',
  },
]

export const SKILLS = [
  {
    category: 'Languages',
    items: ['TypeScript', 'JavaScript', 'Go', 'Python', 'C#', 'Dart', 'C++'],
  },
  {
    category: 'Frontend',
    items: ['React', 'Next.js', 'Pixi.js', 'Tailwind CSS', 'HTML', 'CSS'],
  },
  {
    category: 'Backend & Data',
    items: ['Node.js', 'Express', 'Go APIs', 'PostgreSQL', 'MongoDB', 'Socket.io'],
  },
  {
    category: 'Tools & Systems',
    items: ['Docker', 'Git', 'GitHub Actions', 'Electron', 'Flutter', 'Vite'],
  },
]

export const LINKS = [
  { label: 'GitHub', href: PROFILE.github },
  { label: 'LinkedIn', href: PROFILE.linkedin },
  { label: 'Email', href: `mailto:${PROFILE.email}` },
]
