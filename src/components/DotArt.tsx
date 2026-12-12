import { ART, type ArtName } from "@/lib/art";
import { FUSED, dotRadius, poissonTile } from "@/lib/fused-dots";

/* One of the small pictures in src/lib/art.ts, drawn on the server as SVG
   the way the mark is: sampled, blurred, cut. Dots of nearly the same size
   share one path of round-capped points, which keeps the page light. */

const STEP = 0.1;
const sheets = new Map<string, [width: number, d: string][]>();
function sheet(name: ArtName, g: number) {
  const key = `${name}|${g}`;
  let v = sheets.get(key);
  if (!v) {
    const { w, h, dens } = ART[name];
    const sizes = new Map<number, string>();
    for (const q of poissonTile(dens, w, h, FUSED.minS * g, FUSED.maxS * g, FUSED.seed)) {
      const r = Math.round(dotRadius(q.sp, q.d, FUSED.dot, g) / STEP);
      sizes.set(r, `${sizes.get(r) ?? ""}M${q.x.toFixed(1)} ${q.y.toFixed(1)}h.01`);
    }
    v = [...sizes].map(([r, d]) => [Math.round(r * STEP * 200) / 100, d]);
    sheets.set(key, v);
  }
  return v;
}

/* g: the grain, as in the mark: below 1 the dots are finer and hold thin lines */
export function DotArt({ name, g = 0.8, className }: { name: ArtName; g?: number; className?: string }) {
  const { w, h } = ART[name], id = `art-${name}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true">
      <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
        <feGaussianBlur stdDeviation={FUSED.blur * g} />
        <feColorMatrix values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${FUSED.slope} ${-FUSED.offset}`} />
      </filter>
      <g filter={`url(#${id})`} fill="none" stroke="currentColor" strokeLinecap="round">
        {sheet(name, g).map(([width, d]) => (
          <path key={width} d={d} strokeWidth={width} />
        ))}
      </g>
    </svg>
  );
}
