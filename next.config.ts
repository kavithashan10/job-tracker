import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These parse PDFs, Word files and web pages on the server; keep them out of the bundle.
  serverExternalPackages: ["unpdf", "mammoth", "linkedom", "@mozilla/readability"],
  devIndicators: false,
};

export default nextConfig;
