import Link from "next/link";
import { Hero } from "@/components/Hero";
import { OrbitBand } from "@/components/Orbit";
import { ClosingCall, PostList, ProjectGrid } from "@/components/sections";
import { orbit } from "@/content/orbit";
import { pillars } from "@/content/vision";
import s from "./home.module.css";

export default function Home() {
  return (
    <>
      <Hero />

      <section className="section">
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
            {pillars.map((p, i) => (
              <div key={p.title} className={s.pillar}>
                <span className={s.num}>0{i + 1}</span>
                <h3 className="h3">{p.title}</h3>
                <p>{p.short}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Products</p>
            <div>
              <h2 className="h2">
                ORBIT. <span className="dim">{orbit.tagline}</span>
              </h2>
              <p className={`lede ${s.productLine}`}>{orbit.line}</p>
            </div>
          </div>
          <OrbitBand />
          <div className={s.productLinks}>
            <a href={orbit.site} target="_blank" rel="noreferrer" className="btn solid">
              Visit the ORBIT site <span className="arrow">↗</span>
            </a>
            <span className="tag">{orbit.status.split(".")[0]}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Research &amp; Insights</p>
            <div>
              <h2 className="h2">
                Open-source research. <span className="dim">Code and results, all public.</span>
              </h2>
              <p className={`lede ${s.productLine}`}>
                Each project says what it is for, what it does not do yet, and shows its results, failures included.
              </p>
            </div>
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
