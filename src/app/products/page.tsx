import type { Metadata } from "next";
import { NasBox, OrbitBand } from "@/components/Orbit";
import { OutLinks, PageHead } from "@/components/sections";
import { orbit } from "@/content/orbit";
import { nas } from "@/content/system";
import p from "../pages.module.css";

export const metadata: Metadata = {
  title: "Products",
  description: "The physical interface to personal intelligence: ORBIT, a wearable you build from modules, and an AI NAS that runs a large model at home. Both are still ahead of us.",
};

/* ORBIT lives on its own site, so its half of this page is the way in, not a
   second copy of it. The AI NAS has no site yet: what we can say is here. */
export default function Products() {
  return (
    <>
      <PageHead
        eyebrow="Products"
        title={
          <>
            The physical interface
            <br />
            <span className="dim">to personal intelligence.</span>
          </>
        }
        lede="Intelligence needs a way to reach you and a place to live: ORBIT on your body, the AI NAS in your home. ORBIT is expected to go on sale in 2028. The AI NAS is planned, with no date yet."
      />

      <section className="wrap">
        <div id="orbit" className={`halves ${p.product}`}>
          <div className={p.productCopy}>
            <span className="tag">{orbit.release}</span>
            <h2 className="h2">
              {orbit.name}. <br />
              <span className="dim">{orbit.tagline}</span>
            </h2>
            <p className="lede">{orbit.line} It has a site of its own, where you can build a band and see what each module senses.</p>
            <p className={p.note}>{orbit.status}</p>
            <a href={orbit.site} target="_blank" rel="noreferrer" className="btn solid">
              Visit the ORBIT site <span className="arrow">↗</span>
            </a>
          </div>
          <OrbitBand tall />
        </div>

        <div id="ai-nas" className={`halves ${p.product} ${p.flip}`}>
          <div className={p.productCopy}>
            <span className="tag">Planned</span>
            <h2 className="h2">
              {nas.name}. <br />
              <span className="dim">{nas.tagline}</span>
            </h2>
            <p className="lede">{nas.line}</p>
            <p className={p.note}>{nas.status} The drawing is a sketch, not the design.</p>
          </div>
          <NasBox tall />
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
