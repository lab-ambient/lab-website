import type { Metadata } from "next";
import Link from "next/link";
import { DotArt } from "@/components/DotArt";
import { ClosingCall, PageHead } from "@/components/sections";
import { strands } from "@/content/system";
import { pillars } from "@/content/vision";
import p from "../pages.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "Lab Ambient is building superintelligence that disappears into everyday life.",
};

/* what there is today under each line of the system diagram */
const WORK = {
  algorithms: { text: "Toolkits for shrinking, packaging and checking models.", link: "Kerneloom, Ambit, Cohortplane", href: "/research#kerneloom" },
  agents: { text: "An agent that keeps a memory of long video and searches it to answer a question.", link: "Visual Agentic Memory", href: "/research#visual-agentic-memory" },
  apps: { text: "A workspace for your health records on your own server, and a planned app for ORBIT.", link: "Somafold", href: "/research#somafold" },
  hardware: { text: "ORBIT, a wearable you build from modules, expected in 2028, and an AI NAS we are planning for the home.", link: "Products", href: "/products" },
};

export default function About() {
  return (
    <>
      <PageHead
        eyebrow="About"
        title={
          <>
            Intelligence <span className="dim">should be</span>
            <br />
            infrastructure.
          </>
        }
        lede="Lab Ambient wants superintelligence to become as ordinary as air, water and gravity: always there, rarely noticed, shared by everyone."
      />

      <section className="wrap">
        <div className="halves">
          <p className="eyebrow">The name</p>
          <p className={p.statement}>
            Lab comes first on purpose. <span>The lab is the focused work; ambient is what it becomes: everywhere, and unnoticed.</span>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className={p.rows}>
            {pillars.map((x) => (
              <div key={x.title} className={p.row}>
                <DotArt name={x.art} className={p.glyph} />
                <h2 className="h3">{x.title}</h2>
                <p>{x.long}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="section-head">
          <p className="eyebrow">What we do</p>
          <h2 className="h2">The whole path, from algorithms to hardware.</h2>
        </div>
        <div className={p.four}>
          {strands.map((x) => (
            <div key={x.id}>
              <h3 className="h3">{x.title}</h3>
              <p className={p.why}>{x.line}</p>
              <p>{WORK[x.id].text}</p>
              <Link href={WORK[x.id].href} className="link-arrow">
                {WORK[x.id].link} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="halves">
            <p className="eyebrow">How we work</p>
            <div>
              <p className={p.statement}>
                We publish our results, failures included. <span>Every project says who it is for and what it does not do yet.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <ClosingCall />
    </>
  );
}
