import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  serverExternalPackages: ["@libsql/client"],
  experimental: {
    optimizePackageImports: ["lucide-react", "chart.js", "react-chartjs-2"]
  }
};

export default nextConfig;
