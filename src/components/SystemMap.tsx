import Link from "next/link";
import { strands } from "@/content/system";
import { SPOTS, TALL, WIDE, along, type StrandId } from "@/lib/strands";
import { Mark } from "./Mark";
import { SystemThreads } from "./SystemThreads";
import s from "./system.module.css";

/* The system diagram: the lab's mark on a card, four fine dotted threads
   from it to the page's edges, what we have strung along them. The threads
   are lib/strands.ts; SystemThreads draws and moves them. */

const pct = (v: number) => `${(100 * v).toFixed(2)}%`;
function place(id: StrandId, i: number) {
  const wide = SPOTS[id].wide[i], tall = SPOTS[id].tall[i];
  const [x, y] = along(WIDE[id], wide), [tx, ty] = along(TALL[id], tall);
  return {
    "data-strand": id,
    "data-wide": wide,
    "data-tall": tall,
    style: { "--x": pct(x), "--y": pct(y), "--tx": pct(tx), "--ty": pct(ty) } as React.CSSProperties,
  };
}

export function SystemMap() {
  return (
    <div className={s.map}>
      <SystemThreads />
      <div className={s.core} data-core>
        <Mark size={132} id="core" title="Lab Ambient" />
      </div>
      {strands.map((st) => (
        <section key={st.id} className={s.strand} data-id={st.id} aria-label={st.title}>
          <div className={s.head}>
            <h3 className="h3">{st.title}</h3>
            <p>{st.line}</p>
          </div>
          {st.ask && (
            <p className={`${s.node} ${s.ask}`} {...place(st.id, 0)}>
              &ldquo;{st.ask}&rdquo;
            </p>
          )}
          {st.nodes.map((n, i) => {
            const out = n.href.startsWith("http");
            return (
              <Link
                key={n.name}
                className={`${s.node} ${s.pill}`}
                data-open={n.open}
                {...place(st.id, i + (st.ask ? 1 : 0))}
                href={n.href}
                {...(out && { target: "_blank", rel: "noreferrer" })}
              >
                {n.name}
                {!n.open && <span className={s.sr}> (not built yet)</span>}
              </Link>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export function SystemKey() {
  return (
    <p className={`wrap ${s.key}`}>
      <span data-open="true">Open source today</span>
      <span data-open="false">Not built yet</span>
    </p>
  );
}
