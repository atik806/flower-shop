import { getShopDataRaw } from "@/lib/shop-data.server";

/**
 * Is the shop closed? Open pages ask this to follow the admin's switch (src/components/shop-gate.tsx).
 * Pre-rendered, and rebuilt when the admin saves, so asking costs no database reads.
 */
export async function GET() {
  return Response.json({ closed: Boolean((await getShopDataRaw()).closure?.on) });
}
