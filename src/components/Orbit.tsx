"use client";

import Image from "next/image";
import band from "@/assets/orbit/band.webp";
import { AmbientField } from "./field/AmbientField";
import s from "./orbit.module.css";

/* the lens follows the pointer, in the block's own px */
function aim(e: React.PointerEvent<HTMLDivElement>) {
  const el = e.currentTarget, r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
}
function lens(e: React.PointerEvent<HTMLDivElement>, on: boolean) {
  aim(e);
  e.currentTarget.dataset.lens = on ? "on" : "off";
}

/* ORBIT in the home page's fused dots, and under the pointer a lens onto
   the real band, its own render: it follows the hand and closes when it leaves */
export function OrbitBand({ tall = false }: { tall?: boolean }) {
  return (
    <div
      className={`${s.band} ${tall ? s.tall : ""}`}
      onPointerEnter={(e) => lens(e, true)}
      onPointerDown={(e) => lens(e, true)}
      onPointerMove={aim}
      onPointerLeave={(e) => lens(e, false)}
      onPointerCancel={(e) => lens(e, false)}
      onPointerUp={(e) => e.pointerType !== "mouse" && lens(e, false)}
    >
      <div className={s.render}>
        <Image src={band} alt="" sizes="(min-width: 900px) 560px, 90vw" />
      </div>
      <AmbientField className={s.dots} shape="band" grain={11} reach={38} label="An ORBIT band drawn in fused dots: a row of modules on a strap" />
    </div>
  );
}

/* the AI NAS, drawn the same way; a sketch, so there is no render to show */
export function NasBox({ tall = false }: { tall?: boolean }) {
  return (
    <div className={`${s.band} ${tall ? s.tall : ""}`}>
      <AmbientField shape="nas" grain={11} reach={38} label="A sketch of the AI NAS in fused dots: a small upright base with a wide screen held out in front of it. Air drifts across the screen, and now and then the Lab Ambient mark lights up on it" />
    </div>
  );
}
