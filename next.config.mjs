import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Separate cache folders so `npm run build` never corrupts a running `npm run dev`.
  distDir: process.env.NODE_ENV === "production" ? ".next" : ".next-dev",
  images: { formats: ["image/avif", "image/webp"] },
  // uploads made in the admin panel (documents up to 20 MB); the middleware on /admin would otherwise cut them off at 10 MB
  experimental: { serverActions: { bodySizeLimit: "25mb" }, middlewareClientMaxBodySize: "25mb" },
  // file sizes shown beside documents are read from these at request time
  outputFileTracingIncludes: { "/*": ["./public/docs/**/*"] },
  outputFileTracingExcludes: { "/*": ["./data/**/*"] },
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
      // restrictions that cannot break the pages: no framing by other sites, no plug-ins, forms post only to this site
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ];
    return [
      { source: "/:path*", headers: common },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // uploaded documents open in a sandbox, so a file can never run scripts on the site's own address
      { source: "/media/docs/:name", headers: [{ key: "Content-Security-Policy", value: "sandbox; frame-ancestors 'self'" }] },
    ];
  },
  webpack: (config) => {
    config.resolve.alias["@"] = path.join(root, "src");
    return config;
  },
};
export default nextConfig;
