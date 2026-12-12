import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;

// Content Security Policy. Pages are pre-rendered (Partial Prerendering), which rules out nonces,
// so inline scripts are allowed ('unsafe-inline', but not inline event handlers); everything else is limited to the services the
// shop uses: Firebase (Auth, Firestore, App Check), reCAPTCHA, Cloudflare Turnstile and Sentry.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://apis.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://challenges.cloudflare.com`,
  // Inline event-handler attributes (onerror=, onclick=…) are never used by the app; blocking them
  // stops the most common injected-HTML attack even though inline <script> must stay allowed.
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self' https://*.googleapis.com https://www.google.com/recaptcha/ https://challenges.cloudflare.com https://*.sentry.io${isDev ? " ws:" : ""}`,
  `frame-src 'self' ${authDomain ? `https://${authDomain}` : "https://*.firebaseapp.com"} https://www.google.com/recaptcha/ https://recaptcha.google.com https://challenges.cloudflare.com`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  // Google sign-in opens a pop-up that must be able to report back.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    // (Private data is never in the HTML: orders and admin data load in the browser with no-store.)
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
