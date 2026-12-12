"use client";

import { useEffect, useRef } from "react";
import { NARROW, TALL, WIDE, along, type Curve, type StrandId } from "@/lib/strands";
import s from "./system.module.css";

/* The diagram's threads, moving. The dots run along each thread: in from
   algorithms and hardware, out to agents and apps. The threads sway a
   little and carry their labels. Every few seconds a swell comes in on one
   side, the mark's light turns to meet it, and a swell leaves on the other.
   The pointer parts the dots; on a label, it sends a swell from there.
   Reduced motion gets the same picture, still. */

const IDS: StrandId[] = ["algorithms", "hardware", "agents", "apps"];
const OUT = new Set<StrandId>(["agents", "apps"]);
const TURNS: [StrandId, StrandId][] = [["algorithms", "agents"], ["hardware", "apps"], ["algorithms", "apps"], ["hardware", "agents"]];

const GAP = 8; /* px between dots */
const DOT = 1.2; /* radius */
const FLOW = 22; /* px/s */
const SPEED = 300; /* px/s, a swell */
const REST = 0.7; /* s between one exchange and the next */
const HOLD = 0.4; /* s the card keeps a swell before the answer leaves */
const REACH = 84; /* px around the pointer */
const N = 120; /* steps a curve is measured in */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Label = { el: HTMLElement; t: number; x: number; y: number };
type Thread = {
  id: StrandId; curve: Curve; labels: Label[]; phase: number;
  xs: Float32Array; ys: Float32Array; at: Float32Array; /* the curve now, and its length so far */
  len: number; end: number; /* where it goes under the card */
};
type Swell = { th: Thread; s: number; way: 1 | -1; then?: StrandId; hold?: number };

