/* ══ Ambient field ═══════════════════════════════════════════
   Adapted from "ASCII wake" by Bencho, MIT licence
   (bencho.dev/licence). See THIRD_PARTY_NOTICES.md.

   The original: a cube drawn in ink dots, the dots shrinking toward
   its edge like a halftone. The pointer drags a wake through it:
   right under the hand the characters thicken to their densest
   and stay that way while the hand rests, and along the path it
   came from they thin back out, @ to # to + to a dot, as the wake
   cools. The glyphs lean toward the hand while it is near. Press
   and a ring goes out from the press.

   ── A GRID OF NUMBERS, THEN A RAMP ──────────────────────
   Every cell holds one number. The hand adds to it along the
   line it moved, so a fast stroke leaves no gaps; every frame the
   whole grid cools by the same fraction. The number picks a
   character off a ramp of glyphs, lightest to densest.

   ── THE SHIMMER ─────────────────────────────────────────
   A cell that is in the wake picks its glyph with a little
   noise, re-dealt every few frames, so the warm part of the wake
   flickers between neighbouring characters the way a terminal
   redraw does. The cold field never flickers.

   ── LA: WHAT LAB AMBIENT CHANGED ────────────────────────
   · The field is built the way the mark is: the logo tool's Fused
     dots (src/lib/fused-dots.ts). A density picks where dots land,
     closer where denser; the density sets each radius; then the
     whole set is blurred (σ = 1.7 units) and cut at alpha × 22 − 10,
     on the GPU, so close dots run together and edges break into drops.
   · Shapes: air (clouds drifting past), stream (a current that
     meanders through: water), orbit (a tilted ring with a moon going
     round it: gravity), ripple (rings filling the block) and sphere
     (the mark); band and nas, the hardware.
     A morph pours one shape into the next.
   · The wake opens the liquid. Where the hand passes, the dots shrink
     away and the glyphs show in the gap; as the wake cools the dots
     grow back and fuse shut. Dots are Ambient, glyphs are Lab. The
     glyphs live on their own grid, the dots where the shape put them.
   · A press sends a swell: a ring that fattens every dot it crosses,
     so they fuse as it passes, and wakes dots in the empty air.
   · Elements marked data-field-avoid inside the host keep the dots
     off them, so copy laid over the field stays clear.
   · Ambient motion: each dot drifts a little round its home and the
     shape moves on. Paused off screen and under reduced motion.
   · Without WebGL 2 it falls back to plain, unfused dots. */

import { FUSED, markSamples, poissonTile, sphereDensity } from "@/lib/fused-dots";
import { nasMap, pose, rounded, SCREEN, SPAN, type DotMap } from "@/lib/nas-map";
import { BAND_MAP } from "@/lib/orbit-band";

export const RAMPS = {
  /* LA: no - or =, which line up into horizontal streaks */
  Lab: [" ", "·", ":", "+", "×", "*", "#", "@"],
  Classic: [" ", ".", ":", "-", "=", "+", "*", "#", "%", "@"],
  Dots: [" ", "·", "•", "●"],
  Binary: [" ", ".", ":", "0", "1"],
} as const;

export type RampName = keyof typeof RAMPS;
export const SHAPES = ["air", "stream", "orbit", "ripple", "sphere", "band", "nas"] as const;
export type ShapeName = (typeof SHAPES)[number];

export interface FieldKnobs {
  shape: ShapeName;
  /** size of a glyph cell, CSS px */
  grain: number;
  glyphs: RampName;
  /** the wake's width, 0..100 */
  reach: number;
  /** how long the wake takes to cool, s */
  trail: number;
  /** how far the glyphs lean toward the hand, 0..100 */
  pull: number;
  /** speed of the ambient motion, 0 = still */
  drift: number;
  /** the shape's scale, 1 = default */
  scale: number;
  /** thin the dots out toward the bottom edge instead of cutting them there */
  melt: boolean;
}

