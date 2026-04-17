import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Enable server actions
    serverActions: {
      allowedOrigins: ["localhost:3000"],
    },
  },
  // External packages that should not be bundled
  serverExternalPackages: ["@prisma/client", "prisma"],
}

export default nextConfig
