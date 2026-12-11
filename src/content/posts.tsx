import type { ReactNode } from "react";

/* Insights: the lab's writing. A post marked draft shows only in
   development (next dev), never in a production build. */

export type Post = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  draft?: boolean;
  body: ReactNode;
};

const all: Post[] = [
  {
    slug: "intelligence-like-air",
    title: "Intelligence, like air",
    date: "2026-12-09",
    summary: "Why a lab would want its best work to disappear.",
    draft: true,
    body: (
      <>
        <p>
          Nobody thinks about electricity when they switch on a light. Water arrives when you turn the tap. Wi‑Fi is
          simply there. These are the most powerful technologies we have, and we barely notice them. That is not an
          accident. It is what finished infrastructure looks like.
        </p>
        <p>
          Intelligence is not there yet. Today you go to it: you open an app, find a window, type a prompt. We think the
          next step is the reverse. Intelligence should come to where you already are, at the moment it helps, and step
          back when it does not.
        </p>
        <h2>Ambient, from ambire</h2>
        <p>
          The word comes from the Latin <em>ambire</em>, to go around. Ambient intelligence surrounds rather than
          confronts. It reads the room before it speaks, and often the right thing for it to do is nothing.
        </p>
        <h2>Infrastructure is shared</h2>
        <p>
          Utilities are standard, inspectable and open to everyone who builds on them. So we publish our tools as open
          source, with the evidence behind them, failures included.
        </p>
        <h2>Lab and ambient</h2>
        <p>
          The name holds two halves. The lab is the visible part: focused, deliberate, measured. Ambient is what that
          work becomes once it ships: diffuse, quiet, everywhere. Each makes the other possible.
        </p>
      </>
    ),
  },
];

const showDrafts = process.env.NODE_ENV !== "production";

/* every slug, drafts included, so the post route always has one to build;
   a draft still 404s in production because it is not in `posts` */
export const allSlugs = all.map((p) => p.slug);

export const posts = all.filter((p) => showDrafts || !p.draft).sort((a, b) => b.date.localeCompare(a.date));

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[m - 1]} ${d}, ${y}`;
}
