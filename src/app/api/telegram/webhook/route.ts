import { timingSafeEqual } from "node:crypto";
import { logAdmin } from "@/lib/audit.server";
import { orderProgress } from "@/lib/order-model";
import { describeOrderChange, getOrder, updateOrderAdmin } from "@/lib/orders.server";
import { telegram } from "@/lib/telegram/api";
import { telegramConfig } from "@/lib/telegram/config";
import { editOrderMessage, messageForOrder } from "@/lib/telegram/notify.server";
import { esc, parseAction } from "@/lib/telegram/order-message";

type User = { id: number; username?: string; first_name?: string };
type Update = {
  message?: { chat: { id: number }; from?: User; text?: string };
  callback_query?: { id: string; from: User; data?: string; message?: { message_id: number; chat: { id: number } } };
};

const ok = () => new Response("ok");

function secretMatches(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const answer = (id: string, text: string, alert = false) => telegram("answerCallbackQuery", { callback_query_id: id, text, show_alert: alert }).catch(() => {});

/**
 * The Telegram bot's webhook: Telegram calls it when someone presses a button on an order message
 * (or writes to the bot). Only calls carrying our secret header are accepted, so the browser
 * origin / rate-limit guards don't apply here. Answers 200 once authenticated, so Telegram doesn't retry.
 */
export async function POST(request: Request) {
  const { token, webhookSecret, adminIds } = telegramConfig();
  if (!token || !webhookSecret) return new Response("Telegram is not set up.", { status: 404 });
  if (!secretMatches(request.headers.get("x-telegram-bot-api-secret-token") ?? "", webhookSecret)) {
    return new Response("Wrong secret.", { status: 401 });
  }
  const update = (await request.json().catch(() => null)) as Update | null;
  if (!update) return ok();

  // "/start": tell the person their Telegram id (needed for TELEGRAM_CHAT_ID / TELEGRAM_ADMIN_IDS).
  const message = update.message;
  if (message?.text?.startsWith("/start") && message.from) {
    const admin = adminIds.includes(String(message.from.id));
    const text = admin
      ? "🌸 Phool Ghor orders will appear in this chat."
      : `This is a private bot for the Phool Ghor shop.\nYour Telegram ID: <code>${esc(String(message.from.id))}</code>`;
    await telegram("sendMessage", { chat_id: message.chat.id, text, parse_mode: "HTML" }).catch((error) => console.error("[telegram] start", error instanceof Error ? error.message : error));
    return ok();
  }

  const query = update.callback_query;
  if (!query) return ok();
  if (!adminIds.includes(String(query.from.id))) {
    await answer(query.id, "Only the shop admin can change orders.", true);
    return ok();
  }
  const action = parseAction(query.data ?? "");
  if (!action || !query.message) {
    await answer(query.id, "Unknown button.");
    return ok();
  }

  try {
    const current = await getOrder(action.orderId);
    if (!current) {
      await answer(query.id, `Order ${action.orderId} no longer exists.`, true);
      return ok();
    }
    // Only move forward (an old message's button must not undo a later step), and only settle a wallet payment still waiting.
    const change =
      "status" in action
        ? action.status > orderProgress(current) ? { status: action.status } : null
        : current.paymentStatus === "pending" && (current.payment === "bkash" || current.payment === "nagad") ? { paymentStatus: action.paymentStatus } : null;
    if (change) {
      const before = await updateOrderAdmin(action.orderId, change);
      if (before) {
        const actor = { uid: `telegram:${query.from.id}`, email: `telegram:${query.from.username ?? query.from.first_name ?? query.from.id}` };
        await logAdmin(request, actor, "order.update", action.orderId, `${describeOrderChange(before, change)} (Telegram)`);
      }
    }
    const redrawn = await messageForOrder(action.orderId);
    if (redrawn) await editOrderMessage(query.message.chat.id, query.message.message_id, redrawn);
    await answer(query.id, change ? "Done ✅" : "Already up to date.");
  } catch (error) {
    console.error("[telegram] button", action, error instanceof Error ? error.message : error);
    await answer(query.id, "That didn't work — please try again or use the admin panel.", true);
  }
  return ok();
}
