import type { ArtName } from "@/lib/art";

/* The four layers of the name, as the lab chose them. */
export const pillars: { title: string; short: string; long: string; art: ArtName }[] = [
  {
    title: "Technology that disappears",
    art: "disappears",
    short: "The best interface is the one you stop noticing.",
    long: "Electricity, plumbing and Wi‑Fi are the most powerful technologies we live with, and we hardly see them. Intelligence should get there too: present when it helps, quiet when it does not.",
  },
  {
    title: "All around",
    art: "around",
    short: "From the Latin ambire, to go around: intelligence that meets you where you are.",
    long: "Intelligence should meet you where you already are, in the room, on the wrist, in the tools you use, instead of waiting behind a screen you have to visit.",
  },
  {
    title: "Shared infrastructure",
    art: "shared",
    short: "Air belongs to everyone. Intelligence should too, so we build in the open.",
    long: "Infrastructure is something everyone can build on and inspect. That is why our tools are open source and every project publishes the evidence behind it.",
  },
  {
    title: "Lab and ambient",
    art: "both",
    short: "Focused work in the lab, so that it can be everywhere outside it.",
    long: "The lab is the focused, visible half: experiments, measurements, prototypes. Ambient is what that work turns into once it ships: diffuse, quiet, everywhere. Each makes the other possible.",
  },
];
