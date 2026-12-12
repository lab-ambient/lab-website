/* Open-source projects. Copy follows each project's README; keep it
   that way. Status lines are the READMEs' own words. */

import type { ArtName } from "@/lib/art";

export type Project = {
  /* also the name of its picture, in src/lib/art.ts */
  slug: ArtName;
  name: string;
  line: string;
  summary: string;
  featured?: boolean;
  evidence?: string;
  tags: string[];
  status: string;
  language: string;
  licence: string;
  repo: string;
  docs?: string;
  paper?: string;
  demo?: string;
  kind: "toolkit" | "paper";
};

export const projects: Project[] = [
  {
    slug: "somafold",
    name: "Somafold",
    line: "Self-hosted personal health records with traceable, correctable observations.",
    featured: true,
    evidence: "https://github.com/lab-ambient/somafold/blob/main/docs/atomic-collection.md",
    summary:
      "Keep the source of each observation when correcting a health record. Across ten public recordings and four crash points, the queue recovered correctly in 40/40 cases, matching an equivalent SQLite transaction. Separate writes recovered in 20/40. Physical-device reliability remains unverified.",
    tags: ["Health records", "Self-hosted", "Crash recovery", "Provenance"],
    status: "Experimental alpha",
    language: "Python",
    licence: "Apache-2.0",
    repo: "https://github.com/lab-ambient/somafold",
    docs: "https://lab-ambient.github.io/somafold/",
    demo: "https://lab-ambient.github.io/somafold/demo.html",
    kind: "toolkit",
  },
  {
    slug: "kerneloom",
    name: "Kerneloom",
    line: "Offline ONNX optimization for sensor models, judged against explicit budgets.",
    featured: true,
    evidence: "https://github.com/lab-ambient/kerneloom/tree/main/experiments/independent-mhealth",
    summary:
      "Search for smaller ONNX models within quality and latency limits. On independent MHEALTH data, one of four models met the quality target with a 31.26% size reduction. Two tied direct ONNX Runtime controls and one failed across all methods. On a Galaxy S24 family CPU cloud panel, none of the four met the combined quality, size and latency target.",
    tags: ["ONNX", "Quantization", "Compression", "Edge AI"],
    status: "Experimental alpha",
    language: "Python",
    licence: "Apache-2.0",
    repo: "https://github.com/lab-ambient/kerneloom",
    docs: "https://lab-ambient.github.io/kerneloom/",
    kind: "toolkit",
  },
  {
    slug: "ambit",
    name: "Ambit",
    line: "Package sensor-fusion models with checked contracts and run them natively.",
    featured: true,
    evidence: "https://github.com/lab-ambient/ambit/blob/main/docs/native-tensors.md",
    summary:
      "Package ONNX models with input contracts and reference cases for C++. All 6,840 held-out outputs matched across three DSADS models. Median latency for typed inputs was 0.097–0.107 ms, comparable to 0.097–0.106 ms for direct ONNX Runtime with equivalent checks.",
    tags: ["ONNX Runtime", "Sensor fusion", "C++", "Packaging"],
    status: "Experimental alpha",
    language: "Python · C++",
    licence: "Apache-2.0",
    repo: "https://github.com/lab-ambient/ambit",
    docs: "https://lab-ambient.github.io/ambit/",
    kind: "toolkit",
  },
  {
    slug: "cohortplane",
    name: "Cohortplane",
    line: "Gate model use on current evaluation evidence across separate data nodes.",
    evidence: "https://github.com/lab-ambient/cohortplane/blob/main/docs/cross-node-freshness.md",
    summary:
      "Check evaluation evidence across simulated data nodes. Six runs blocked all 24 injected faults, matching on-demand checks. All six changes made after confirmation remained allowed during the validity window.",
    tags: ["Model governance", "Federated evaluation", "Deployment gates", "Audit"],
    status: "Research prototype",
    language: "Python",
    licence: "Apache-2.0",
    repo: "https://github.com/lab-ambient/cohortplane",
    docs: "https://lab-ambient.github.io/cohortplane/",
    kind: "toolkit",
  },
  {
    slug: "visual-agentic-memory",
    name: "Visual Agentic Memory",
    line: "Online long-video understanding through hierarchical memory and agentic retrieval.",
    summary:
      "Video streams are indexed as they arrive into a persistent memory of moments and events. A multimodal model then searches, inspects and summarizes that memory to answer a question, without rescanning the video and without training.",
    tags: ["Long video", "Multimodal LLM", "Agentic retrieval", "Memory"],
    status: "Paper implementation",
    language: "Python",
    licence: "MIT",
    repo: "https://github.com/yiliu-li/Visual-Agentic-Memory",
    docs: "/research/visual-agentic-memory/",
    paper: "https://arxiv.org/abs/2605.16481",
    kind: "paper",
  },
];
