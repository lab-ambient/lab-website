# lab-website

The Lab Ambient website. Next.js (App Router), TypeScript, CSS Modules, no UI framework.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # writes out/
```

## Publishing

The site is a static export (`out/`) on GitHub Pages. A push to `site-v1` runs `.github/workflows/pages.yml`, which lints, builds and deploys it at `/lab-website/`. To build it the same way here: `NEXT_PUBLIC_BASE_PATH=/lab-website npm run build`.

## Structure

| Route | What |
| --- | --- |
| `/` | Hero field, vision, the system diagram, ORBIT and the AI NAS, Research & Insights, closing call |
| `/about` | Vision, the four layers of the name, what we do, how we work |
| `/research` | Open-source projects and Insights (posts) |
| `/research/[slug]` | A post |
| `/products` | ORBIT (a way into the ORBIT site, not a copy of it) and the AI NAS |
| `/join` | Join us |

Content lives in `src/content/`:

- `site.ts` — name, nav, links. **`email` is still `null`**; set it to show a contact address.
- `vision.ts` — the four layers of the name.
- `system.ts` — the system diagram (algorithms, agents, apps, hardware) and the AI NAS. "AI NAS" is a working name; the product is planned, so no specs, prices or dates.
- `projects.ts` — open-source projects. Copy follows each README; keep it that way.
- `orbit.ts` — ORBIT in the ORBIT site's own words, and the stops on that site the Products page links to. The comment at the top lists what not to claim. The lab site shows no product photos: ORBIT is drawn as the `band` field.
- `posts.tsx` — Insights. A post with `draft: true` shows in `next dev` only.

## Layout

Everything starts on one of two lines: the left margin or the middle of the page, with quarters between them for rows of four (`.section-head` and `.halves` in `globals.css`). Full-width pieces (the system diagram, the closing call) are centred instead.

Each project and each layer of the name has a small still picture in the mark's fused dots: `src/lib/art.ts` holds the drawings (a density per picture), `src/components/DotArt.tsx` renders them as SVG on the server. A new project needs one, named after its `slug`.

The system diagram (`src/components/SystemMap.tsx`) is kept quiet on purpose: fine dotted threads, labels, and the mark on a card. Filled labels are open source today; outlined ones are not built yet. The threads are curves in `src/lib/strands.ts`; `SystemThreads.tsx` draws them on a canvas and moves them (dots run along, a swell comes in on one side and leaves on the other, the mark's light turns with it). It stops off screen, and under reduced motion it is a still picture.

## Icons

`favicon.ico`, `icon.svg` and `apple-icon.png` in `src/app/` are the mark, drawn from its own code. If the mark changes, run `node --no-warnings scripts/icons.mjs`.

## The ambient field

`src/components/field/` is the interactive dot field. It is built the way the mark is (the logo tool's Fused dots, ported in `src/lib/fused-dots.ts`): a density places dots closer where it is higher and sets their size, then the whole set is blurred and cut on the GPU (WebGL 2), so close dots melt together. The pointer opens a wake of glyphs; a press sends a swell. It falls back to plain dots without WebGL 2, holds still under reduced motion, and pauses off screen. Elements marked `data-field-avoid` inside the field's section keep the dots off them.

Shapes: `air` (thin veils of fine dots, drifting), `stream` (a meandering current: water), `orbit` (an even, tilted ring with a moon going round it: gravity), `ripple` (the closing call), `band` (ORBIT, from its own render), `nas` (the AI NAS, a sketch since there is no design yet: a small plain base and a wide screen that turns a little, showing air, then the mark; `src/lib/nas-map.ts`) and `sphere` (the mark itself). The two products are drawn as loose ink sketches (`sketch` in `engine.ts`): the darks hold, the lights open into bare paper. A morph pours one shape into another: each visible dot travels to a paired dot of the new shape, and close dots fuse on the way.

The home hero (`src/components/Hero.tsx`) runs "Intelligence, like ___." through air, water and gravity (the list is `likes` in `src/content/site.ts`), about every 7 s, pouring the field into each word's shape. It holds still under reduced motion and off screen.

Add `?hero=stream` (or any shape) to the home page URL to pin the hero to one shape, and `?tune` to any URL for a panel of the field's knobs, including the hero's shape.

Adapted from Bencho's "ASCII wake" (MIT); see `THIRD_PARTY_NOTICES.md`.
