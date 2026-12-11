import { site } from "@/content/site";
import { Mark } from "./Mark";

/* Mark + wordmark, in the logo tool's lockup proportions:
   text = 50% of the mark's height, gap = 36%, weight 500, tracking −2%. */
export function Lockup({ h = 40, id = "lockup", className }: { h?: number; id?: string; className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: h * 0.36 }}>
      <Mark size={h} id={id} />
      <span
        style={{
          fontFamily: "var(--wordmark)",
          fontWeight: 500,
          fontSize: h * 0.5,
          letterSpacing: "-0.02em",
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {site.wordmark}
      </span>
    </span>
  );
}
