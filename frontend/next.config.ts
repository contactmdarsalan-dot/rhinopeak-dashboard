import type { NextConfig } from "next";

// Dynamically derive the backend origin for CSP connect-src.
// NEXT_PUBLIC_API_URL is baked in at build time (e.g. "http://backend.sslip.io/api").
// We extract just the origin part (scheme + host + port) for the CSP directive.
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
let apiOrigin: string;
try {
  const parsed = new URL(apiUrl);
  apiOrigin = parsed.origin; // e.g. "http://v2vqttx1o3t79koz56y2u6y8.187.127.181.165.sslip.io"
} catch {
  apiOrigin = "http://localhost:8000";
}

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob: https://images.unsplash.com https://accounts.google.com https://www.gstatic.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com https://www.gstatic.com https://fonts.googleapis.com",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://accounts.google.com https://www.gstatic.com",
  "worker-src 'self' blob:",
  "frame-src 'self' https://accounts.google.com",
  `connect-src 'self' blob: ${apiOrigin} http://localhost:8000 http://127.0.0.1:8000 https://accounts.google.com https://www.gstatic.com https://oauth2.googleapis.com https://*.googleapis.com`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  // NOTE: HSTS is intentionally omitted. The current deployment uses HTTP-only
  // sslip.io domains without SSL certificates. Adding HSTS would cause browsers
  // to force HTTPS and break all subsequent requests. Re-enable when SSL is configured.
];

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next-build",
  outputFileTracingRoot: __dirname,
  output: "standalone",
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
