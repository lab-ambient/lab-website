import type { Metadata } from "next";
import { OrbitBand } from "@/components/Orbit";
import { OutLinks, PageHead } from "@/components/sections";
import { orbit } from "@/content/orbit";
import p from "../pages.module.css";

export const metadata: Metadata = {
  title: "ORBIT",
  description: orbit.line,
};

/* ORBIT lives on its own site: this page is the way in, not a second copy of it */
export default function Products() {
  return (
    <>
      <PageHead
        eyebrow="Products · ORBIT"
        title={
          <>
            ORBIT.
            <br />
            <span className="dim">{orbit.tagline}</span>
          </>
        }
        lede={orbit.line}
      />

      <section className="wrap">
        <OrbitBand tall />
        <div className={p.split} style={{ marginTop: 48 }}>
          <span className="tag" style={{ justifySelf: "start" }}>
            Concept
          </span>
          <div>
            <p className="lede">ORBIT is the lab’s first hardware, and it has a site of its own. That is where to build a band, see what each module senses and follow the project.</p>
            <p className={p.note}>{orbit.status}</p>
            <div style={{ marginTop: 32 }}>
              <a href={orbit.site} target="_blank" rel="noreferrer" className="btn solid">
                Visit the ORBIT site <span className="arrow">↗</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">On the ORBIT site</p>
            <h2 className="h2">Start wherever you like.</h2>
          </div>
          <OutLinks items={orbit.tour} />
        </div>
      </section>
    </>
  );
}
