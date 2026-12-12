/* The AI NAS as a darkness map, for the dot field to draw. There is no
   product render yet, so this is a sketch and kept to what we can stand
   behind: a plain rounded box, ray-marched once in the browser and shaded
   as softly as the mark. */

export type DotMap = { w: number; h: number; data: Uint8Array };
type V = [number, number, number];

const len = Math.hypot;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const box = (x: number, y: number, z: number, a: number, b: number, c: number, r: number) => {
  const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r;
  return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r;
};

/* half width, height, depth; corner radius */
const scene = (x: number, y: number, z: number) => box(x, y, z, 0.98, 0.86, 0.98, 0.42);

export function nasMap(w = 190, yaw = 0.7, pitch = 0.42): DotMap {
  const h = Math.round(w * 0.92);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const turn = ([x, y, z]: V): V => {
    const Y = y * cp + z * sp, Z = -y * sp + z * cp;
    return [x * cy + Z * sy, Y, -x * sy + Z * cy];
  };
  const eye = turn([0, 0, 7.4]);
  const L: V = [-0.46, 0.78, 0.42];
  const tone = new Float32Array(w * h), solid = new Uint8Array(w * h);
  const N = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = ((i + 0.5) / w - 0.5) * 3.1, v = -((j + 0.5) / h - 0.5) * 3.1 * (h / w) - 0.03;
      const dir = turn([u, v, -7.4]), m = len(...dir);
      const [dx, dy, dz] = [dir[0] / m, dir[1] / m, dir[2] / m];
      let t = 5, hit = false;
      for (let s = 0; s < 70 && t < 10; s++) {
        const d = scene(eye[0] + dx * t, eye[1] + dy * t, eye[2] + dz * t);
        if (d < 0.002) { hit = true; break; }
        t += d * 0.95;
      }
      if (!hit) continue;
      const x = eye[0] + dx * t, y = eye[1] + dy * t, z = eye[2] + dz * t, e = 0.006;
      let nx = scene(x + e, y, z) - scene(x - e, y, z), ny = scene(x, y + e, z) - scene(x, y - e, z), nz = scene(x, y, z + e) - scene(x, y, z - e);
      const nl = len(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const k = j * w + i;
      solid[k] = 255;
      N.set([nx, ny, nz, t], k * 4);
      /* the mark's light: from the upper left, falling off across the whole body
         so no face goes flat */
      const lit = 0.5 + 0.5 * (nx * L[0] + ny * L[1] + nz * L[2]);
      const far = 0.5 - 0.3 * (u - v);
      tone[k] = clamp(1.04 - 0.72 * lit - 0.36 * far, 0, 1);
    }
  /* lines where the surface turns or drops away */
  const data = new Uint8Array(w * h);
  const edge = new Float32Array(w * h);
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      const k = j * w + i;
      let g = 0;
      for (const o of [1, w]) {
        const a = (k - o) * 4, b = (k + o) * 4;
        g += len(N[a] - N[b], N[a + 1] - N[b + 1], N[a + 2] - N[b + 2]) * 0.55 + Math.min(1, Math.abs(N[a + 3] - N[b + 3]) * 2.2);
      }
      edge[k] = smooth(0.28, 0.8, g);
    }
  for (let k = 0; k < w * h; k++) {
    const a = solid[k] / 255;
    const t = a * (0.14 + 0.72 * smooth(0.12, 0.95, tone[k]));
    data[k] = Math.round(255 * clamp(Math.max(t, 0.6 * edge[k]), 0, 1));
  }
  return { w, h, data };
}
