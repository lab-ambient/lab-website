import type { Metadata } from "next";
import Link from "next/link";
import { ClosingCall, PageHead } from "@/components/sections";
import { pillars } from "@/content/vision";
import p from "../pages.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "Lab Ambient is building superintelligence that disappears into everyday life.",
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
        <div className={p.split}>
          <p className="eyebrow">The name</p>
          <p className={p.statement}>
            Lab comes first on purpose. <span>The lab is the focused work; ambient is what it becomes: everywhere, and unnoticed.</span>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className={p.rows}>
            {pillars.map((x, i) => (
              <div key={x.title} className={p.row}>
                <span className={p.num}>0{i + 1}</span>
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
          <h2 className="h2">
            Research, open source and hardware.
          </h2>
        </div>
        <div className={p.trio}>
          <div>
            <h3 className="h3">Research</h3>
            <p>Questions about how intelligence can live closer to people: on devices, in memory, across data that stays where it is.</p>
            <Link href="/research" className="link-arrow">
              Research &amp; Insights →
            </Link>
          </div>
          <div>
            <h3 className="h3">Open source</h3>
            <p>Toolkits for packaging, optimizing and governing models, published with their evidence and their limits.</p>
            <Link href="/research" className="link-arrow">
              Projects →
            </Link>
          </div>
          <div>
            <h3 className="h3">Hardware</h3>
            <p>ORBIT, a concept for a wearable you build from modules, around your own day.</p>
            <Link href="/products" className="link-arrow">
              ORBIT →
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className={p.split}>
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
