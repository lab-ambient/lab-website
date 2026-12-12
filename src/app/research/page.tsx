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
        lede="Explore the tools, research prototypes and paper implementations. Results link to the experiments, comparisons and limitations."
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
