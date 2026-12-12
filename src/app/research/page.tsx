import type { Metadata } from "next";
import { PageHead, PostList, ProjectGrid } from "@/components/sections";

export const metadata: Metadata = {
  title: "Research & Insights",
  description: "Open-source projects and writing from Lab Ambient.",
};

export default function Research() {
  return (
    <>
      <PageHead
        eyebrow="Research & Insights"
        title={
          <>
            Open-source research.
            <br />
            <span className="dim">For anyone to build on.</span>
          </>
        }
        lede="If intelligence is to be as common as air, anyone should be able to inspect it and build on it. Every project publishes its code and its results, failures included."
      />
      <section className="wrap">
        <ProjectGrid full />
      </section>
      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Insights</p>
            <h2 className="h2">Notes from the lab</h2>
          </div>
          <PostList />
        </div>
      </section>
    </>
  );
}
