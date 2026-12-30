import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import type { Order } from "@/lib/order-model";
import { readShopData } from "@/lib/shop-data.server";
import { siteUrl } from "@/lib/site-url";
import { ORDER_SOURCES, type OrderSources } from "@/lib/sourcing";
import { isNotModified, telegram } from "@/lib/telegram/api";
import { telegramConfig, telegramEnabled } from "@/lib/telegram/config";
import { orderMessage, type TelegramMessage } from "@/lib/telegram/order-message";

// telegramMessages/{orderId} { chatId, messageId } — server only (Firestore rules deny browsers),
// so a status change made anywhere edits the same message instead of posting a new one.
export const TELEGRAM_MESSAGES = "telegramMessages";

/** Build an order's message from what is saved now (order, its "buy from" copy, live shop data). */
export async function messageForOrder(orderId: string): Promise<TelegramMessage | null> {
  const db = adminDb();
  const [orderSnap, sourcesSnap, data] = await Promise.all([db.collection("orders").doc(orderId).get(), db.collection(ORDER_SOURCES).doc(orderId).get(), readShopData()]);
  if (!orderSnap.exists) return null;
  return orderMessage(orderSnap.data() as Order, (sourcesSnap.data() as OrderSources | undefined) ?? null, data, siteUrl);
}

/** Show an order's message in a chat: edit the existing one. "Nothing changed" is not an error. */
export async function editOrderMessage(chatId: string | number, messageId: number, message: TelegramMessage) {
  try {
    await telegram("editMessageText", { chat_id: chatId, message_id: messageId, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...message });
  } catch (error) {
    if (!isNotModified(error)) throw error;
  }
}

/** Post the message for a new order. Never throws: a Telegram problem must not affect the order. */
export async function notifyNewOrder(order: Pick<Order, "id">) {
  if (!telegramEnabled()) return;
  try {
    const message = await messageForOrder(order.id);
    if (!message) return;
    const { chatId } = telegramConfig();
    const sent = await telegram<{ message_id: number }>("sendMessage", { chat_id: chatId, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...message });
    await adminDb().collection(TELEGRAM_MESSAGES).doc(order.id).set({ chatId, messageId: sent.message_id, at: new Date().toISOString() });
  } catch (error) {
    console.error("[telegram] new order", order.id, error instanceof Error ? error.message : error);
  }
}

/** Redraw an order's message after it changed outside Telegram (admin panel, payment gateway). Never throws. */
export async function refreshOrderMessage(orderId: string) {
  if (!telegramEnabled()) return;
  try {
    const saved = (await adminDb().collection(TELEGRAM_MESSAGES).doc(orderId).get()).data() as { chatId?: string; messageId?: number } | undefined;
    if (!saved?.chatId || !saved.messageId) return;
    const message = await messageForOrder(orderId);
    if (message) await editOrderMessage(saved.chatId, saved.messageId, message);
  } catch (error) {
    console.error("[telegram] refresh", orderId, error instanceof Error ? error.message : error);
  }
}

/** Take down the message of a deleted order. Never throws (Telegram only allows it for 48 hours). */
export async function removeOrderMessage(orderId: string) {
  if (!telegramEnabled()) return;
  try {
    const ref = adminDb().collection(TELEGRAM_MESSAGES).doc(orderId);
    const saved = (await ref.get()).data() as { chatId?: string; messageId?: number } | undefined;
    if (!saved?.chatId || !saved.messageId) return;
    await ref.delete();
    await telegram("deleteMessage", { chat_id: saved.chatId, message_id: saved.messageId });
  } catch (error) {
    console.error("[telegram] remove", orderId, error instanceof Error ? error.message : error);
  }
}
