/* How the lab's work fits together (the home page's diagram), and the
   words for the AI NAS.

   `open` is true only for what is public today. ORBIT and the AI NAS are
   not, and nothing here may read as if they were: no specs, model names,
   prices, dates, or "works with" lists. "AI NAS" is a working name. */

import type { StrandId } from "@/lib/strands";
import { orbit } from "./orbit";
import { projects } from "./projects";

export const nas = {
  name: "AI NAS",
  tagline: "Your own\u00a0intelligence, at\u00a0home.",
  line: "A large model that runs in your home, for every device you own. Your data stays there, private, and works only for you.",
  status: "Planned. Our second hardware product, not built yet.",
};

export type SystemNode = { name: string; open: boolean; href: string };
export type Strand = { id: StrandId; title: string; line: string; nodes: SystemNode[]; ask?: string };

const project = (slug: string): SystemNode => {
  const p = projects.find((x) => x.slug === slug)!;
  return { name: p.name, open: true, href: p.docs ?? p.repo };
};

/* `line` says what this kind of work does for the vision, not what is in the
   list: the labels already name the things. What intelligence needs to become
   ambient: to fit anywhere, to know you, to reach daily life, to have a body.
   The first in each strand sits outermost; `ask` is something you would say to it */
export const strands: Strand[] = [
  {
    id: "algorithms",
    title: "Algorithms",
    line: "Intelligence small enough to live anywhere, and proven before it is trusted.",
    nodes: [project("cohortplane"), project("ambit"), project("kerneloom")],
  },
  {
    id: "agents",
    title: "Agents",
    line: "Intelligence that remembers your world, and works on your behalf.",
    ask: "Where did I leave my keys?",
    nodes: [project("visual-agentic-memory")],
  },
  {
    id: "apps",
    title: "Apps",
    /* Somafold is a self-hosted service with a web workspace, not a phone app;
       the ORBIT app is part of the ORBIT concept */
    line: "Where intelligence meets everyday life, and your data stays yours.",
    ask: "How did I sleep this week?",
    nodes: [{ name: `${orbit.name} app`, open: false, href: `${orbit.site}#app` }, project("somafold")],
  },
  {
    id: "hardware",
    title: "Hardware",
    line: "The physical interface to personal intelligence, on your body and at home.",
    nodes: [
      { name: orbit.name, open: false, href: orbit.site },
      { name: nas.name, open: false, href: "/products#ai-nas" },
    ],
  },
];
