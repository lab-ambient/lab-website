/* The AI NAS, for the dot field to draw. There is no product design yet, so this
   is a sketch of the idea, and kept plain: a small upright base (it stores and
   thinks) and a wide screen held out in front of it (it runs the home).

   The base is a darkness map, ray-marched once in the browser. The screen is a flat
   sheet of dots held in space, so it can turn: `pose` says where it is. */

export type DotMap = { w: number; h: number; data: Uint8Array };
type V = [number, number, number];

const len = Math.hypot;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** how far (x, z) is outside a rounded rectangle, below 0 inside */
export const rounded = (x: number, z: number, a: number, b: number, r: number) => {
  const X = Math.abs(x) - a + r, Z = Math.abs(z) - b + r;
  return len(Math.max(X, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Z), 0) - r;
};

/* the base: half width, height and depth, where its middle is, its corners */
const A = 0.68, H = 0.42, B = 0.6, Y0 = -0.68, R = 0.2, EDGE = 0.07;
/* the screen: half width and height, half thickness, corners, where its middle is */
export const SCREEN = { w: 0.96, h: 0.7, t: 0.045, r: 0.19 };
const AT: V = [0.02, 0.31, 0.42];
const EYE = 9, MID = -0.04, RATIO = 0.92;
/** the map's width, in the room's units */
export const SPAN = 3.05;
const YAW = 0.5, PITCH = 0.22;
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);

const scene = (x: number, y: number, z: number) => {
  const p = rounded(x, z, A, B, R) + EDGE, q = Math.abs(y - Y0) - H + EDGE;
  return len(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - EDGE;
};
/* from the eye's axes to the room's */
const turn = ([x, y, z]: V): V => {
  const Y = y * cp + z * sp, Z = -y * sp + z * cp;
  return [x * cy + Z * sy, Y, -x * sy + Z * cy];
};

export function nasMap(w = 240): DotMap {
  const h = Math.round(w * RATIO);
  const eye = turn([0, 0, EYE]);
  const tone = new Float32Array(w * h), solid = new Uint8Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = ((i + 0.5) / w - 0.5) * SPAN, v = -((j + 0.5) / h - 0.5) * SPAN * RATIO + MID, k = j * w + i;
      const d = turn([u, v, -EYE]), m = len(...d);
      const [dx, dy, dz] = [d[0] / m, d[1] / m, d[2] / m];
      let t = 6, hit = false;
      for (let s = 0; s < 90 && t < 12; s++) {
        const q = scene(eye[0] + dx * t, eye[1] + dy * t, eye[2] + dz * t);
        if (q < 0.002) { hit = true; break; }
        t += q * 0.95;
      }
      if (!hit) {
        /* the shadow on the table, to the right */
        const g = (Y0 - H - eye[1]) / dy;
        if (g > 0) tone[k] = 0.2 * smooth(0.55, -0.15, rounded(eye[0] + dx * g - 0.3 * cy, eye[2] + dz * g + 0.3 * sy, A, B, R));
        continue;
      }
      const x = eye[0] + dx * t, y = eye[1] + dy * t, z = eye[2] + dz * t, e = 0.005;
      let nx = scene(x + e, y, z) - scene(x - e, y, z), ny = scene(x, y + e, z) - scene(x, y - e, z), nz = scene(x, y, z + e) - scene(x, y, z - e);
      const nl = len(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      solid[k] = 1;
      /* a near bare front, shaded under the screen, and a side that runs from paper to ink */
      const wall = 1 - smooth(0.4, 0.95, ny), side = smooth(0.05, 0.95, nx), low = clamp(0.5 - (0.5 * (y - Y0)) / H, 0, 1);
      const front = 0.05 + 0.2 * smooth(0.45, 0, low) + 0.1 * smooth(-0.6, 1, x / A);
      tone[k] = wall * (front * (1 - side) + side * (0.22 + 0.62 * smooth(-0.8, 1, (z / B) * 0.6 + low * 0.8 - 0.4)));
    }
  const data = new Uint8Array(w * h);
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      const k = j * w + i;
      const edge = solid[k - 1] !== solid[k + 1] || solid[k - w] !== solid[k + w];
      data[k] = 255 * clamp(Math.max(tone[k], edge ? 0.5 : 0), 0, 1);
    }
  return { w, h, data };
}

/* the screen in the room: turned sideways by `side`, leaning back by `lean` */
export function pose(side: number, lean: number) {
  const c = Math.cos(lean), s = Math.sin(lean), cs = Math.cos(side), ss = Math.sin(side);
  /* its own axes: right, up, and out of the face */
  const ex: V = [cs, 0, -ss], ey: V = [-s * ss, c, -s * cs], ez: V = [c * ss, s, c * cs];
  const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const eye = turn([0, 0, EYE]), front = AT.map((v, i) => v + ez[i] * SCREEN.t) as V;
  const gap = dot(front.map((v, i) => v - eye[i]) as V, ez);
  return {
    /** a point of the screen on the map, 0..1 both ways */
    onto(a: number, b: number, out: number) {
      const [X, Y, Z] = AT.map((v, i) => v + ex[i] * a + ey[i] * b + ez[i] * out);
      const u = X * cy - Z * sy, Z0 = X * sy + Z * cy;
      const v = Y * cp - Z0 * sp, k = EYE / (EYE - (Y * sp + Z0 * cp));
      return [(u * k) / SPAN + 0.5, 0.5 - (v * k - MID) / (SPAN * RATIO)] as const;
    },
    /** how far a point of the map is outside the screen's face, below 0 on it */
    outside(mx: number, my: number) {
      const d = turn([(mx - 0.5) * SPAN, (0.5 - my) * SPAN * RATIO + MID, -EYE]);
      const t = gap / dot(d, ez);
      const p = eye.map((v, i) => v + d[i] * t - front[i]) as V;
      return rounded(dot(p, ex), dot(p, ey), SCREEN.w, SCREEN.h, SCREEN.r);
    },
  };
}
