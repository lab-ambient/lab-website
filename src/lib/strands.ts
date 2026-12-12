/* Where the system diagram's threads run, as fractions of its block, so the
   moving dots and the labels on them share one drawing. Each is a cubic from
   the page's edge (t = 0) to the card in the middle (t = 1). */

export type StrandId = "algorithms" | "hardware" | "agents" | "apps";
export type Curve = readonly (readonly [x: number, y: number])[];
export type Plan = Record<StrandId, Curve>;

/* side by side */
export const WIDE: Plan = {
  algorithms: [[0, 0.24], [0.16, 0.31], [0.3, 0.41], [0.5, 0.43]],
  hardware: [[0, 0.76], [0.16, 0.69], [0.3, 0.59], [0.5, 0.57]],
  agents: [[1, 0.24], [0.84, 0.31], [0.7, 0.41], [0.5, 0.43]],
  apps: [[1, 0.76], [0.84, 0.69], [0.7, 0.59], [0.5, 0.57]],
};
/* phones: top to bottom (the same width as in system.module.css) */
export const NARROW = "(max-width: 819.98px)";
export const TALL: Plan = {
  algorithms: [[0.2, 0.17], [0.22, 0.28], [0.36, 0.38], [0.42, 0.5]],
  agents: [[0.8, 0.17], [0.78, 0.28], [0.64, 0.38], [0.58, 0.5]],
  hardware: [[0.2, 0.83], [0.22, 0.72], [0.36, 0.62], [0.42, 0.5]],
  apps: [[0.8, 0.83], [0.78, 0.72], [0.64, 0.62], [0.58, 0.5]],
};

/* where along its thread each label sits, outermost first */
export const SPOTS: Record<StrandId, { wide: number[]; tall: number[] }> = {
  algorithms: { wide: [0.24, 0.45, 0.66], tall: [0.1, 0.3, 0.5] },
  hardware: { wide: [0.31, 0.63], tall: [0.14, 0.42] },
  agents: { wide: [0.3, 0.63], tall: [0.14, 0.42] },
  apps: { wide: [0.29, 0.575, 0.75], tall: [0, 0.16, 0.42] },
};

export function along(c: Curve, t: number): [number, number] {
  const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((k) => c.reduce((a, p, i) => a + p[k] * w[i], 0)) as [number, number];
}
