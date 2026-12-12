"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AmbientField } from "@/components/field/AmbientField";
import { SHAPES, type FieldController, type ShapeName } from "@/components/field/engine";
import { likes } from "@/content/site";
import s from "./hero.module.css";

/* how long each word holds, counted from the start of its pour, s */
const HOLD = 7;
const spoken = `Intelligence, like ${likes
  .map((l) => l.word)
  .join(", ")
  .replace(/, ([^,]*)$/, " and $1")}.`;

/* The home hero: "Intelligence, like ___." The word runs through air,
   water and gravity, and the field pours into each one's shape.
   It holds still under reduced motion and while off screen.
   ?hero=<shape> pins it to one shape, for looking at. */
export function Hero() {
  const [at, setAt] = useState(0);
  const ctl = useRef<FieldController | null>(null);
  const pinned = useRef(false);
  const section = useRef<HTMLElement>(null);

  const ready = useCallback((c: FieldController) => {
    ctl.current = c;
    const asked = new URLSearchParams(location.search).get("hero");
    if (asked && SHAPES.includes(asked as ShapeName)) {
      pinned.current = true;
      const j = likes.findIndex((l) => l.shape === asked);
      if (j >= 0) setAt(j);
      c.morph(asked as ShapeName, true);
      return;
    }
    c.prepare(likes.map((l) => l.shape));
  }, []);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let seen = true,
      held = 0,
      i = 0;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    if (section.current) io.observe(section.current);
    const tick = window.setInterval(() => {
      if (pinned.current || reduce.matches || !seen || document.hidden) return;
      held += 0.25;
      if (held < HOLD) return;
      held = 0;
      i = (i + 1) % likes.length;
      setAt(i);
      ctl.current?.morph(likes[i].shape);
    }, 250);
    return () => {
      clearInterval(tick);
      io.disconnect();
    };
  }, []);

  const n = likes.length;
  return (
    <section className={s.hero} ref={section}>
      <div className={s.barRoom} data-field-avoid aria-hidden="true" />
      <AmbientField
        hero
        melt
        shape={likes[0].shape}
        onReady={ready}
        label="Fused ink dots pouring from shape to shape: drifting clouds, a stream, an orbit with a moon going round it. The pointer opens a trail of characters through them."
      />
      <div className={`wrap ${s.copy}`}>
        <h1 className="display" data-field-avoid>
          <span className={s.sr}>{spoken}</span>
          <span aria-hidden="true">
            Intelligence,
            <br />
            like{" "}
            <span className={s.words}>
              {likes.map((l, j) => (
                <span
                  key={l.word}
                  className={s.word}
                  data-state={j === at ? "on" : j === (at - 1 + n) % n ? "off" : "next"}
                >
                  {l.word}.
                </span>
              ))}
            </span>
          </span>
        </h1>
        <p className="lede" data-field-avoid>
          Lab Ambient is building superintelligence that disappears into everyday life, as ordinary as air, water and
          gravity.
        </p>
        <div className={s.ctas} data-field-avoid>
          <Link href="/about" className="btn solid">
            Our vision
          </Link>
          <Link href="/research" className="btn">
            Research <span className="arrow">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
