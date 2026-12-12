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
        lede="We are a small lab working on the whole path to ambient intelligence, from algorithms to hardware. If you want intelligence to feel less like an app and more like the air, we would like to hear from you."
      />

      <section className="wrap" style={{ paddingBottom: "clamp(80px, 10vw, 140px)" }}>
        <div className={p.four}>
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
            <h2 className="h3">Build hardware</h2>
            <p>Give personal intelligence a physical interface: hardware, firmware and interaction design for ORBIT and the AI NAS.</p>
          </div>
          <div>
            <h2 className="h3">Say hello</h2>
            <p>
              {site.email ? (
                <>
                  Write to <a href={`mailto:${site.email}`}>{site.email}</a>.
                </>
              ) : (
                <>We have no open roles listed yet. Reach us through GitHub for now.</>
              )}
            </p>
          </div>
        </div>
      </section>

      <ClosingCall />
    </>
  );
}