export const DEFAULT_KNOBS: FieldKnobs = {
  shape: "orbit",
  grain: 12,
  glyphs: "Lab",
  reach: 45,
  trail: 1.3,
  pull: 35,
  drift: 1,
  scale: 1,
  melt: false,
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mod = (a: number, b: number) => ((a % b) + b) % b;

/* below this much heat a cell is the field: a dot */
const COLD = 0.04;
/* how long a press's swell takes to spread and fade, s */
const RING_S = 2.4;
const MAX_TAPS = 40;

/* a stable 0..1 per cell per deal, so the shimmer is noise that
   holds for a few frames rather than flicker every frame */
function hash(k: number, n: number) {
  let h = (k * 374761393 + n * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* the mark's samples never change; work them out once */
let MARK: ReturnType<typeof markSamples> | null = null;
const mark = () => (MARK ??= markSamples());

/* ── LA: the GPU half: dots → blur across → blur down → cut ── */
const VS_DOT = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aDot;
uniform vec2 uView;
uniform float uPad;
out vec2 vL;
out float vR;
void main() {
  float e = aDot.z + uPad;
  vL = aCorner * e;
  vR = aDot.z;
  vec2 c = (aDot.xy + vL) / uView * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;
const FS_DOT = `#version 300 es
precision highp float;
in vec2 vL;
in float vR;
uniform float uScale;
out vec4 o;
void main() { float a = clamp((vR - length(vL)) * uScale + 0.5, 0.0, 1.0); o = vec4(a); }`;
const VS_FULL = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const FS_BLUR = `#version 300 es
precision highp float;
uniform sampler2D uS;
uniform ivec2 uDir;
uniform float uW[${MAX_TAPS + 1}];
uniform int uN;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), hi = textureSize(uS, 0) - 1;
  float acc = texelFetch(uS, p, 0).r * uW[0];
  for (int i = 1; i <= ${MAX_TAPS}; i++) {
    if (i > uN) break;
    ivec2 d = uDir * i;
    acc += (texelFetch(uS, clamp(p + d, ivec2(0), hi), 0).r + texelFetch(uS, clamp(p - d, ivec2(0), hi), 0).r) * uW[i];
  }
  o = vec4(acc);
}`;
const FS_CUT = `#version 300 es
precision highp float;
uniform sampler2D uS;
uniform vec2 uCanvas;
uniform vec2 uCut;
uniform vec3 uInk;
out vec4 o;
void main() {
  float v = texture(uS, gl_FragCoord.xy / uCanvas).r;
  float a = clamp(uCut.x * v - uCut.y, 0.0, 1.0);
  o = vec4(uInk * a, a);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer };
interface GPU {
  gl: WebGL2RenderingContext;
  dot: WebGLProgram;
  blur: WebGLProgram;
  cut: WebGLProgram;
  vao: WebGLVertexArrayObject;
  empty: WebGLVertexArrayObject;
  inst: WebGLBuffer;
  cap: number;
  a: Target;
  b: Target;
  fw: number;
  fh: number;
  u: Record<string, WebGLUniformLocation | null>;
}

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("ambient field shader:", gl.getShaderInfoLog(sh));
      return null;
    }
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

function initGPU(canvas: HTMLCanvasElement): GPU | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const dot = compile(gl, VS_DOT, FS_DOT), blur = compile(gl, VS_FULL, FS_BLUR), cut = compile(gl, VS_FULL, FS_CUT);
  if (!dot || !blur || !cut) return null;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const corner = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corner);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const inst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.bindVertexArray(null);
  const target = (): Target => ({ tex: gl.createTexture(), fbo: gl.createFramebuffer() });
  const u = {
    view: gl.getUniformLocation(dot, "uView"),
    pad: gl.getUniformLocation(dot, "uPad"),
    scale: gl.getUniformLocation(dot, "uScale"),
    bS: gl.getUniformLocation(blur, "uS"),
    dir: gl.getUniformLocation(blur, "uDir"),
    w: gl.getUniformLocation(blur, "uW"),
    n: gl.getUniformLocation(blur, "uN"),
    cS: gl.getUniformLocation(cut, "uS"),
    canvas: gl.getUniformLocation(cut, "uCanvas"),
    cut: gl.getUniformLocation(cut, "uCut"),
    ink: gl.getUniformLocation(cut, "uInk"),
  };
  return { gl, dot, blur, cut, vao, empty: gl.createVertexArray(), inst, cap: 0, a: target(), b: target(), fw: 0, fh: 0, u };
}

function sizeTargets(g: GPU, w: number, h: number) {
  const { gl } = g;
  for (const t of [g.a, g.b]) {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  g.fw = w;
  g.fh = h;
}

/* ── LA: the shapes ──────────────────────────────────────
   Each shape is a set of dots in its own units (the mark's: the mark
   is 168 across) and, frame by frame, where those dots sit on screen
   and how dense each is. k is px per unit. */
type Pt = { x: number; y: number; sp: number };
interface Frame {
  /** where the dot at (x, y) sits on screen now, into P */
  place(x: number, y: number): void;
  /** its density now, 0..1; (sx, sy) is where it sits on screen */
  dens(x: number, y: number, sx: number, sy: number): number;
  /** how much shape lies under a screen point, for the glyphs */
  at(sx: number, sy: number): number;
}
interface Layout {
  k: number;
  pts: Pt[];
  frame(t: number): Frame;
}
const P = { x: 0, y: 0 };

/* the page's scale of unit: a dot grain that reads at a glance */
const unit = (W: number, H: number) => clamp(Math.min(W, H) / 300, 1.8, 3.2);

/* smooth value noise that wraps on a w × h tile, two octaves, 0..1 */
function tileNoise(w: number, h: number, cell: number, seed: number) {
  const octave = (gx: number, gy: number, o: number) => {
    const val = (i: number, j: number) => hash(mod(i, gx) + mod(j, gy) * 4099, seed * 31 + o);
    return (x: number, y: number) => {
      const fx = (x / w) * gx, fy = (y / h) * gy;
      const i = Math.floor(fx), j = Math.floor(fy);
      let u = fx - i, v = fy - j;
      u = u * u * u * (u * (u * 6 - 15) + 10);
      v = v * v * v * (v * (v * 6 - 15) + 10);
      const a = val(i, j), b = val(i + 1, j), c = val(i, j + 1), d = val(i + 1, j + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  };
  const gx = Math.max(2, Math.round(w / cell)), gy = Math.max(1, Math.round(h / cell));
  const lo = octave(gx, gy, 0), hi = octave(gx * 2, gy * 2, 1);
  return (x: number, y: number) => 0.7 * lo(x, y) + 0.3 * hi(x, y);
}

/* the mark itself, large: its own 358 dots, its light swaying */
function sphereLayout(W: number, H: number, scale: number): Layout {
  const wide = W >= 900;
  const R = (wide ? Math.min(W * 0.24, H * 0.38) : Math.min(W * 0.38, H * 0.25)) * scale;
  const k = R / FUSED.R, cx = wide ? W * 0.66 : W * 0.5, cy = wide ? H * 0.46 : H * 0.32;
  const base = sphereDensity(FUSED.R, FUSED.light, FUSED.scatter);
  return {
    k,
    pts: mark().pts,
    frame(t) {
      const sway = 9 * Math.sin((t * 2 * Math.PI) / 26);
      return {
        place(x, y) { P.x = cx + x * k; P.y = cy + y * k; },
        dens: sway ? sphereDensity(FUSED.R, FUSED.light + sway, FUSED.scatter) : base,
        at: (sx, sy) => base((sx - cx) / k, (sy - cy) / k),
      };
    },
  };
}

/* rings spreading from the middle, on an even lattice */
function rippleLayout(W: number, H: number): Layout {
  const k = Math.max(1.6, Math.min(W, H) / 210), cx = W / 2, cy = H / 2;
  const reach = Math.max(W, H) / k / 2;
  const pitch = FUSED.minS * 1.25, rowH = pitch * 0.866;
  const hw = W / 2 / k + pitch, hh = H / 2 / k + pitch;
  const pts: Pt[] = [];
  let n = 0;
  for (let y = -hh, j = 0; y <= hh; y += rowH, j++)
    for (let x = -hw + (j & 1) * pitch * 0.5; x <= hw; x += pitch, n++)
      pts.push({ x: x + (hash(n, 11) - 0.5) * pitch * 0.4, y: y + (hash(n, 12) - 0.5) * pitch * 0.4, sp: pitch });
  return {
    k,
    pts,
    frame(t) {
      const ph = t * 0.09;
      return {
        place(x, y) { P.x = cx + x * k; P.y = cy + y * k; },
        dens(x, y) {
          const d = Math.hypot(x, y);
          const wave = 0.5 + 0.5 * Math.cos(2 * Math.PI * (d / 30 - ph));
          return Math.min(1, 0.9 * Math.exp(-((d / reach) ** 2)) * wave ** 5 + Math.exp(-((d / 10) ** 2)));
        },
        at: (sx, sy) => Math.exp(-((Math.hypot(sx - cx, sy - cy) / k / reach) ** 2)),
      };
    },
  };
}

/* air: thin veils of fine dots, long in the wind, barely touching even where
   they are thickest; they drift past and rise and fall as they go */
function airLayout(W: number, H: number, scale: number): Layout {
  const wide = W >= 900;
  const k = unit(W, H) * 0.72 * scale;
  const m = FUSED.maxS * 3; /* wrap well off screen */
  const Tw = W / k + 2 * m, Th = H / k + 2 * m;
  const LONG = 3; /* how much longer the veils are than they are deep */
  const noise = tileNoise(Tw, Th * LONG, 120, 7);
  const turn = (2 * Math.PI) / Tw;
  const base = (x: number, y: number) => {
    const bent = mod(y + 11 * Math.sin(turn * 2 * x) + 5 * Math.sin(turn * 5 * x + 1), Th);
    return 0.5 * smooth(0.36, 0.82, noise(x, bent * LONG)) ** 1.1;
  };
  const pts = poissonTile(base, Tw, Th, FUSED.minS, FUSED.maxS, FUSED.seed);
  const vx = -1.6, vy = -0.45;
  /* thick on the open side, thinning toward the copy and up into the sky */
  const side = (sx: number, sy: number) =>
    (wide ? 0.15 + 0.85 * smooth(W * 0.28, W * 0.62, sx) : 1) * (0.1 + 0.9 * smooth(H * 0.06, H * 0.34, sy));
  return {
    k,
    pts,
    frame(t) {
      const ox = t * vx, oy = t * vy;
      return {
        place(x, y) {
          P.x = (mod(x + ox, Tw) - m) * k;
          P.y = (mod(y + oy, Th) - m + 3.2 * Math.sin(t * 0.42 + x * turn * 3)) * k;
        },
        /* a breath passing through, slower than the drift */
        dens: (x, y, sx, sy) => base(x, y) * side(sx, sy) * (0.86 + 0.14 * Math.sin(t * 0.5 + turn * 2 * x + y * 0.02)),
        at: (sx, sy) => base(mod(sx / k + m - ox, Tw), mod(sy / k + m - oy, Th)) * side(sx, sy),
      };
    },
  };
}

/* orbit: an even, tilted ring, only a little fuller on the near side, a moon of fused dots going round */
function orbitLayout(W: number, H: number, scale: number): Layout {
  const wide = W >= 900;
  const k = unit(W, H) * scale;
  const cx = wide ? W * 0.64 : W * 0.5, cy = wide ? H * 0.37 : H * 0.3;
  const A = (wide ? Math.min(W * 0.31, H * 0.6) : W * 0.38) / k, B = A * 0.3;
  const tilt = ((wide ? 12 : 9) * Math.PI) / 180, cT = Math.cos(tilt), sT = Math.sin(tilt);
  const R = { phi: 0, core: 0 };
  const ring = (x: number, y: number) => {
    const u = x * cT + y * sT, v = -x * sT + y * cT;
    const phi = Math.atan2(v / B, u / A);
    const dist = Math.hypot(u - A * Math.cos(phi), v - B * Math.sin(phi));
    /* +1 at the bottom, the side nearest the eye */
    const near = Math.sin(phi);
    const w = 10 * (1 + 0.1 * near);
    R.phi = phi;
    R.core = Math.exp(-((dist / w) ** 2));
    return Math.min(1, (0.62 + 0.05 * near) * R.core + 0.13 * Math.exp(-((dist / (w * 3.2)) ** 2)));
  };
  const hx = A + 60, hy = A * sT + B + 60;
  const pts = poissonTile((x, y) => ring(x - hx, y - hy), 2 * hx, 2 * hy, FUSED.minS, FUSED.maxS, FUSED.seed).map(
    (q) => ({ x: q.x - hx, y: q.y - hy, sp: q.sp }),
  );
  return {
    k,
    pts,
    frame(t) {
      const sway = ((2.5 * Math.PI) / 180) * Math.sin((t * 2 * Math.PI) / 30), cs = Math.cos(sway), ss = Math.sin(sway);
      const head = (t * 2 * Math.PI) / 16;
      return {
        place(x, y) { P.x = cx + (x * cs - y * ss) * k; P.y = cy + (x * ss + y * cs) * k; },
        dens(x, y) {
          const b = ring(x, y);
          let da = R.phi - head;
          da -= 2 * Math.PI * Math.round(da / (2 * Math.PI));
          /* a short head, a long tail */
          const hl = Math.exp(-((da / (da > 0 ? 0.3 : 1.1)) ** 2));
          return Math.min(1, b + 0.24 * hl * R.core);
        },
        at(sx, sy) {
          const X = (sx - cx) / k, Y = (sy - cy) / k;
          return ring(X * cs + Y * ss, -X * ss + Y * cs);
        },
      };
    },
  };
}

/* stream: a current that meanders through, thickening and thinning */
function streamLayout(W: number, H: number, scale: number): Layout {
  const wide = W >= 900;
  const k = unit(W, H) * scale;
  const ax = wide ? W * 0.1 : -W * 0.2, ay = wide ? -H * 0.12 : H * 0.02;
  const bx = W * 1.12, by = wide ? H * 0.74 : H * 0.52;
  const ang = Math.atan2(by - ay, bx - ax), c = Math.cos(ang), sn = Math.sin(ang);
  const m = 30, L = Math.hypot(bx - ax, by - ay) / k + 2 * m, half = 80;
  const along = tileNoise(L, 1, 40, 5), wid = tileNoise(L, 1, 95, 9);
  const bends = Math.max(1, Math.round(L / 180));
  const base = (x: number, y: number) => {
    const ctr = 14 * Math.sin((2 * Math.PI * bends * x) / L);
    const off = (y - half - ctr) / (7 + 11 * wid(x, 0));
    return Math.min(1, (0.3 + 0.85 * along(x, 0)) * Math.exp(-off * off) + 0.1 * Math.exp(-((off / 2.8) ** 2)));
  };
  const pts = poissonTile(base, L, 2 * half, FUSED.minS, FUSED.maxS, FUSED.seed);
  const v = 4.5;
  return {
    k,
    pts,
    frame(t) {
      const o = t * v;
      return {
        place(x, y) {
          const s0 = mod(x + o, L) - m, tt = y - half;
          P.x = ax + (s0 * c - tt * sn) * k;
          P.y = ay + (s0 * sn + tt * c) * k;
        },
        dens: base,
        at(sx, sy) {
          const X = (sx - ax) / k, Y = (sy - ay) / k;
          const y = -X * sn + Y * c + half;
          return y < 0 || y >= 2 * half ? 0 : base(mod(X * c + Y * sn + m - o, L), y);
        },
      };
    },
  };
}

/* band: ORBIT's own render, drawn in fused dots. It lands exactly where
   the render sits in its block (centred, 86% of the height, at most 90%
   of the width), so the two can be swapped under the pointer. */
let BAND: Uint8Array | null = null;
const bandMap = () => (BAND ??= sketch(Uint8Array.from(atob(BAND_MAP.data), (c) => c.charCodeAt(0)), BAND_MAP.w, BAND_MAP.h));
export const BAND_FIT = { h: 0.86, w: 0.9 };
function bandLayout(W: number, H: number, scale: number): Layout {
  const map = bandMap(), mw = BAND_MAP.w, mh = BAND_MAP.h;
  const ph = Math.min(H * BAND_FIT.h, (W * BAND_FIT.w * mh) / mw), pw = (ph * mw) / mh;
  const x0 = (W - pw) / 2, y0 = (H - ph) / 2;
  /* the grain follows the band's size, so it holds the same detail on any screen */
  const k = (ph / 400) * scale;
  const c = ph / k / mh; /* units per map cell */
  const pad = FUSED.maxS * 2;
  /* the map at (x, y) in units, bilinear, 0..1 */
  const raw = reader(map, mw, mh);
  const look = (x: number, y: number) => raw((x - pad) / c, (y - pad) / c);
  const Tw = mw * c + 2 * pad, Th = mh * c + 2 * pad;
  const pts = poissonTile(look, Tw, Th, FUSED.minS, FUSED.maxS, FUSED.seed);
  return {
    k,
    pts,
    frame(t) {
      /* a light passing across the metal now and then */
      const pos = ((t % 8) / 8) * 1.8 - 0.4;
      return {
        place(x, y) { P.x = x0 + (x - pad) * k; P.y = y0 + (y - pad) * k; },
        dens(x, y) {
          const g = Math.exp(-((((x / Tw) * 0.6 + (y / Th) * 0.4 - pos) / 0.07) ** 2));
          return look(x, y) * (1 - 0.45 * g);
        },
        at: (sx, sy) => look((sx - x0) / k + pad, (sy - y0) / k + pad),
      };
    },
  };
}

/* a darkness map drawn freely, the way an ink sketch is: the darks hold, soft
   at their edges; the lights open into bare paper in patches, and the outline
   breaks where they do */
function sketch(map: Uint8Array, w: number, h: number, blur = 0.45) {
  const r = Math.max(1, Math.round(w / 70));
  let soft = Float32Array.from(map, (v) => v / 255);
  for (let pass = 0; pass < 2; pass++)
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const out = new Float32Array(w * h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let sum = 0;
          for (let i = -r; i <= r; i++) {
            const X = x + dx * i, Y = y + dy * i;
            if (X >= 0 && Y >= 0 && X < w && Y < h) sum += soft[Y * w + X];
          }
          out[y * w + x] = sum / (2 * r + 1);
        }
      soft = out;
    }
  const paper = tileNoise(w, h, w / 5, 23);
  return Uint8Array.from(map, (v, i) => {
    const t = (1 - blur) * (v / 255) + blur * soft[i];
    return 255 * t * smooth(0.34, 0.8, paper(i % w, Math.floor(i / w)) + 0.75 * t);
  });
}

/* a darkness map read at (x, y) map cells, bilinear, 0..1 */
function reader(map: Uint8Array, mw: number, mh: number) {
  return (u: number, v: number) => {
    if (u < 0 || v < 0 || u > mw - 1 || v > mh - 1) return 0;
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const i1 = Math.min(i + 1, mw - 1), j1 = Math.min(j + 1, mh - 1);
    const a = map[j * mw + i], b = map[j * mw + i1], d = map[j1 * mw + i], e = map[j1 * mw + i1];
    return (a + (b - a) * fu + (d - a) * fv + (a - b - d + e) * fu * fv) / 255;
  };
}

/* nas: the AI NAS, a small base and a wide screen held out in front of it, its
   edges left rough. The screen turns a little, as if to look at you. It shows air;
   now and then it wakes, and the mark lights up from the middle of a dark screen */
let NAS: DotMap | null = null;
const nasSketch = () => {
  const m = nasMap();
  return { ...m, data: sketch(m.data, m.w, m.h, 0.08) };
};
/* s: how long it shows air, how long it stays awake, how long each change takes */
const SHOW = { air: 8, awake: 7, change: 1.8 };
function nasLayout(W: number, H: number, scale: number): Layout {
  const m = (NAS ??= nasSketch());
  const ph = Math.min(H, (W * m.h) / m.w), pw = (ph * m.w) / m.h;
  const x0 = (W - pw) / 2, y0 = (H - ph) / 2;
  const k = (ph / clamp(ph / 0.85, 400, 560)) * scale, c = ph / k / m.h;
  const raw = reader(m.data, m.w, m.h);
  const look = (x: number, y: number) => raw(x / c, y / c);

  /* the screen's dots keep their place on the screen (0..1 room units from its middle),
     in four sheets: what it shows asleep and awake, and its front and back edge. A
     sheet's dots are moved out of the base's range, so x says which one a dot is on */
  const U = (m.w * c) / SPAN, OFF = 4000;
  const out = (a: number, b: number) => rounded(a, b, SCREEN.w, SCREEN.h, SCREEN.r);
  const BEZEL = 0.05;
  /* air: thick below, in slow waves */
  const air = (a: number, b: number, t: number) => {
    const x = a / SCREEN.w, y = b / SCREEN.h;
    const wave = 0.16 * Math.sin(x * 4.4 + 0.6 + t * 0.4) + 0.08 * Math.sin(x * 8.5 - t * 0.3 + y * 2);
    return 0.95 * smooth(0.95, -1.15, y + wave + 0.24 * x);
  };
  /* awake: the mark in light on a dark screen */
  const MARK = 0.5, lit = sphereDensity(MARK, FUSED.light, 0);
  const night = (a: number, b: number) => {
    const r = Math.hypot(a, b);
    return 0.96 * (1 - (r < MARK ? clamp(1.1 * lit(a, -b), 0, 1) : 0));
  };
  const pad = 0.08, w2 = SCREEN.w + pad, h2 = SCREEN.h + pad;
  const sheet = (n: number, fn: (a: number, b: number) => number) =>
    poissonTile((x, y) => fn(x / U - w2, y / U - h2), 2 * w2 * U, 2 * h2 * U, FUSED.minS, FUSED.maxS, FUSED.seed + n)
      .map((q) => ({ ...q, x: q.x - w2 * U + n * OFF, y: q.y - h2 * U }));
  const inner = (a: number, b: number) => out(a, b) < -BEZEL;
  const edge = (a: number, b: number) => 0.5 * Math.exp(-((out(a, b) / 0.014) ** 2));
  const pts = [
    ...poissonTile(look, m.w * c, m.h * c, FUSED.minS, FUSED.maxS, FUSED.seed),
    ...sheet(1, (a, b) => (inner(a, b) ? air(a, b, 0) : 0)),
    ...sheet(2, (a, b) => (inner(a, b) ? night(a, b) : 0)),
    ...sheet(3, edge),
    ...sheet(4, edge),
  ];
  return {
    k,
    pts,
    frame(t) {
      const at = pose(0.1 + 0.11 * Math.sin(t * 0.36), 0.31 + 0.03 * Math.sin(t * 0.27));
      const covered = (sx: number, sy: number) => at.outside((sx - x0) / pw, (sy - y0) / ph);
      const { air: a0, awake, change } = SHOW, now = mod(t, a0 + awake + 2 * change);
      const waking = now < a0 + change + awake;
      const step = clamp(waking ? (now - a0) / change : (now - a0 - change - awake) / change, 0, 1);
      /* the new picture opens from the middle outward: 1 where it has arrived */
      const arrived = (a: number, b: number) => smooth(0, 0.25, step * 1.55 - Math.hypot(a, b));
      return {
        place(x, y) {
          const n = Math.round(x / OFF);
          if (!n) { P.x = x0 + x * k; P.y = y0 + y * k; return; }
          const [u, v] = at.onto((x - n * OFF) / U, y / U, n === 4 ? -SCREEN.t : SCREEN.t);
          P.x = x0 + u * pw;
          P.y = y0 + v * ph;
        },
        dens(x, y, sx, sy) {
          const n = Math.round(x / OFF), a = (x - n * OFF) / U, b = y / U;
          /* the base and the screen's back edge, where its face does not cover them */
          if (!n) return look(x, y) * smooth(0.01, 0.05, covered(sx, sy));
          if (n === 4) return edge(a, b) * smooth(0.02, 0.05, covered(sx, sy));
          if (n === 3) return edge(a, b);
          const on = (n === 2) === waking ? arrived(a, b) : 1 - arrived(a, b);
          return on * (n === 1 ? air(a, b, t) : night(a, b));
        },
        at: (sx, sy) => (covered(sx, sy) < 0 ? 0.5 : look((sx - x0) / k, (sy - y0) / k)),
      };
    },
  };
}

function makeLayout(shape: ShapeName, W: number, H: number, scale: number): Layout {
  switch (shape) {
    case "band": return bandLayout(W, H, scale);
    case "nas": return nasLayout(W, H, scale);
    case "sphere": return sphereLayout(W, H, scale);
    case "ripple": return rippleLayout(W, H);
    case "orbit": return orbitLayout(W, H, scale);
    case "stream": return streamLayout(W, H, scale);
    default: return airLayout(W, H, scale);
  }
}

/* ── LA: one shape into another ──────────────────────────
   Every dot that shows in the old shape is paired with one in the new,
   and travels to it; where one side has more dots, some are used twice,
   so drops split or merge on the way. The pairing keeps neighbours
   together: both sets are cut in half along their wider axis, the
   halves paired, and so on down, a cheap stand-in for the least total
   travel. Close dots still fuse as they go, so the old shape pours
   into the new one rather than cutting to it. */
function pairUp(ax: Float32Array, ay: Float32Array, bx: Float32Array, by: Float32Array) {
  const N = ax.length;
  const A = Int32Array.from({ length: N }, (_, i) => i);
  const B = Int32Array.from({ length: N }, (_, i) => i);
  const out = new Int32Array(N);
  const stack: [number, number][] = [[0, N]];
  while (stack.length) {
    const [lo, hi] = stack.pop()!;
    const n = hi - lo;
    if (n <= 0) continue;
    if (n === 1) { out[A[lo]] = B[lo]; continue; }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = lo; i < hi; i++) {
      const a = A[i], b = B[i];
      x0 = Math.min(x0, ax[a], bx[b]); x1 = Math.max(x1, ax[a], bx[b]);
      y0 = Math.min(y0, ay[a], by[b]); y1 = Math.max(y1, ay[a], by[b]);
    }
    const [ka, kb] = x1 - x0 >= y1 - y0 ? [ax, bx] : [ay, by];
    A.subarray(lo, hi).sort((p, q) => ka[p] - ka[q]);
    B.subarray(lo, hi).sort((p, q) => kb[p] - kb[q]);
    const mid = lo + (n >> 1);
    stack.push([lo, mid], [mid, hi]);
  }
  return out;
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/* each pair travels for TRAVEL s, starting up to STAGGER s late, left side first */
const TRAVEL = 1.7, STAGGER = 1.1;

/* a shape's dots, laid out for the block's current size */
interface Layer {
  shape: ShapeName;
  lay: Layout;
  n: number;
  mx: Float32Array;
  my: Float32Array;
  sp: Float32Array;
  phase: Float32Array;
  /** dots taken over by a morph, drawn by it instead */
  taken: Uint8Array;
}
function makeLayer(shape: ShapeName, lay: Layout): Layer {
  return {
    shape,
    lay,
    n: lay.pts.length,
    mx: Float32Array.from(lay.pts, (q) => q.x),
    my: Float32Array.from(lay.pts, (q) => q.y),
    sp: Float32Array.from(lay.pts, (q) => q.sp),
    phase: Float32Array.from(lay.pts, (_, i) => hash(i, 77) * Math.PI * 2),
    taken: new Uint8Array(lay.pts.length),
  };
}

export interface FieldController {
  knobs: FieldKnobs;
  set<K extends keyof FieldKnobs>(k: K, v: FieldKnobs[K]): void;
  /** pour the field into another shape; instant swaps it at once */
  morph(shape: ShapeName, instant?: boolean): void;
  /** lay shapes out ahead of time, when the page is idle, so a morph starts at once */
  prepare(shapes: readonly ShapeName[]): void;
  destroy(): void;
}

/**
 * Mounts a field into `root`: two canvases, the fused dots underneath,
 * the glyphs on top, removed again on destroy. Pointer input is read
 * off `host`, so copy laid over the field does not block it.
 */
export function createField(root: HTMLElement, host: HTMLElement, opts: Partial<FieldKnobs> = {}): FieldController {
  const knobs: FieldKnobs = { ...DEFAULT_KNOBS, ...opts };
  const [dotsCanvas, glyphCanvas] = [0, 1].map(() => {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    root.append(c);
    return c;
  });
  const gpu = initGPU(dotsCanvas);
  const g2 = glyphCanvas.getContext("2d")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const s = {
    W: 0, H: 0, ratio: 1,
    /* LA: the shape now, and while a morph runs the one it is leaving */
    cur: null as Layer | null, prev: null as Layer | null,
    /* px per unit, the blur in px, the blur texture's scale */
    k: 1, sigma: 1, fs: 1,
    font: "", ink: [0, 0, 0] as [number, number, number], inkCss: "#000",
    /* air: a sparse lattice everywhere, seen only while a swell passes */
    airX: new Float32Array(0), airY: new Float32Array(0), airR: 0,
    dots: new Float32Array(0),
    /* boxes the dots keep off, in the block's px */
    avoid: [] as { x0: number; y0: number; x1: number; y1: number }[],
    /* the glyph grid: the wake, one number per cell */
    cw: 0, ch: 0, cols: 0, rows: 0, heat: new Float32Array(0),
    /* the hand: where it is, where it was last stamped, and how
       present it is (for the lean, which follows it out) */
    px: -999, py: -999, lx: NaN, ly: NaN, near: 0, inside: false,
    /* swells going out from presses */
    rings: [] as { x: number; y: number; t: number }[],
    /* a morph under way: which old dot goes to which new one, when each sets off */
    morph: null as null | { pa: Int32Array; pb: Int32Array; delay: Float32Array; t: number; end: number },
    deal: 0, tick: 0, time: 0,
    raf: 0, onScreen: true, dead: false,
  };
  const cache = new Map<ShapeName, Layer>();

  const readInk = () => {
    const c = getComputedStyle(root).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
    s.ink = [c[0] / 255, c[1] / 255, c[2] / 255];
    s.inkCss = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    const mono = getComputedStyle(root).getPropertyValue("--font-geist-mono").trim();
    s.font = `500 ${Math.round(knobs.grain * 0.95)}px ${mono ? mono + ", " : ""}ui-monospace, SFMono-Regular, Menlo, monospace`;
  };

  const measure = () => {
    const box = root.getBoundingClientRect();
    s.avoid = [...host.querySelectorAll<HTMLElement>("[data-field-avoid]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { x0: r.left - box.left, y0: r.top - box.top, x1: r.right - box.left, y1: r.bottom - box.top };
    });
  };
  /* 0 on and right round an avoided box, 1 once clear of it */
  const clear = (x: number, y: number) => {
    let m = 1;
    for (const b of s.avoid) {
      const d = Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
      m *= smooth(10, 80, d);
    }
    return m;
  };

  const melt = (y: number) => (knobs.melt ? smooth(s.H, s.H * 0.66, y) : 1);

  const layerFor = (shape: ShapeName) => {
    let L = cache.get(shape);
    if (!L) {
      L = makeLayer(shape, makeLayout(shape, s.W, s.H, knobs.scale));
      cache.set(shape, L);
    }
    return L;
  };
  /* the blur follows the shape's scale */
  const fitBlur = (k: number) => {
    s.k = k;
    s.sigma = FUSED.blur * k;
    /* the blur runs on a smaller texture: about 6 texels per σ keeps the cut crisp */
    const fs = clamp(6 / s.sigma, 0.3, 1);
    if (gpu && (fs !== s.fs || !gpu.fw)) sizeTargets(gpu, Math.ceil(s.W * fs), Math.ceil(s.H * fs));
    s.fs = fs;
  };
  const room = () => {
    const need = ((s.cur?.n ?? 0) + (s.prev?.n ?? 0) + (s.morph?.pa.length ?? 0) + s.airX.length) * 3;
    if (s.dots.length < need) s.dots = new Float32Array(need);
  };

  const build = () => {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const box = root.getBoundingClientRect();
    s.W = Math.max(50, Math.round(box.width));
    s.H = Math.max(50, Math.round(box.height));
    s.ratio = r;
    for (const c of [dotsCanvas, glyphCanvas]) {
      c.width = Math.round(s.W * r);
      c.height = Math.round(s.H * r);
    }
    if (gpu) gpu.fw = 0;
    readInk();
    measure();

    cache.clear();
    s.prev = null;
    s.morph = null;
    s.cur = layerFor(knobs.shape);
    fitBlur(s.cur.lay.k);

    const air = knobs.grain * 2, ax: number[] = [], ay: number[] = [];
    for (let y = air / 2, j = 0; y < s.H; y += air * 0.866, j++)
      for (let x = air / 2 + (j & 1) * air * 0.5; x < s.W; x += air) { ax.push(x); ay.push(y); }
    s.airX = Float32Array.from(ax);
    s.airY = Float32Array.from(ay);
    /* big enough to survive the cut, small enough that neighbours never bridge:
       the swell passes as a ring of beads */
    s.airR = air * 0.34;
    room();

    /* the glyph grid */
    s.ch = knobs.grain;
    s.cw = knobs.grain * 0.72;
    s.cols = Math.ceil(s.W / s.cw);
    s.rows = Math.ceil(s.H / s.ch);
    s.heat = new Float32Array(s.cols * s.rows);
  };

  /* where dot i of a layer sits now and how big it is, into Q; false if off screen */
  const Q = { x: 0, y: 0, d: 0, r: 0 };
  const wob = () => (knobs.drift > 0 ? 0.09 : 0);
  const locate = (L: Layer, fr: Frame, i: number, fade = 1) => {
    fr.place(L.mx[i], L.my[i]);
    const sp = L.sp[i], ph = L.phase[i];
    /* LA: each dot drifts a little round its home */
    const a = wob() * sp * L.lay.k;
    const x = P.x + a * Math.sin(s.time * 0.83 + ph);
    const y = P.y + a * Math.cos(s.time * 0.67 + ph * 1.7);
    const edge = 12 * L.lay.k;
    if (x < -edge || y < -edge || x > s.W + edge || y > s.H + edge) return false;
    const d = fr.dens(L.mx[i], L.my[i], x, y) * clear(x, y) * melt(y) * fade;
    Q.x = x;
    Q.y = y;
    Q.d = d;
    /* the tool's radius: spacing × dot × √density + 0.7, in units */
    Q.r = (sp * FUSED.dot * Math.sqrt(Math.max(d, 0)) + 0.7) * L.lay.k;
    return true;
  };

  const morph = (shape: ShapeName, instant = false) => {
    if (!s.cur) { knobs.shape = shape; return; }
    if (shape === s.cur.shape && !s.morph) return;
    /* a morph already running lands at once */
    if (s.prev) s.prev.taken.fill(0);
    s.cur.taken.fill(0);
    s.prev = null;
    s.morph = null;
    knobs.shape = shape;
    const A = s.cur, B = layerFor(shape);
    if (A === B) return;
    s.cur = B;
    fitBlur(B.lay.k);
    if (instant || reduced.matches) { paint(); run(); return; }

    /* the dots that show on each side right now */
    const seen = (L: Layer) => {
      const fr = L.lay.frame(s.time), ids: number[] = [], xs: number[] = [], ys: number[] = [];
      for (let i = 0; i < L.n; i++)
        if (locate(L, fr, i) && Q.d >= 0.03) { ids.push(i); xs.push(Q.x); ys.push(Q.y); }
      return { ids, xs, ys };
    };
    const a = seen(A), b = seen(B);
    if (!a.ids.length || !b.ids.length) { paint(); run(); return; }
    /* as many travellers as the larger side has dots; the smaller side's are used again */
    const N = Math.max(a.ids.length, b.ids.length);
    const pick = (side: typeof a) => {
      const m = side.ids.length, id = new Int32Array(N), x = new Float32Array(N), y = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const j = Math.floor((i * m) / N);
        id[i] = side.ids[j]; x[i] = side.xs[j]; y[i] = side.ys[j];
      }
      return { id, x, y };
    };
    const pa = pick(a), pb = pick(b);
    const to = pairUp(pa.x, pa.y, pb.x, pb.y);
    const ia = new Int32Array(N), ib = new Int32Array(N), delay = new Float32Array(N);
    const span = s.W * 0.86 + s.H * 0.5;
    for (let i = 0; i < N; i++) {
      const j = to[i];
      ia[i] = pa.id[i];
      ib[i] = pb.id[j];
      A.taken[ia[i]] = 1;
      B.taken[ib[i]] = 1;
      /* a sweep from the top left, roughened */
      const mx = (pa.x[i] + pb.x[j]) / 2, my = (pa.y[i] + pb.y[j]) / 2;
      delay[i] = STAGGER * (0.75 * clamp((mx * 0.86 + my * 0.5) / span, 0, 1) + 0.25 * hash(i, 5));
    }
    s.prev = A;
    s.morph = { pa: ia, pb: ib, delay, t: 0, end: TRAVEL + STAGGER };
    room();
    paint();
    run();
  };

  /* heat dropped on the grid in a soft round at a point */
  const stamp = (x: number, y: number, rad: number, amt: number) => {
    const i0 = Math.max(0, Math.floor((x - rad) / s.cw)), i1 = Math.min(s.cols - 1, Math.ceil((x + rad) / s.cw));
    const j0 = Math.max(0, Math.floor((y - rad) / s.ch)), j1 = Math.min(s.rows - 1, Math.ceil((y + rad) / s.ch));
    const R2 = rad * rad;
    for (let j = j0; j <= j1; j++) {
      const dy = (j + 0.5) * s.ch - y;
      for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5) * s.cw - x;
        const q = (dx * dx + dy * dy) / R2;
        if (q >= 1) continue;
        const t = 1 - q;
        const k = j * s.cols + i;
        s.heat[k] = Math.min(1, s.heat[k] + amt * t * t);
      }
    }
  };

  /* the wake's width: one cell's worth at 0, a broad swathe at 100 */
  const radius = () => 12 + (clamp(knobs.reach, 0, 100) / 100) * 58;

  const paint = () => {
    const cur = s.cur;
    if (!cur) return;
    const ramp = RAMPS[knobs.glyphs] ?? RAMPS.Lab;
    const top = ramp.length - 1;
    /* the lean: up to most of a cell toward the hand, fading with
       distance over twice the wake's width */
    const lean = (clamp(knobs.pull, 0, 100) / 100) * s.near;
    const rad = radius();
    const far2 = (rad * 2) ** 2;
    /* the hand's own heat, worked out fresh each frame rather than
       stored, so it never cools: a hand at rest keeps its patch */
    const R2 = rad * rad;
    const handHeat = (x: number, y: number) => {
      if (s.near <= 0.002) return 0;
      const q = ((x - s.px) ** 2 + (y - s.py) ** 2) / R2;
      return q < 1 ? 0.95 * s.near * (1 - q) * (1 - q) : 0;
    };
    const reachR = Math.hypot(s.W, s.H) * 0.6;
    const band = Math.max(24, s.sigma * 3);
    const rings = s.rings.map((r) => {
      const p = r.t / RING_S;
      const e = 1 - Math.pow(1 - p, 3);
      return { x: r.x, y: r.y, R: 8 + e * reachR, amp: (1 - p) * (1 - p) * Math.min(1, p * 6) };
    });
    const swell = (x: number, y: number) => {
      let sw = 0;
      for (const r of rings) {
        const d = (Math.hypot(x - r.x, y - r.y) - r.R) / band;
        if (d > -2.5 && d < 2.5) sw += r.amp * Math.exp(-d * d);
      }
      return sw;
    };
    /* the wake opens the liquid: the dot gives way to a glyph */
    const opened = (x: number, y: number) => {
      const ci = clamp(Math.floor(x / s.cw), 0, s.cols - 1), cj = clamp(Math.floor(y / s.ch), 0, s.rows - 1);
      return 1 - smooth(COLD, COLD * 4, Math.max(s.heat[cj * s.cols + ci], handHeat(x, y)));
    };
    const fr = cur.lay.frame(s.time);
    const prev = s.prev, mo = s.morph;
    const frPrev = prev ? prev.lay.frame(s.time) : null;
    /* how far through the morph the whole field is, 0..1 */
    const G = mo ? smooth(0, 1, mo.t / mo.end) : 1;

    /* ── the dots ── */
    let n = 0;
    const g = g2;
    g.setTransform(s.ratio, 0, 0, s.ratio, 0, 0);
    g.clearRect(0, 0, s.W, s.H);
    g.fillStyle = s.inkCss;
    const emit = (x: number, y: number, r: number, visible: boolean) => {
      const sw = rings.length ? swell(x, y) : 0;
      if (!visible && sw < 0.02) return;
      r *= (1 + 0.45 * Math.min(1, sw)) * opened(x, y);
      if (r < 0.4) return;
      if (gpu) {
        s.dots[n * 3] = x;
        s.dots[n * 3 + 1] = y;
        s.dots[n * 3 + 2] = r;
        n++;
      } else {
        g.beginPath();
        g.arc(x, y, r * 0.8, 0, Math.PI * 2);
        g.fill();
      }
    };
    /* the shape's own dots; while a morph runs, the ones nobody travels for fade across */
    for (let i = 0; i < cur.n; i++) {
      if (mo && cur.taken[i]) continue;
      if (locate(cur, fr, i, G)) emit(Q.x, Q.y, Q.r, Q.d >= 0.03);
    }
    if (prev && frPrev && mo) {
      for (let i = 0; i < prev.n; i++) {
        if (prev.taken[i]) continue;
        if (locate(prev, frPrev, i, 1 - G)) emit(Q.x, Q.y, Q.r, Q.d >= 0.03);
      }
      /* the travellers */
      for (let p = 0; p < mo.pa.length; p++) {
        const e = easeInOut(clamp((mo.t - mo.delay[p]) / TRAVEL, 0, 1));
        let x0 = 0, y0 = 0, r0 = 0, x1 = 0, y1 = 0, r1 = 0;
        if (locate(prev, frPrev, mo.pa[p])) { x0 = Q.x; y0 = Q.y; r0 = Q.d >= 0.03 ? Q.r : 0; }
        else continue;
        if (locate(cur, fr, mo.pb[p])) { x1 = Q.x; y1 = Q.y; r1 = Q.d >= 0.03 ? Q.r : 0; }
        else continue;
        const arc = Math.sin(Math.PI * e);
        /* a gentle bow to one side, so the pour swirls rather than slides */
        const dx = x1 - x0, dy = y1 - y0;
        const x = x0 + dx * e - dy * 0.14 * arc;
        const y = y0 + dy * e + dx * 0.14 * arc;
        let r = (r0 + (r1 - r0) * e) * (1 - 0.18 * arc);
        /* off the copy on the way, too */
        r *= 1 - arc + arc * clear(x, y);
        emit(x, y, r, r > 0);
      }
    }
    if (rings.length)
      for (let i = 0; i < s.airX.length; i++) {
        const x = s.airX[i], y = s.airY[i];
        const sw = swell(x, y);
        if (sw < 0.02) continue;
        emit(x, y, s.airR * Math.min(1, sw * 1.5) * clear(x, y), true);
      }

    /* ── the glyphs, only where the wake is; fainter out in the air ── */
    g.font = s.font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let j = 0; j < s.rows; j++) {
      const cy = (j + 0.5) * s.ch;
      for (let i = 0; i < s.cols; i++) {
        const k = j * s.cols + i;
        const cx = (i + 0.5) * s.cw;
        const h = Math.max(s.heat[k], handHeat(cx, cy));
        if (h <= COLD) continue;
        const m = frPrev ? frPrev.at(cx, cy) * (1 - G) + fr.at(cx, cy) * G : fr.at(cx, cy);
        const inShape = m > 0.08;
        if (!inShape && h <= COLD * 2) continue;
        const hv = h * (0.55 + 0.45 * (inShape ? Math.max(m, 0.35) : 0));
        /* the warm part shimmers, the cold field holds still */
        let u = Math.min(1, hv) * top + 0.5;
        u += (hash(k, s.deal) - 0.5) * 1.6 * Math.min(1, hv * 2);
        const idx = clamp(Math.floor(u), 1, top);
        let x = cx, y = cy;
        if (lean > 0.002) {
          const dx = s.px - x, dy = s.py - y;
          const d2 = dx * dx + dy * dy;
          if (d2 < far2) {
            const f = 1 - d2 / far2;
            const d = Math.sqrt(d2) || 1;
            /* toward the hand by a share of the gap, never past it */
            const mv = Math.min(d * 0.6, 14 * lean * f * f);
            x += (dx / d) * mv;
            y += (dy / d) * mv;
          }
        }
        g.globalAlpha = smooth(COLD, COLD * 4, h) * (inShape ? 1 : clamp(h * 1.4, 0, 0.7));
        if (idx === 1) {
          g.beginPath();
          g.arc(x, y, Math.max(0.8, knobs.grain * 0.08), 0, Math.PI * 2);
          g.fill();
        } else g.fillText(ramp[idx], x, y);
      }
    }
    g.globalAlpha = 1;

    if (!gpu) return;
    const { gl, u } = gpu;
    /* 1 · the dots, solid, into A */
    gl.bindFramebuffer(gl.FRAMEBUFFER, gpu.a.fbo);
    gl.viewport(0, 0, gpu.fw, gpu.fh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(gpu.dot);
    gl.uniform2f(u.view, s.W, s.H);
    gl.uniform1f(u.pad, 1 / s.fs);
    gl.uniform1f(u.scale, s.fs);
    gl.bindVertexArray(gpu.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.inst);
    if (s.dots.length > gpu.cap) {
      gl.bufferData(gl.ARRAY_BUFFER, s.dots.byteLength, gl.DYNAMIC_DRAW);
      gpu.cap = s.dots.length;
    }
    if (n) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.dots, 0, n * 3);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    gl.disable(gl.BLEND);
    /* 2 · blur, across then down, the tool's σ */
    const sig = s.sigma * s.fs, N = Math.min(MAX_TAPS, Math.ceil(sig * 3));
    const w = new Float32Array(MAX_TAPS + 1);
    let sum = 0;
    for (let i = 0; i <= N; i++) { w[i] = Math.exp(-(i * i) / (2 * sig * sig)); sum += i ? 2 * w[i] : w[i]; }
    for (let i = 0; i <= N; i++) w[i] /= sum;
    gl.useProgram(gpu.blur);
    gl.uniform1fv(u.w, w);
    gl.uniform1i(u.n, N);
    gl.uniform1i(u.bS, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(gpu.empty);
    for (const [src, dst, dir] of [[gpu.a, gpu.b, [1, 0]], [gpu.b, gpu.a, [0, 1]]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2i(u.dir, dir[0], dir[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* 3 · cut: alpha × 22 − 10, as the mark's filter does */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, dotsCanvas.width, dotsCanvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(gpu.cut);
    gl.bindTexture(gl.TEXTURE_2D, gpu.a.tex);
    gl.uniform1i(u.cS, 0);
    gl.uniform2f(u.canvas, dotsCanvas.width, dotsCanvas.height);
    gl.uniform2f(u.cut, FUSED.slope, FUSED.offset);
    gl.uniform3f(u.ink, s.ink[0], s.ink[1], s.ink[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };

  /* the loop runs only while the wake is warm or the hand is moving */
  /* LA: or while the ambient motion is on, or a morph runs, and the block is on screen */
  const live = () => s.onScreen && !document.hidden;
  const drifting = () => knobs.drift > 0 && !reduced.matches && live();
  const run = () => {
    if (s.raf || s.dead) return;
    let prev = performance.now();
    const step = (t: number) => {
      const dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      /* the cooling: the same fraction off every cell, so a trail
         of seconds T is down to a twentieth after T */
      const keep = Math.exp((-dt * 3) / Math.max(0.1, knobs.trail));
      let warm = 0;
      for (let k = 0; k < s.heat.length; k++) {
        const h = s.heat[k] * keep;
        s.heat[k] = h < 0.003 ? 0 : h;
        if (h > warm) warm = h;
      }
      /* the swells run outward for RING_S and are gone */
      s.rings = s.rings.filter((r) => (r.t += dt) < RING_S);
      /* the lean follows the hand in and out */
      s.near += ((s.inside ? 1 : 0) - s.near) * (1 - Math.pow(0.004, dt));
      s.tick += dt;
      if (s.tick > 0.07) { s.tick = 0; s.deal++; }
      if (drifting()) s.time += dt * knobs.drift;
      /* a morph advances only while it can be seen, and lands when done */
      if (s.morph && live() && (s.morph.t += dt) >= s.morph.end) {
        s.prev?.taken.fill(0);
        s.cur?.taken.fill(0);
        s.prev = null;
        s.morph = null;
      }
      paint();
      const still =
        warm === 0 && !s.rings.length && Math.abs((s.inside ? 1 : 0) - s.near) < 0.004 && !drifting() && !(s.morph && live());
      s.raf = still ? 0 : requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
  };

  /* the pointer in the block's own units */
  const where = (e: PointerEvent) => {
    const r = root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /* the hand stamps along the whole line since its last frame, a
     stamp every third of a radius, so a flick is one stroke */
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch" && e.buttons === 0) return;
    const { x, y } = where(e);
    const rad = radius();
    if (Number.isNaN(s.lx)) { s.lx = x; s.ly = y; }
    const d = Math.hypot(x - s.lx, y - s.ly);
    const steps = Math.max(1, Math.ceil(d / (rad / 3)));
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      stamp(s.lx + (x - s.lx) * f, s.ly + (y - s.ly) * f, rad, 0.5);
    }
    s.lx = x; s.ly = y; s.px = x; s.py = y;
    s.inside = true;
    run();
  };
  const enter = (e: PointerEvent) => { s.lx = NaN; move(e); };
  const leave = () => { s.inside = false; s.lx = NaN; run(); };
  const press = (e: PointerEvent) => {
    const { x, y } = where(e);
    s.rings.push({ x, y, t: 0 });
    run();
  };
  host.addEventListener("pointerenter", enter);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("pointercancel", leave);
  host.addEventListener("pointerdown", press);

  /* LA: the shapes take a moment to sample, so a drag-resize rebuilds once it settles */
  let settle = 0;
  const idle: number[] = [];
  /* shapes to have laid out before they are asked for; again after every rebuild */
  const wanted = new Set<ShapeName>();
  const later = (f: () => void) =>
    idle.push(window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 1500 }) : window.setTimeout(f, 300));
  const warmUp = () => { for (const sh of wanted) later(() => { if (!s.dead && s.W) layerFor(sh); }); };
  const rebuild = () => { build(); paint(); run(); warmUp(); };
  const ro = new ResizeObserver(() => {
    if (!s.cur) return rebuild();
    clearTimeout(settle);
    settle = window.setTimeout(rebuild, 160);
  });
  ro.observe(root);
  const io = new IntersectionObserver(([en]) => { s.onScreen = en.isIntersecting; if (s.onScreen) run(); });
  io.observe(root);
  const onMotion = () => run();
  reduced.addEventListener("change", onMotion);
  document.addEventListener("visibilitychange", onMotion);
  /* the glyph face and the copy's own fonts may arrive after the first paint */
  document.fonts?.ready.then(() => { if (!s.dead) { readInk(); measure(); paint(); } });

  return {
    knobs,
    set(k, v) {
      if (k === "shape") return morph(v as ShapeName);
      knobs[k] = v;
      if (k === "grain" || k === "scale") build();
      paint();
      run();
    },
    morph,
    prepare(shapes) {
      for (const sh of shapes) wanted.add(sh);
      if (s.cur) warmUp();
    },
    destroy() {
      s.dead = true;
      clearTimeout(settle);
      for (const id of idle) {
        window.cancelIdleCallback?.(id);
        clearTimeout(id);
      }
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      io.disconnect();
      reduced.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onMotion);
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointercancel", leave);
      host.removeEventListener("pointerdown", press);
      gpu?.gl.getExtension("WEBGL_lose_context")?.loseContext();
      dotsCanvas.remove();
      glyphCanvas.remove();
    },
  };
}
