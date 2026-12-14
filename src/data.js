export const PROFILE = {
  name: "Keshav Bansal",
  intro: "I study at IIT Roorkee and build a lot of cool stuff.",
  bio: "I’m Keshav, a student at IIT Roorkee. I like figuring out how things work by writing my own versions. That’s how I ended up with a BitTorrent client and a handful of Git commands in Go.",
  email: "keshavbansal9a@gmail.com",
  github: "https://github.com/KeshavBansal42",
  linkedin: "https://www.linkedin.com/in/keshav-bansal-559788372",
};

export const STACK = [
  ["Languages", ["Go", "C++", "TypeScript", "Python"]],
  ["Web & mobile", ["React", "Next.js", "Flutter"]],
  ["Backend", ["FastAPI", "PostgreSQL"]],
];

export const PROJECTS = [
  {
    id: "lords-of-larceny",
    name: "Lords of Larceny",
    tagline: "Build a village and train an army in your browser.",
    stack: ["TypeScript", "Go", "PostgreSQL"],
    link: PROFILE.github + "/Lords_of_Larceny",
    index: "01",
    preview: "/village.webp",
    alt: "A village in Lords of Larceny with a town hall, gold mine and elixir collector",
    note: "A real-time strategy game you play in the browser. I built the village in Pixi.js and wrote a Go server to keep track of buildings and troops.",
  },
  {
    id: "rialto",
    name: "Rialto",
    tagline: "A C++ simulator that matches buy and sell orders.",
    stack: ["C++20"],
    link: PROFILE.github + "/Rialto",
    index: "02",
    note: "I’m building an exchange simulator in C++. It matches buy and sell orders by price. Ties go to the order that arrived first.",
  },
  {
    id: "gotorrent",
    name: "goTorrent",
    tagline: "A BitTorrent client I wrote from scratch in Go.",
    stack: ["Go"],
    link: PROFILE.github + "/goTorrent",
    index: "03",
    note: "A BitTorrent client I wrote from scratch in Go. Give it a magnet link and it downloads pieces of the file from several peers at once.",
    output: `$ ./go_torrent.sh info hello.torrent
Tracker URL: https://example.org/test
Length: 6
Info Hash: 1b25c654df6064bca5fb2b5fa1f87dfffea5fa21
Piece Length: 16384
Piece Hashes:
f572d396fae9206628714fb2ce00f72e94f2258f`,
  },
];

const proximity = {
  id: "proximity",
  name: "Proximity",
  tagline: "Set a reminder for a place instead of a time.",
  stack: ["Flutter"],
  link: PROFILE.github + "/Proximity",
  index: "04",
  preview: "/reminder.webp",
  alt: "A reminder radius on the IIT Roorkee campus",
};

export const PAPERS = [...PROJECTS, proximity];
export const MORE_WORK = [
  proximity,
  {
    name: "Verto",
    tagline:
      "We built Verto for Syntax Error ’25 so people could book one-on-one lessons with each other.",
    stack: ["Flutter", "Go"],
    link: "https://github.com/AdityaTaggar05/Verto",
  },
  {
    name: "Nash",
    tagline: "Our team’s submission to Merge Conflict ’26.",
  },
];

export const LINKS = [
  { label: "GitHub", href: PROFILE.github },
  { label: "LinkedIn", href: PROFILE.linkedin },
  { label: "Email", href: `mailto:${PROFILE.email}` },
];
