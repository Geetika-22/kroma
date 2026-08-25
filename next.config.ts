import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow larger request bodies for image uploads (Server Actions & route handlers)
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
