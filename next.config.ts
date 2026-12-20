import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/services", destination: "/#services", permanent: false },
      { source: "/products", destination: "/#products", permanent: false },
    ];
  },
};

export default nextConfig;
