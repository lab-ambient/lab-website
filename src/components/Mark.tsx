"use client";

import { useEffect, useRef } from "react";
import { FUSED, dotRadius, grainOf, markSamples } from "@/lib/fused-dots";

/* The mark: the Fused dots sphere at the logo tool's defaults, as SVG.
   The filter is the tool's own: blur, then alpha × 22 − 10.
   Small marks get the tool's grain: fewer, bigger dots (see grainOf).

   Now and then the light goes once round the ball. That is the tool's Light
   angle slider played through 360°, one degree at a time (the slider's
   step): each angle lights the ball from there and samples it again with
   the same seed, exactly as the tool redraws it. The ball does not spin.
   A click on the logo turns it too, and while the pointer is over the logo
   the light comes from the pointer. Reduced motion stops only the turns
   that start on their own. */

const TURN = { every: 18000, first: 9000, takes: 3000 };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const r2 = (v: number) => Math.round(v * 100) / 100;
const cache = new Map<string, { h: number; circles: (readonly [number, number, number])[] }>();
function dotsAt(g: number, light: number) {
  const key = `${g}|${light}`;
  let v = cache.get(key);
  if (!v) {
    const { h, pts } = markSamples(g, light);
    v = { h, circles: pts.map((q) => [r2(q.x), r2(q.y), r2(dotRadius(q.sp, q.d, FUSED.dot, g))] as const) };
    cache.set(key, v);
    if (cache.size > 800) cache.delete(cache.keys().next().value!);
  }
  return v;
}
const markup = (circles: (readonly [number, number, number])[]) =>
  circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");

export function Mark({ size = 28, id = "mark", className, title }: { size?: number; id?: string; className?: string; title?: string }) {
  const g = grainOf(size);
  const { h, circles } = dotsAt(g, FUSED.light);
  const E = h + 12;
  const dots = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = dots.current, svg = el?.ownerSVGElement, host = svg?.parentElement;
    if (!el || !svg || !host) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, timer = 0, shown: number = FUSED.light;
    let now: number = FUSED.light; // the light angle, unrounded
    let aim: number | null = null; // the pointer's angle, while it hovers
    let spin: { from: number; t0: number } | null = null;

    const draw = (a: number) => {
      const light = ((Math.round(a) % 360) + 360) % 360;
      if (light === shown) return;
      shown = light;
      el.innerHTML = markup(dotsAt(g, light).circles);
      svg.setAttribute("data-light", String(light));
    };
    const frame = (t: number) => {
      raf = 0;
      if (spin) {
        const k = Math.min(1, Math.max(0, (t - spin.t0) / TURN.takes));
        now = spin.from + 360 * ease(k);
        if (k >= 1) { now = spin.from; spin = null; }
      } else {
        /* follow the pointer, or drift back to rest, the short way round */
        const d = ((((aim ?? FUSED.light) - now) % 360) + 540) % 360 - 180;
        if (Math.abs(d) < 0.5) { now += d; draw(now); return; }
        now += d * (aim === null ? 0.1 : 0.3);
      }
      draw(now);
      raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const turn = () => { spin = { from: now, t0: performance.now() }; wake(); };

    /* now and then, unless off screen, hovered or already turning */
    const every = (ms: number) => {
      if (still) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const r = svg.getBoundingClientRect();
        if (!spin && aim === null && r.bottom > 0 && r.top < innerHeight) turn();
        every(TURN.every);
      }, ms);
    };
    every(TURN.first);

    /* a click on the logo (mark or wordmark) turns it once; the next turn
       on its own then waits a full round from here */
    const click = () => { if (spin) return; turn(); every(TURN.every); };
    /* hovering, the light comes from the pointer: 0° = right, 90° = below */
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = svg.getBoundingClientRect();
      aim = (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
      if (!spin) wake();
    };
    const leave = () => { aim = null; if (!spin) wake(); };
    /* something else on the page can point the light: an angle, or null to let go */
    const light = (e: Event) => { aim = (e as CustomEvent<number | null>).detail; if (!spin) wake(); };
    svg.addEventListener("mark:light", light);
    host.addEventListener("click", click);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      svg.removeEventListener("mark:light", light);
      host.removeEventListener("click", click);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [g]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-h} ${-h} ${2 * h} ${2 * h}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-light={FUSED.light}
    >
      <defs>
        <filter id={`${id}-f`} filterUnits="userSpaceOnUse" x={-E} y={-E} width={2 * E} height={2 * E}>
          <feGaussianBlur stdDeviation={r2(FUSED.blur * g)} />
          <feColorMatrix values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${FUSED.slope} ${-FUSED.offset}`} />
        </filter>
      </defs>
      {/* the turn redraws these dots itself, so React does not own them */}
      <g ref={dots} fill="currentColor" filter={`url(#${id}-f)`} dangerouslySetInnerHTML={{ __html: markup(circles) }} />
    </svg>
  );
}
