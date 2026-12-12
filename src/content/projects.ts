/* Open-source projects. Copy follows each project's README; keep it
   that way. Status lines are the READMEs' own words. */

import type { ArtName } from "@/lib/art";

export type Project = {
  /* also the name of its picture, in src/lib/art.ts */
  slug: ArtName;
  name: string;
  line: string;
  summary: string;
  tags: string[];
  status: string;
  language: string;
  licence: string;
  repo: string;
  docs?: string;
  demo?: string;
  kind: "toolkit" | "paper";
};

export const projects: Project[] = [
  {
    slug: "somafold",
    name: "Somafold",
    line: "Self-hosted personal health records with traceable, correctable observations.",
    summary:
      "Sleep, activity, heart and self-reported records in one observation model, compared with your own history. Correct an observation and the original source is kept. It runs on your own server, with no Somafold account and no external AI provider.",
    tags: ["Health records", "Self-hosted", "HealthKit · Health Connect", "Provenance"],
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
    summary:
      "Graph rewrites, low-rank compression, INT8 and mixed-precision quantization, tested against declared quality, size and latency budgets. A graph is exported only when one qualifies, and every candidate, failures included, goes into a reproducible report.",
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
    summary:
      "A self-contained ONNX package with tensor schemas, declared input semantics, hashes and reference cases, run through C++, a C ABI, a CLI or a local HTTP API with no Python at inference. Missing sensor inputs are made explicit instead of silent.",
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
    summary:
      "Models are evaluated where the data lives, and the results record where they apply. When that evidence expires, is revoked or stops matching the data, governed predictions are blocked until it is revalidated.",
    tags: ["Model governance", "Federated evaluation", "Deployment gates", "Audit"],
    status: "Research software",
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
    kind: "paper",
  },
];
