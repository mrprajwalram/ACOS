import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // typedRoutes: true,  // Re-enable in Phase 1 once all routes are scaffolded
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.clerk.com' },
      { protocol: 'https', hostname: '**.public.blob.vercel-storage.com' },
    ],
  },
  async headers() {
    const isDev = process.env.NODE_ENV === 'development';

    // 'unsafe-eval' is required in dev for Next.js React Fast Refresh (eval-based HMR).
    // It is intentionally excluded from production where eval() is a real risk.
    const scriptSrc = [
      "'self'",
      "'unsafe-inline'",
      isDev ? "'unsafe-eval'" : '',
      'https://*.clerk.com',
      'https://*.clerk.accounts.dev',
      'https://challenges.cloudflare.com',
    ].filter(Boolean).join(' ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            // 'unsafe-inline' on script-src is required for Clerk's hosted components,
            // which inject inline <script> tags for bot-detection/session sync — tightening
            // this to a nonce-based policy is a good follow-up once Clerk's nonce prop is
            // wired through. Upstash/Inngest are never called from the browser (only from
            // server-side code), so neither needs a connect-src entry.
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src ${scriptSrc}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https://*.clerk.com https://img.clerk.com https://*.public.blob.vercel-storage.com",
              "font-src 'self' data:",
              "connect-src 'self' https://*.clerk.com https://*.clerk.accounts.dev",
              "frame-src 'self' https://*.clerk.com https://challenges.cloudflare.com",
              "worker-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
