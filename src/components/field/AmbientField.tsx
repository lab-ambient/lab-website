"use client";

import { useEffect, useRef } from "react";
import { createField, RAMPS, SHAPES, type FieldController, type FieldKnobs } from "./engine";
import styles from "./field.module.css";

type Props = Partial<FieldKnobs> & {
  className?: string;
  label: string;
  /** the page's lead field: the tuner's Shape drives it */
  hero?: boolean;
  /** handed the field once it is mounted, to drive it from outside */
  onReady?: (ctl: FieldController) => void;
};

/* every mounted field, so one tuning panel can drive them all */
const live = new Map<FieldController, { hero: boolean }>();

export function AmbientField({ className, label, hero = false, onReady, ...knobs }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const shape = knobs.shape;

  useEffect(() => {
    const root = ref.current;
    if (!root?.parentElement) return;
    const ctl = createField(root, root.parentElement, knobs);
    live.set(ctl, { hero });
    onReady?.(ctl);
    if (new URLSearchParams(location.search).has("tune")) mountTuner();
    return () => {
      live.delete(ctl);
      ctl.destroy();
    };
    // knobs are read once per shape; the tuner changes them live
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, hero]);

  return <div ref={ref} className={`${styles.field} ${className ?? ""}`} role="img" aria-label={label} />;
}

/* ── a tuning panel, only with ?tune in the URL ── */
function mountTuner() {
  if (document.getElementById("field-tuner")) return;
  const first = [...live].find(([, m]) => m.hero)?.[0] ?? live.keys().next().value;
  if (!first) return;
  const panel = document.createElement("div");
  panel.id = "field-tuner";
  panel.className = styles.tuner;
  const rows: [keyof FieldKnobs, string, string[] | [number, number, number]][] = [
    ["shape", "Shape", [...SHAPES]],
    ["glyphs", "Glyphs", Object.keys(RAMPS)],
    ["grain", "Glyph size", [7, 24, 1]],
    ["scale", "Size", [0.5, 1.8, 0.05]],
    ["reach", "Reach", [0, 100, 1]],
    ["trail", "Trail s", [0.2, 4, 0.1]],
    ["pull", "Pull", [0, 100, 1]],
    ["drift", "Drift", [0, 4, 0.1]],
  ];
  for (const [k, name, o] of rows) {
    const lab = document.createElement("span");
    lab.textContent = name;
    const out = document.createElement("output");
    let el: HTMLInputElement | HTMLSelectElement;
    if (typeof o[0] === "string") {
      el = document.createElement("select");
      el.innerHTML = (o as string[]).map((v) => `<option>${v}</option>`).join("");
    } else {
      el = document.createElement("input");
      el.type = "range";
      [el.min, el.max, el.step] = (o as number[]).map(String);
      out.textContent = String(first.knobs[k]);
    }
    el.value = String(first.knobs[k]);
    el.addEventListener("input", () => {
      const v = el instanceof HTMLSelectElement ? el.value : Number(el.value);
      if (!(el instanceof HTMLSelectElement)) out.textContent = el.value;
      /* the shape is the hero's alone; the rest go to every field */
      if (k === "shape") first.set(k, v as never);
      else for (const c of live.keys()) c.set(k, v as never);
    });
    panel.append(lab, el, out);
  }
  document.body.append(panel);
}
