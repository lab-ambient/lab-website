export const site = {
  name: "Lab Ambient",
  wordmark: "lab ambient",
  tagline: "Intelligence, like air.",
  description:
    "Lab Ambient is building superintelligence that disappears into everyday life, as ordinary as air, water and gravity. Open-source research, and ORBIT: a wearable you build from modules.",
  github: "https://github.com/lab-ambient",
  /* TODO: add the lab's contact address. Until then the site points to GitHub. */
  email: null as string | null,
  nav: [
    { href: "/about", label: "About" },
    { href: "/research", label: "Research" },
    { href: "/products", label: "Products" },
    { href: "/join", label: "Join us" },
  ],
};

/* The hero's line, "Intelligence, like ___.", runs through these in turn,
   and the field behind it pours into each word's shape. All natural things:
   everywhere, unseen, always at work, never noticed. */
export const likes = [
  { word: "air", shape: "air" },
  { word: "water", shape: "stream" },
  /* an orbit is the shape gravity draws: a moon going round */
  { word: "gravity", shape: "orbit" },
] as const;
