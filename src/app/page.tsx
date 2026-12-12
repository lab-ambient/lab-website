import Link from "next/link";
import { DotArt } from "@/components/DotArt";
import { Hero } from "@/components/Hero";
import { NasBox, OrbitBand } from "@/components/Orbit";
import { SystemKey, SystemMap } from "@/components/SystemMap";
import { ClosingCall, PostList, ProjectGrid } from "@/components/sections";
import { orbit } from "@/content/orbit";
import { nas } from "@/content/system";
import { pillars } from "@/content/vision";
import s from "./home.module.css";

export default function Home() {
  return (
    <>
      <Hero />

      <section className={`section ${s.vision}`}>
        <div className="wrap">
          <p className="eyebrow">Vision</p>
          <blockquote className={s.quote}>
            <p>&ldquo;The most profound technologies are those that disappear.&rdquo;</p>
            <cite>Mark Weiser, 1991</cite>
          </blockquote>
          <p className={s.next}>
            Electricity did. Wi‑Fi did. <span>Intelligence is next.</span>
          </p>
          <div className={s.pillars}>
            {pillars.map((p) => (
              <div key={p.title} className={s.pillar}>
                <DotArt name={p.art} className={s.glyph} />
                <h3 className="h3">{p.title}</h3>
                <p>{p.short}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={s.system}>
        <div className={`wrap ${s.systemHead}`}>
          <p className="eyebrow">What we are building</p>
          <h2 className="h2">
            What it takes to make <br />
            intelligence ambient.
          </h2>
          <p className="lede">
            To be everywhere, intelligence has to run close to you, know you, and belong to you. So we work on the whole
            path, from algorithms to hardware.
          </p>
        </div>
        <SystemMap />
        <SystemKey />
      </section>

      <section className="section">
        <div className="wrap">
          <p className="eyebrow">Products</p>
          <div className={s.product}>
            <div className={s.productCopy}>
              <h2 className="h2">
                ORBIT. <br />
                <span className="dim">{orbit.tagline}</span>
              </h2>
              <p className="lede">{orbit.line}</p>
              <div className={s.productLinks}>
                <a href={orbit.site} target="_blank" rel="noreferrer" className="btn solid">
                  Visit the ORBIT site <span className="arrow">↗</span>
                </a>
                <span className="tag">{orbit.status.split(".")[0]}</span>
              </div>
            </div>
            <OrbitBand />
          </div>
          <div className={`${s.product} ${s.flip}`}>
            <div className={s.productCopy}>
              <h2 className="h2">
                {nas.name}. <br />
                <span className="dim">{nas.tagline}</span>
              </h2>
              <p className="lede">{nas.line}</p>
              <div className={s.productLinks}>
                <Link href="/products#ai-nas" className="btn">
                  About the {nas.name} <span className="arrow">→</span>
                </Link>
                <span className="tag">{nas.status.split(".")[0]}</span>
              </div>
            </div>
            <NasBox />
          </div>
        </div>
      </section>

      <section className={`section ${s.research}`}>
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Research &amp; Insights</p>
            <h2 className="h2">
              Open-source research. <br />
              <span className="dim">For anyone to build on.</span>
            </h2>
            <p className="lede">
              If intelligence is to be as common as air, anyone should be able to inspect it and build on it. Every project
              publishes its code and its results, failures included.
            </p>
          </div>
          <ProjectGrid />
          <div className={s.insights}>
            <div className={s.insightsHead}>
              <h3 className="h3">Insights</h3>
              <Link href="/research" className="link-arrow">
                All research →
              </Link>
            </div>
            <PostList />
          </div>
        </div>
      </section>

      <ClosingCall />
    </>
  );
}
