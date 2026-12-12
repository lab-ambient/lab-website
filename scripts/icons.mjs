/* Draws the site's icons from the mark's own code (src/lib/fused-dots.ts).
   Run again if the mark changes:  node --no-warnings scripts/icons.mjs

   src/app/favicon.ico     16, 32 and 48 px
   src/app/icon.svg        any size, for browsers that take an SVG
   src/app/apple-icon.png  180 px, for a phone's home screen

   The mark sits in paper white on an ink tile, as it does in the middle of the
   system diagram, so it shows on a light and on a dark tab bar alike. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { FUSED, dotRadius, grainOf, markSamples } from "../src/lib/fused-dots.ts";

const INK = "#0b0b0c", PAPER = "#f4f4f1";
const app = join(import.meta.dirname, "../src/app");
const r2 = (v) => Math.round(v * 100) / 100;
const BIG = 1152;
const LOGO = 34; /* the header logo, px */

/* drawn large, then brought down. In two steps: in one, sharp redraws the SVG at
   the final size, and the blur has too few pixels to work with */
const big = (svg) => sharp(Buffer.from(svg.replace("<svg ", `<svg width="${BIG}" height="${BIG}" `))).png().toBuffer();
const png = async (svg, px) => sharp(await big(svg)).resize(px, px).png().toBuffer();

const svgOf = (x, y, w, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, w].map(r2).join(" ")}">${body}</svg>`;

/* the mark at the header logo's size of grain, so the tab shows the logo the page
   shows; a phone's home screen is big enough for a finer one. Centred on the body of
   its ink, which is `fill` of the tile across; `round` is the tile's corner, of its side */
async function icon({ grain = grainOf(LOGO), round = 0.23, fill = 0.76 } = {}) {
  const g = grain, { h, pts } = markSamples(g), E = h + 12;
  const mark = `<filter id="f" filterUnits="userSpaceOnUse" x="${-E}" y="${-E}" width="${2 * E}" height="${2 * E}"><feGaussianBlur stdDeviation="${r2(FUSED.blur * g)}"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${FUSED.slope} ${-FUSED.offset}"/></filter><g fill="${PAPER}" filter="url(#f)">${pts
    .map((q) => `<circle cx="${r2(q.x)}" cy="${r2(q.y)}" r="${r2(dotRadius(q.sp, q.d, FUSED.dot, g))}"/>`)
    .join("")}</g>`;

  /* where the ink is, leaving out the last strays: 1.5% off each end */
  const ink = await sharp(await big(svgOf(-E, -E, 2 * E, mark))).ensureAlpha().extractChannel(3).raw().toBuffer();
  const cols = new Float64Array(BIG), rows = new Float64Array(BIG);
  ink.forEach((a, i) => { cols[i % BIG] += a; rows[(i / BIG) | 0] += a; });
  const ends = (v) => {
    const all = v.reduce((p, q) => p + q, 0);
    const at = (part) => { let n = 0; return v.findIndex((q) => (n += q) >= all * part); };
    return [at(0.015), at(0.985)];
  };
  const [x0, x1] = ends(cols), [y0, y1] = ends(rows);
  const u = (2 * E) / BIG, side = (Math.max(x1 - x0, y1 - y0) * u) / fill;
  const x = ((x0 + x1) / 2) * u - E - side / 2, y = ((y0 + y1) / 2) * u - E - side / 2;
  const back = `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(side)}" height="${r2(side)}" rx="${r2(side * round)}" fill="${INK}"/>`;
  return svgOf(x, y, side, back + mark);
}

/* an .ico is a small directory followed by the PNGs themselves */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(({ px, data }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(px, o);
    head.writeUInt8(px, o + 1);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8);
    head.writeUInt32LE(at, o + 12);
    at += data.length;
  });
  return Buffer.concat([head, ...images.map((m) => m.data)]);
}

const tab = await icon();
writeFileSync(join(app, "icon.svg"), tab);
writeFileSync(join(app, "favicon.ico"), ico(await Promise.all([16, 32, 48].map(async (px) => ({ px, data: await png(tab, px) })))));
/* the phone rounds the corners itself */
writeFileSync(join(app, "apple-icon.png"), await png(await icon({ grain: grainOf(120), round: 0, fill: 0.66 }), 180));
