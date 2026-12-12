import * as Sentry from "@sentry/nextjs";

// Server error monitoring with Sentry. Off until SENTRY_DSN is set.
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    // Sentry 11 sends no personal data (IPs, cookies, bodies) by default.
  });
}

export const onRequestError = Sentry.captureRequestError;
