/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optimized output (Docker / Vercel compatible)
  output: "standalone",

  // Enable strict mode for safer React patterns
  reactStrictMode: true,

  /**
   * ✅ FIXED: Next.js 15+
   * `experimental.serverComponentsExternalPackages`
   * ➜ moved to `serverExternalPackages`
   */
  serverExternalPackages: ["@prisma/client"],

  /**
   * Image optimization
   */
  images: {
    domains: [
      "avatars.githubusercontent.com",
      "lh3.googleusercontent.com",
      "res.cloudinary.com"
    ],
    formats: ["image/webp", "image/avif"],
  },

  /**
   * ⚠️ SECURITY
   * Only NEXT_PUBLIC_* variables are exposed to the client.
   * NEVER expose server secrets here.
   */
  env: {
    NEXT_PUBLIC_SITE_NAME:
      process.env.NEXT_PUBLIC_SITE_NAME || "Promteplat",
  },

  /**
   * ESLint
   * Build should not fail due to lint (handled separately)
   */
  eslint: {
    ignoreDuringBuilds: true,
  },

  /**
   * TypeScript
   * Fail build on TS errors (correct for production)
   */
  typescript: {
    ignoreBuildErrors: false,
  },

  /**
   * Remove unsafe console logs in production
   */
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },

  /**
   * Security headers
   */
  async headers() {
    const isProduction = process.env.NODE_ENV === "production";
    const allowedOrigin = isProduction
      ? process.env.NEXT_PUBLIC_SITE_URL || "https://yourdomain.com"
      : "*";

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

          /**
           * NOTE:
           * `X-XSS-Protection` is deprecated in modern browsers.
           * CSP is the real protection.
           */
          {
            key: "Content-Security-Policy",
            /**
             * NOTE: 'unsafe-eval' is required for Next.js runtime in production.
             * Next.js uses eval() for code splitting and dynamic imports.
             * This is a known limitation and cannot be removed without breaking hydration.
             */
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https://lh3.googleusercontent.com https://avatars.githubusercontent.com https://storage.googleapis.com https://res.cloudinary.com",
              "font-src 'self' data:",
              "connect-src 'self' https://oauth2.googleapis.com https://www.googleapis.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },

          // CORS (safe defaults)
          {
            key: "Access-Control-Allow-Origin",
            value: allowedOrigin,
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization",
          },
          {
            key: "Access-Control-Allow-Credentials",
            value: "true",
          },
        ],
      },

      /**
       * Prevent API response caching
       */
      {
        source: "/api/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
