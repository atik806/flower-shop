import "server-only";
import { discordConfig, discordEnabled } from "@/lib/discord/config";
import { orderCard, type DiscordMessage } from "@/lib/discord/order-card";
import { editMessage, postMessage } from "@/lib/discord/rest";
import { adminDb } from "@/lib/firebase/admin";
import type { Order } from "@/lib/order-model";
import { readShopData } from "@/lib/shop-data.server";
import { siteUrl } from "@/lib/site-url";
import { ORDER_SOURCES, type OrderSources } from "@/lib/sourcing";

// discordMessages/{orderId} { channelId, messageId } — server only (Firestore rules deny browsers),
// so a status change made anywhere can edit the same card instead of posting a new one.
const MESSAGES = "discordMessages";

/** Build an order's card from what is saved now (order, its "buy from" copy, live shop data). */
export async function cardForOrder(orderId: string): Promise<DiscordMessage | null> {
  const db = adminDb();
  const [orderSnap, sourcesSnap, data] = await Promise.all([db.collection("orders").doc(orderId).get(), db.collection(ORDER_SOURCES).doc(orderId).get(), readShopData()]);
  if (!orderSnap.exists) return null;
  return orderCard(orderSnap.data() as Order, (sourcesSnap.data() as OrderSources | undefined) ?? null, data, siteUrl);
}

/** Post the card for a new order. Never throws: a Discord problem must not affect the order. */
export async function notifyNewOrder(order: Pick<Order, "id">) {
  if (!discordEnabled()) return;
  try {
    const card = await cardForOrder(order.id);
    if (!card) return;
    const messageId = await postMessage(card);
    if (messageId) await adminDb().collection(MESSAGES).doc(order.id).set({ channelId: discordConfig().channelId, messageId, at: new Date().toISOString() });
  } catch (error) {
    console.error("[discord] new order", order.id, error);
  }
}

/** Redraw an order's card after it changed outside Discord (admin panel, payment gateway). Never throws. */
export async function refreshOrderCard(orderId: string) {
  if (!discordEnabled()) return;
  try {
    const saved = (await adminDb().collection(MESSAGES).doc(orderId).get()).data() as { channelId?: string; messageId?: string } | undefined;
    if (!saved?.channelId || !saved.messageId) return;
    const card = await cardForOrder(orderId);
    if (card) await editMessage(saved.channelId, saved.messageId, card);
  } catch (error) {
    console.error("[discord] refresh card", orderId, error);
  }
}
