import type { NextConfig } from "next";

const api = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/$/, "");

/**
 * Gamb is a live, per-user app: data is fetched in the browser (TanStack Query) and pushed over
 * Socket.IO, so server-side Cache Components / partial prefetching are intentionally off.
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "g.cricapi.com" },
      { protocol: "https", hostname: "cdorg.b-cdn.net" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async rewrites() {
    if (process.env.NEXT_PUBLIC_API_PROXY !== "1") return [];
    // Socket.IO's path gets its trailing slash back here, because Next would redirect a request that had one.
    return [
      { source: "/api/:path*", destination: `${api}/api/:path*` },
      { source: "/socket.io", destination: `${api}/socket.io/` },
    ];
  },
  async headers() {
    const connect = [api, api.replace(/^http/, "ws"), "https://accounts.google.com"].join(" ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // Next's inline bootstrap + the theme script need 'unsafe-inline'; Google Identity Services for sign-in.
              // 'unsafe-eval' is only for the dev server's fast refresh.
              `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://accounts.google.com/gsi/client`,
              "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              `connect-src 'self' ${connect}`,
              "frame-src https://accounts.google.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
