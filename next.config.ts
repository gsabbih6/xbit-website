import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.XBIT_STANDALONE === '1' && {
    output: 'standalone',
    experimental: { cpus: 2 },
  }),
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/admin/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; form-action 'self'; base-uri 'self'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }];
  },
  async redirects() {
    return [
      { source: "/services", destination: "/#services", permanent: false },
      { source: "/products", destination: "/#products", permanent: false },
    ];
  },
};

export default nextConfig;