export function SystemThreads() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current, map = cv?.parentElement, ctx = cv?.getContext("2d");
    if (!cv || !map || !ctx) return;
    const card = map.querySelector<HTMLElement>("[data-core]")!;
    const mark = card.querySelector("svg")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = matchMedia(NARROW);

    let W = 0, H = 0, half = 0, tall = false, ink = "#000";
    let threads: Thread[] = [];
    let swells: Swell[] = [];
    let raf = 0, last = 0, time = 0, turn = 0, wait = 0.8, bump = 0, lit = 0, seen = false;
    const ptr = { x: 0, y: 0, on: false, k: 0 };

    const light = (angle: number | null) => mark.dispatchEvent(new CustomEvent("mark:light", { detail: angle }));
    const from = (x: number, y: number) => (Math.atan2(y - H / 2, x - W / 2) * 180) / Math.PI;

    const measure = () => {
      W = map.clientWidth; H = map.clientHeight; half = card.offsetWidth / 2; tall = narrow.matches;
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ink = getComputedStyle(map).color;
      const plan = tall ? TALL : WIDE;
      threads = IDS.map((id, i) => ({
        id, curve: plan[id], phase: i * 1.9, len: 0, end: 0,
        xs: new Float32Array(N + 1), ys: new Float32Array(N + 1), at: new Float32Array(N + 1),
        labels: [...map.querySelectorAll<HTMLElement>(`[data-strand="${id}"]`)]
          .filter((el) => el.offsetParent)
          .map((el) => {
            const t = Number(tall ? el.dataset.tall : el.dataset.wide), [x, y] = along(plan[id], t);
            return { el, t, x: x * W, y: y * H };
          }),
      }));
      swells = [];
    };

    /* the thread as it hangs at this moment; the card's end stays put */
    const shape = (th: Thread) => {
      const a = still ? 0 : tall ? 6 : 13;
      const c = th.curve.map(([x, y], i) => {
        const off = [0.5, 1, 0.8, 0][i] * a * Math.sin(time * [0.7, 0.9, 0.75, 0][i] + th.phase + i * 1.3);
        return tall ? [x * W + off, y * H] : [x * W, y * H + off];
      }) as [number, number][];
      th.end = 0;
      for (let j = 0; j <= N; j++) {
        const [x, y] = along(c, j / N);
        th.xs[j] = x; th.ys[j] = y;
        th.at[j] = j ? th.at[j - 1] + Math.hypot(x - th.xs[j - 1], y - th.ys[j - 1]) : 0;
        if (!th.end && Math.abs(x - W / 2) < half && Math.abs(y - H / 2) < half) th.end = th.at[j];
      }
      th.len = th.at[N];
      th.end ||= th.len;
    };
    const lengthAt = (th: Thread, t: number) => {
      const j = Math.min(N - 1, Math.floor(t * N));
      return th.at[j] + (th.at[j + 1] - th.at[j]) * (t * N - j);
    };
    /* how swollen the thread is at s: a quick front and a longer tail */
    const swollen = (th: Thread, at: number) => {
      let v = 0;
      for (const w of swells) {
        if (w.th !== th || w.hold) continue;
        const d = (at - w.s) * w.way;
        v = Math.max(v, Math.exp(-((d / (d > 0 ? 16 : 44)) ** 2)));
      }
      return v;
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = ink;
      for (const th of threads) {
        shape(th);
        const fade = tall ? 40 : W * 0.15;
        const run = (((time * FLOW * (OUT.has(th.id) ? -1 : 1)) % GAP) + GAP) % GAP;
        let j = 0;
        for (let d = run; d < th.end; d += GAP) {
          while (j < N - 1 && th.at[j + 1] < d) j++;
          const f = (d - th.at[j]) / (th.at[j + 1] - th.at[j] || 1);
          let x = th.xs[j] + (th.xs[j + 1] - th.xs[j]) * f, y = th.ys[j] + (th.ys[j + 1] - th.ys[j]) * f;
          const v = swollen(th, d);
          let r = DOT + 2.9 * v;
          if (ptr.k > 0.01) {
            const dx = x - ptr.x, dy = y - ptr.y, q = Math.hypot(dx, dy) || 1;
            if (q < REACH) {
              const p = (1 - q / REACH) ** 2 * ptr.k;
              x += (dx / q) * p * 30; y += (dy / q) * p * 30; r += p * 1.6;
            }
          }
          ctx.globalAlpha = Math.max(smooth(0, fade, d), v * smooth(0, fade * 0.4, d));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 7);
          ctx.fill();
        }
        if (still) continue;
        for (const l of th.labels) {
          const j = Math.min(N - 1, Math.floor(l.t * N)), f = l.t * N - j;
          const x = th.xs[j] + (th.xs[j + 1] - th.xs[j]) * f, y = th.ys[j] + (th.ys[j + 1] - th.ys[j]) * f;
          const k = 1 + 0.07 * swollen(th, lengthAt(th, l.t));
          l.el.style.transform = `translate(-50%, -50%) translate(${(x - l.x).toFixed(2)}px, ${(y - l.y).toFixed(2)}px) scale(${k.toFixed(4)})`;
        }
      }
    };

    const thread = (id: StrandId) => threads.find((t) => t.id === id)!;
    /* the light turns to a thread, as far out as it still reads as a side */
    const face = (th: Thread) => {
      const j = Math.floor(N * 0.45);
      if (!ptr.on) light(from(th.xs[j], th.ys[j]));
      lit = 1.3;
    };
    const step = (dt: number) => {
      time += dt;
      ptr.k += ((ptr.on ? 1 : 0) - ptr.k) * Math.min(1, dt * 7);
      const next: Swell[] = [];
      swells = swells.filter((w) => {
        if (w.hold) {
          w.hold = Math.max(0, w.hold - dt);
          if (!w.hold) { w.s = w.th.end; face(w.th); }
          return true;
        }
        w.s += w.way * (tall ? SPEED * 0.5 : SPEED) * dt;
        if (w.way < 0) return w.s > -60;
        if (w.s < w.th.end) return true;
        /* it reaches the card: the light turns to where it came from, the
           card gives a little, then the answer leaves on the other side */
        face(w.th);
        bump = 1;
        if (w.then) next.push({ th: thread(w.then), s: 0, way: -1, hold: HOLD });
        return false;
      });
      swells.push(...next);
      if (lit > 0 && (lit -= dt) <= 0 && !ptr.on) light(null);
      if (!swells.length && (wait -= dt) <= 0) {
        const [a, b] = TURNS[turn++ % TURNS.length];
        swells.push({ th: thread(a), s: 0, way: 1, then: b });
        wait = REST;
      }
      bump *= Math.exp(-dt * 5);
      card.style.transform = `translate(-50%, -50%) scale(${(1 + 0.025 * bump).toFixed(4)})`;
    };
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (seen && !still) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };

    /* the light comes from the pointer anywhere over the diagram */
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || still) return;
      const r = map.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true;
      light(from(ptr.x, ptr.y));
    };
    const leave = () => { ptr.on = false; light(null); };
    const over = (e: PointerEvent) => {
      if (still) return;
      const el = (e.target as Element).closest?.<HTMLElement>("[data-strand]");
      if (!el || el.contains(e.relatedTarget as Node | null)) return;
      const th = threads.find((t) => t.labels.some((l) => l.el === el)), l = th?.labels.find((q) => q.el === el);
      if (th && l && !swells.some((w) => w.th === th && w.way > 0)) swells.push({ th, s: lengthAt(th, l.t), way: 1 });
    };

    const size = new ResizeObserver(() => { measure(); draw(); });
    const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    size.observe(map);
    view.observe(map);
    map.addEventListener("pointermove", move);
    map.addEventListener("pointerleave", leave);
    map.addEventListener("pointerover", over);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      view.disconnect();
      map.removeEventListener("pointermove", move);
      map.removeEventListener("pointerleave", leave);
      map.removeEventListener("pointerover", over);
      card.style.transform = "";
      for (const th of threads) for (const l of th.labels) l.el.style.transform = "";
    };
  }, []);

  return <canvas ref={ref} className={s.threads} aria-hidden="true" />;
}
