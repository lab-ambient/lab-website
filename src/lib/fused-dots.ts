/* The mark's construction, ported as-is from the "Fused dots" module of
   the logo tool (logo-explorations/ripple-tool.html), at its defaults.

   Density (a Lambert-lit ball) → variable-spacing Poisson-disc sampling,
   denser where brighter → dot radius = spacing × dot × √density + 0.7 →
   blur the whole set, then tighten alpha, so close dots join into one
   shape and the edge breaks into drops.

   Units are the tool's: the mark spans −h..h around the origin. */

export const FUSED = {
  R: 72,
  light: 228, // degrees; 0 = from the right, 270 = from above
  scatter: 12, // %
  seed: 3,
  minS: 3.4,
  maxS: 11,
  dot: 0.4,
  blur: 1.7,
  slope: 22,
  offset: 10,
} as const;

export type Sample = { x: number; y: number; d: number; sp: number };

export function sphereDensity(R: number, lightDeg: number, scatter: number) {
  const a = (lightDeg * Math.PI) / 180;
  const L = [0.814 * Math.cos(a), 0.814 * Math.sin(a), 0.58];
  const sc = scatter / 100;
  return (x: number, y: number) => {
    const r = Math.hypot(x, y);
    if (r > R) return sc * Math.exp(-(((r - R) / 6) ** 2));
    const z = Math.sqrt(R * R - r * r) / R;
    const lum = Math.max(0, (x / R) * L[0] + (y / R) * L[1] + z * L[2]);
    return Math.min(1, 0.06 + 1.05 * lum ** 1.5);
  };
}

/* variable-spacing dart throwing: the brighter, the closer the darts may land */
export function poisson(fn: (x: number, y: number) => number, h: number, minS: number, maxS: number, seed: number): Sample[] {
  maxS = Math.max(maxS, minS);
  let sd = (seed * 48271) % 2147483647 || 1;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const cell = minS, G = Math.ceil((2 * h) / cell) + 1, rr = Math.ceil(maxS / cell);
  const grid: (Sample[] | undefined)[] = new Array(G * G);
  const tries = Math.min(160000, Math.round(((2 * h) ** 2 / (minS * minS)) * 20));
  const pts: Sample[] = [];
  for (let t = 0; t < tries; t++) {
    const x = (rnd() * 2 - 1) * h, y = (rnd() * 2 - 1) * h, d = fn(x, y);
    if (d < 0.03) continue;
    const sp = minS + (maxS - minS) * (1 - d);
    const gx = Math.floor((x + h) / cell), gy = Math.floor((y + h) / cell);
    let ok = true;
    for (let j = Math.max(0, gy - rr); j <= Math.min(G - 1, gy + rr) && ok; j++)
      for (let i = Math.max(0, gx - rr); i <= Math.min(G - 1, gx + rr) && ok; i++) {
        const list = grid[j * G + i];
        if (!list) continue;
        for (const q of list) {
          const lim = Math.max(sp, q.sp) * 0.9;
          if ((q.x - x) ** 2 + (q.y - y) ** 2 < lim * lim) { ok = false; break; }
        }
      }
    if (!ok) continue;
    const q = { x, y, d, sp };
    pts.push(q);
    (grid[gy * G + gx] ||= []).push(q);
  }
  return pts;
}

export const dotRadius = (sp: number, d: number, dot: number = FUSED.dot, g = 1) => sp * dot * Math.sqrt(d) + 0.7 * g;

/* The tool's small-size compensation: the smaller the mark is shown, the
   fewer and bigger its dots. Spacing, the radius constant and the blur all
   grow by g; the ball and its scatter stay put, so a small mark is still a
   fused mass and a trail of round dots, not a grey haze. At 300 px and up
   the mark is exactly the tool's stage. Same rule as the tool's grainOf. */
export const GRAIN = { ref: 300, gamma: 0.4, max: 4 } as const;
export const grainOf = (markPx: number) =>
  Math.round((markPx >= GRAIN.ref ? 1 : Math.min(GRAIN.max, (GRAIN.ref / Math.max(markPx, 1)) ** GRAIN.gamma)) * 100) / 100;

/* the mark's own dots, at grain g and light angle light: half-width h, and
   every sample. A new light angle is the tool's Light angle slider: the
   density is lit from there and the same seed samples it again, so the ball
   and its scatter stay put and only the bright side moves. */
export function markSamples(g = 1, light: number = FUSED.light) {
  const { R, scatter, seed, minS, maxS } = FUSED;
  const h = R + (scatter > 0 ? 12 : 3);
  return { h, pts: poisson(sphereDensity(R, light, scatter), h, minS * g, maxS * g, seed) };
}

/* LA, not part of the tool: the same dart throwing on a w × h tile whose
   edges wrap, so a field built from it can scroll for ever without a seam.
   The same rule decides which darts stay; the lookup grid is coarser (one
   cell spans the widest gap, so only the 3 × 3 cells round a dart matter),
   which keeps a page-sized tile quick to fill. */
export function poissonTile(
  fn: (x: number, y: number) => number,
  w: number,
  h: number,
  minS: number,
  maxS: number,
  seed: number,
  tries = Math.min(600000, Math.round(((w * h) / (minS * minS)) * 20)),
): Sample[] {
  maxS = Math.max(maxS, minS);
  let sd = (seed * 48271) % 2147483647 || 1;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const reach = maxS * 0.9;
  const Gx = Math.max(3, Math.floor(w / reach)), Gy = Math.max(3, Math.floor(h / reach));
  const cw = w / Gx, ch = h / Gy;
  const grid: Sample[][] = Array.from({ length: Gx * Gy }, () => []);
  const pts: Sample[] = [];
  const hw = w / 2, hh = h / 2;
  for (let t = 0; t < tries; t++) {
    const x = rnd() * w, y = rnd() * h, d = fn(x, y);
    if (d < 0.03) continue;
    const sp = minS + (maxS - minS) * (1 - d);
    const gx = Math.min(Gx - 1, (x / cw) | 0), gy = Math.min(Gy - 1, (y / ch) | 0);
    let ok = true;
    for (let dj = -1; dj <= 1 && ok; dj++) {
      let j = gy + dj;
      if (j < 0) j += Gy; else if (j >= Gy) j -= Gy;
      for (let di = -1; di <= 1 && ok; di++) {
        let i = gx + di;
        if (i < 0) i += Gx; else if (i >= Gx) i -= Gx;
        const list = grid[j * Gx + i];
        for (let n = 0; n < list.length; n++) {
          const q = list[n];
          let dx = q.x - x, dy = q.y - y;
          if (dx > hw) dx -= w; else if (dx < -hw) dx += w;
          if (dy > hh) dy -= h; else if (dy < -hh) dy += h;
          const lim = (sp > q.sp ? sp : q.sp) * 0.9;
          if (dx * dx + dy * dy < lim * lim) { ok = false; break; }
        }
      }
    }
    if (!ok) continue;
    const q = { x, y, d, sp };
    pts.push(q);
    grid[gy * Gx + gx].push(q);
  }
  return pts;
}
