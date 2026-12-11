import type { Metadata } from "next";
import { ClosingCall, PageHead } from "@/components/sections";
import { site } from "@/content/site";
import p from "../pages.module.css";

export const metadata: Metadata = {
  title: "Join us",
  description: "Work with Lab Ambient.",
};

export default function Join() {
  return (
    <>
      <PageHead
        eyebrow="Join us"
        title="Work with us."
        lede="We are a small lab working on research, open source and ORBIT. If you want intelligence to feel less like an app and more like the air, we would like to hear from you."
      />

      <section className="wrap" style={{ paddingBottom: "clamp(80px, 10vw, 140px)" }}>
        <div className={p.trio}>
          <div>
            <h2 className="h3">Contribute</h2>
            <p>Every project is open. Read the results, run the experiments, open an issue or a pull request.</p>
            <a href={site.github} target="_blank" rel="noreferrer" className="link-arrow">
              github.com/lab-ambient ↗
            </a>
          </div>
          <div>
            <h2 className="h3">Research with us</h2>
            <p>On-device models, memory, evidence-gated deployment, health data that stays with its owner.</p>
          </div>
          <div>
            <h2 className="h3">Build ORBIT</h2>
            <p>Hardware, firmware and interaction design for a band with no screen.</p>
          </div>
        </div>
        <p className={p.note}>
          {site.email ? (
            <>
              Write to <a href={`mailto:${site.email}`}>{site.email}</a>.
            </>
          ) : (
            <>We have no open roles listed yet. Reach us through GitHub for now.</>
          )}
        </p>
      </section>

      <ClosingCall />
    </>
  );
}
