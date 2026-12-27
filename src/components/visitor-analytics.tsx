"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { isTeamDevice } from "@/lib/team-device";

/** Keeps campaign tags (utm_…) and drops everything else: order links carry the order number. */
function cleanUrl(value: string) {
  const url = new URL(value);
  for (const name of [...url.searchParams.keys()]) if (!name.startsWith("utm_")) url.searchParams.delete(name);
  url.hash = "";
  return url.toString();
}

const beforeSend = (event: BeforeSendEvent) => (isTeamDevice() ? null : { ...event, url: cleanUrl(event.url) });

/** Counts shop visits in Vercel → Analytics. No cookies; the admin pages don't load it. */
export default function VisitorAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
