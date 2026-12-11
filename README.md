# lab-website

The Lab Ambient website. Next.js (App Router), TypeScript, CSS Modules, no UI framework.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
```

## Structure

| Route | What |
| --- | --- |
| `/` | Hero field, vision, ORBIT, Research & Insights, closing call |
| `/about` | Vision, the four layers of the name, what we do, how we work |
| `/research` | Open-source projects and Insights (posts) |
| `/research/[slug]` | A post |
| `/products` | ORBIT: a way into the ORBIT site, not a copy of it |
| `/join` | Join us |

Content lives in `src/content/`:

- `site.ts` — name, nav, links. **`email` is still `null`**; set it to show a contact address.
- `vision.ts` — the four layers of the name.
- `projects.ts` — open-source projects. Copy follows each README; keep it that way.
- `orbit.ts` — ORBIT in the ORBIT site's own words, and the stops on that site the Products page links to. The comment at the top lists what not to claim. The lab site shows no product photos: ORBIT is drawn as the `band` field.
- `posts.tsx` — Insights. A post with `draft: true` shows in `next dev` only.

## The ambient field

`src/components/field/` is the interactive dot field. It is built the way the mark is (the logo tool's Fused dots, ported in `src/lib/fused-dots.ts`): a density places dots closer where it is higher and sets their size, then the whole set is blurred and cut on the GPU (WebGL 2), so close dots melt together. The pointer opens a wake of glyphs; a press sends a swell. It falls back to plain dots without WebGL 2, holds still under reduced motion, and pauses off screen. Elements marked `data-field-avoid` inside the field's section keep the dots off them.

Shapes: `air` (drifting clouds), `stream` (a meandering current: water), `orbit` (a tilted ring with a moon going round it: gravity), `ripple` (the closing call), `band` (ORBIT: a bracelet of fused modules on a dotted strap, turning) and `sphere` (the mark itself). A morph pours one shape into another: each visible dot travels to a paired dot of the new shape, and close dots fuse on the way.

The home hero (`src/components/Hero.tsx`) runs "Intelligence, like ___." through air, water and gravity (the list is `likes` in `src/content/site.ts`), about every 7 s, pouring the field into each word's shape. It holds still under reduced motion and off screen.

Add `?hero=stream` (or any shape) to the home page URL to pin the hero to one shape, and `?tune` to any URL for a panel of the field's knobs, including the hero's shape.

Adapted from Bencho's "ASCII wake" (MIT); see `THIRD_PARTY_NOTICES.md`.
