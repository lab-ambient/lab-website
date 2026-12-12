import Image from "next/image";
import Link from "next/link";
import p from "../../pages.module.css";
import { projects } from "@/content/projects";

const vam = projects.find(project => project.slug === "visual-agentic-memory")!;
const title = "Visual Agentic Memory: Enabling Online Long Video Understanding via Online Indexing, Hierarchical Memory, and Agentic Retrieval";
export const metadata = { title: vam.name, description: vam.line };

export default function VisualMemory() {
  return (
    <article className="wrap" style={{ paddingBlock: "clamp(112px, 13vw, 180px)" }}>
      <p className="eyebrow">Video understanding · arXiv preprint · 15 May 2026</p>
      <h1 className="display" style={{ marginBlock: 24 }}>{vam.name}</h1>
      <p className="lede">How can a model answer a question about a moment it saw weeks ago?</p>
      <p style={{ marginBlock: 24 }}>Aiden Yiliu Li · Nels Numan · Anthony Steed</p>
      <nav aria-label="Research resources" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <a className="btn solid" href="https://arxiv.org/pdf/2605.16481">Paper PDF ↗</a>
        <a className="btn" href={vam.paper}>arXiv ↗</a>
        <a className="btn" href={vam.repo}>Code ↗</a>
        <a className="btn" href="https://yiliu-li.github.io/Yiliu_Li_BSc_Dissertation.pdf">UCL BSc dissertation ↗</a>
        <a className="btn" href="#citation">Cite ↓</a>
      </nav>
      <figure style={{ marginTop: 52 }}>
        <Image unoptimized width={1774} height={887} src="https://raw.githubusercontent.com/yiliu-li/Visual-Agentic-Memory/4f759407945674e0b296ecee22bd53cf910ae39b/img/teaser.png" alt="VAM indexes incoming video, groups observations into moments and events, then retrieves visual evidence for a question." style={{ width: "100%", height: "auto" }} />
        <figcaption style={{ color: "var(--ink-2)", marginTop: 12 }}>System overview from the VAM authors · MIT license</figcaption>
      </figure>
      <div className={p.prose}>
        <h2>From video to evidence</h2>
        <p>VAM selects observations as the video arrives. It groups moments into events and keeps links to the underlying images. When a question arrives, an agent searches the timeline and checks the images before answering. The pipeline uses pretrained models without task-specific training.</p>
        <h2>Results reported in the preprint</h2>
        <p>On OVO-Bench, VAM scored <strong>68.41</strong> on the RT+BT average. Gemini 3 Flash used directly scored 67.46. The difference was 0.95 points with the same underlying model.</p>
        <p>On MM-Lifelong train@month, covering 105.6 hours across 51 days, VAM scored <strong>17.11%</strong>. ReMA with GPT-5 scored 17.62%. This comparison uses different underlying models.</p>
        <h2 id="citation">Citation</h2>
        <p>Aiden Yiliu Li, Nels Numan and Anthony Steed. <em>{title}</em>. arXiv, 2026.</p>
        <a className="link-arrow" href="https://doi.org/10.48550/arXiv.2605.16481">10.48550/arXiv.2605.16481 ↗</a>
      </div>
      <Link className={p.back} href="/research/">← All research</Link>
    </article>
  );
}
