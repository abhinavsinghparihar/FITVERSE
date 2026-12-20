import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
// HTTPS-only directives (HSTS, upgrade-insecure-requests) are enabled on real HTTPS deployments
// (AWS Amplify sets AWS_BRANCH) or with FITVERSE_HTTPS=1, so `npm start` on http://localhost still works.
const isSecureDeploy = isProd && (Boolean(process.env.AWS_BRANCH) || process.env.FITVERSE_HTTPS === "1");

/**
 * Content-Security-Policy.
 * 'unsafe-inline' for scripts is required by Next.js hydration without a nonce
 * middleware; everything else is locked to same-origin plus the two font hosts.
 */
// AWS mode only: allow the browser to call API Gateway and the Cognito Hosted UI token endpoint.
const awsConnect = [process.env.NEXT_PUBLIC_FITVERSE_API_URL, process.env.NEXT_PUBLIC_COGNITO_DOMAIN]
  .filter((v): v is string => Boolean(v))
  .map((v) => {
    try {
      return new URL(v.startsWith("http") ? v : `https://${v}`).origin;
    } catch {
      return "";
    }
  })
  .filter(Boolean)
  .join(" ");

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline' https://api.fontshare.com https://fonts.googleapis.com",
  "font-src 'self' data: https://cdn.fontshare.com https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://image.hm.com https://image.uniqlo.com https://lscoglobal.scene7.com https://static.nike.com https://assets.adidas.com https://images.puma.com",
  `connect-src 'self'${awsConnect ? ` ${awsConnect}` : ""}${isProd ? "" : " ws: wss:"}`,
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isSecureDeploy ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  ...(isSecureDeploy ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 640, 828, 1080, 1440],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
      {
        source: "/photos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
