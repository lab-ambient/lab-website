/* Small pictures in the mark's fused dots, one idea each: what a project
   does, or what a line of the vision says. Each is a density over a sheet
   in the logo tool's units; DotArt samples it and draws it as SVG. */

import { sphereDensity } from "./fused-dots";

type Density = (x: number, y: number) => number;
type Art = { w: number; h: number; dens: Density };

const gauss = (d: number, w: number) => Math.exp(-((d / w) ** 2));
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/* distance from (x, y) to the segment a–b */
const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const most = (...v: number[]) => Math.min(1, Math.max(...v));
const ball = (x: number, y: number, r: number) => {
  const f = sphereDensity(r, 228, 0);
  return Math.hypot(x, y) > r ? 0 : f(x, y);
};

const W = 320, H = 200;

/* Somafold: your nights, one row each, the latest in full ink against the rest */
const nights = Array.from({ length: 9 }, (_, i) => {
  const from = 74 + 34 * hash(i + 3), to = 214 + 44 * hash(i + 41);
  return { y: 28 + i * 18, from, to, last: i === 8, wake: from + (to - from) * (0.35 + 0.3 * hash(i + 77)) };
});
const somafold: Density = (x, y) => {
  let d = 0;
  for (const n of nights) {
    const end = Math.max(n.from - x, 0, x - n.to);
    const gap = 1 - gauss(x - n.wake, 5);
    d = Math.max(d, (n.last ? 1 : 0.5) * gauss(Math.hypot(end, y - n.y), n.last ? 6.8 : 4.6) * gap);
  }
  return d;
};

/* Kerneloom: one weave, made smaller twice, the same pattern each time */
const kerneloom: Density = (x, y) => {
  let d = 0;
  for (const [cx, half, n] of [[88, 62, 7], [200, 36, 4], [272, 18, 2]] as const) {
    const u = x - cx, v = y - 104 - (62 - half);
    if (Math.abs(u) > half + 6 || Math.abs(v) > half + 6) continue;
    const step = (half * 2) / n;
    const i = Math.floor((u + half) / step), j = Math.floor((v + half) / step);
    const du = u + half - (i + 0.5) * step, dv = v + half - (j + 0.5) * step;
    const inside = gauss(Math.max(0, Math.abs(u) - half, Math.abs(v) - half), 2.5);
    const over = (i + j) & 1;
    const w = step * 0.27;
    d = Math.max(d, inside * Math.max(gauss(du, w) * (over ? 1 : 0.25), gauss(dv, w) * (over ? 0.25 : 1)));
  }
  return d;
};

/* Ambit: three different signals go into one ring and leave as one */
const ambit: Density = (x, y) => {
  const cx = 186, cy = 100, r = 46;
  const ring = gauss(Math.hypot(x - cx, y - cy) - r, 6.5);
  let d = ring;
  if (x < cx - r + 4) {
    const pull = Math.max(0, 1 - x / (cx - r)) ** 0.8;
    const wave = [
      9 * Math.sin(x / 5.2),
      13 * Math.sin(x / 13),
      7 * Math.sign(Math.sin(x / 10)),
    ];
    for (let i = 0; i < 3; i++) d = Math.max(d, 0.8 * gauss(y - cy - (i - 1) * (16 + 46 * pull) - wave[i] * Math.min(1, pull * 2.2), 3.6));
  }
  if (x > cx + r - 4) d = Math.max(d, gauss(y - cy, 8));
  return most(d, 0.9 * gauss(Math.hypot(x - cx, y - cy), 13));
};

/* Cohortplane: separate nodes; a full ball may be used, an empty ring is blocked */
const blocked = new Set([2, 5, 11]);
const cohortplane: Density = (x, y) => {
  let d = 0;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const u = x - (44 + i * 58), v = y - (44 + j * 56), q = Math.hypot(u, v);
      if (q > 30) continue;
      d = Math.max(d, blocked.has(j * 5 + i) ? 0.85 * gauss(q - 18, 2.4) : ball(u, v, 22));
    }
  return d;
};

/* Visual Agentic Memory: frames gathered into events, events into memory, and one way back down */
const tree = (() => {
  const rows = [12, 4, 1].map((n, r) => Array.from({ length: n }, (_, i) => [((i + 0.5) / n) * 288 + 16, [172, 100, 30][r]] as const));
  const lines: [number, number, number, number, boolean][] = [];
  rows[0].forEach(([x, y], i) => lines.push([x, y, ...rows[1][Math.floor(i / 3)], i === 7]));
  rows[1].forEach(([x, y], i) => lines.push([x, y, ...rows[2][0], i === 2]));
  return { rows, lines };
})();
const vam: Density = (x, y) => {
  let d = 0;
  for (const [ax, ay, bx, by, on] of tree.lines) d = Math.max(d, (on ? 1 : 0.5) * gauss(seg(x, y, ax, ay, bx, by), on ? 3.4 : 2));
  tree.rows.forEach((row, r) =>
    row.forEach(([cx, cy], i) => {
      const on = r === 2 || (r === 1 && i === 2) || (r === 0 && i === 7);
      const s = [7.5, 11, 15][r];
      const out = r ? Math.hypot(x - cx, y - cy) - s : Math.max(Math.abs(x - cx) - s, Math.abs(y - cy) - s * 1.25);
      d = Math.max(d, (on ? 1 : 0.5) * gauss(Math.max(0, out), 2.4));
    }),
  );
  return d;
};

/* the four lines of the vision, on a square */
const S = 120, M = S / 2;
const disappears: Density = (x, y) => {
  const full = ball(x - M, y - M, 48);
  const keep = Math.min(1, Math.max(0, (96 - x) / 62));
  return full <= 0 ? 0 : most(0.04 + keep * keep * Math.max(full, 0.55));
};
const around: Density = (x, y) => {
  const q = Math.hypot(x - M, y - M), a = Math.atan2(y - M, x - M);
  return most(gauss(Math.max(0, q - 9), 3), (0.55 + 0.45 * Math.cos(a - 3.9)) * gauss(q - 42, 7.5), 0.1 * gauss(q - 42, 16));
};
const shared: Density = (x, y) => {
  let d = 0;
  for (const a of [24, 60, 96]) {
    const u = Math.max(0, 24 - y, y - 96), v = Math.max(0, 24 - x, x - 96);
    d = Math.max(d, 0.55 * gauss(Math.hypot(x - a, u), 2.6), 0.55 * gauss(Math.hypot(y - a, v), 2.6));
    for (const b of [24, 60, 96]) d = Math.max(d, gauss(Math.max(0, Math.hypot(x - a, y - b) - 7.5), 2.6));
  }
  return d;
};
/* one half solid, the other spread thin */
const both: Density = (x, y) => {
  const q = Math.hypot(x - M, y - M);
  return x < M ? gauss(Math.max(0, q - 36), 3) : 0.46 * gauss(q, 35);
};

export const ART = {
  somafold: { w: W, h: H, dens: somafold },
  kerneloom: { w: W, h: H, dens: kerneloom },
  ambit: { w: W, h: H, dens: ambit },
  cohortplane: { w: W, h: H, dens: cohortplane },
  "visual-agentic-memory": { w: W, h: H, dens: vam },
  disappears: { w: S, h: S, dens: disappears },
  around: { w: S, h: S, dens: around },
  shared: { w: S, h: S, dens: shared },
  both: { w: S, h: S, dens: both },
} satisfies Record<string, Art>;
export type ArtName = keyof typeof ART;
