import type { NextConfig } from "next";

/* The site is plain files in `out/`, served by GitHub Pages from a folder named
   after the repository. The deploy workflow passes that folder in; locally it is empty. */
const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  trailingSlash: true,
  images: { unoptimized: true },
  /* a static export does not support these yet */
  cacheComponents: false,
  partialPrefetching: false,
};

export default nextConfig;
