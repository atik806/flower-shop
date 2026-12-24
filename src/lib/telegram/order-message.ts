// The Telegram message for one order: everything needed to make and deliver it (HTML text) plus
// buttons for the next step. Pure (no server calls), so it can be tested on its own.

import { formatPrice } from "@/lib/addons";
import { formatDate, getSlot } from "@/lib/delivery";
import { orderLineInfo, orderProgress, orderSteps, paymentStatusLabel, type Order, type OrderStatus } from "@/lib/order-model";
import { findAddon, walletLabel, type ShopData } from "@/lib/shop-model";
import { groupByShop, type OrderSources } from "@/lib/sourcing";

type Button = { text: string; callback_data: string } | { text: string; url: string };
export type TelegramMessage = { text: string; reply_markup: { inline_keyboard: Button[][] } };

/** Button data (max 64 bytes): "pg:status:PG-XXXX:2" and "pg:pay:PG-XXXX:paid". */
export type OrderAction = { orderId: string; status: OrderStatus } | { orderId: string; paymentStatus: "paid" | "failed" };

export function parseAction(data: string): OrderAction | null {
  const match = /^pg:(status|pay):(PG-[A-Z0-9]{6,10}):(\w+)$/.exec(data);
  if (!match) return null;
  const [, kind, orderId, value] = match;
  if (kind === "status" && /^[1-3]$/.test(value)) return { orderId, status: Number(value) as OrderStatus };
  if (kind === "pay" && (value === "paid" || value === "failed")) return { orderId, paymentStatus: value };
  return null;
}

/** Escape text for Telegram's HTML parse mode. */
export const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const NEXT_LABEL = ["", "🧺 Start arranging", "🛵 Out for delivery", "✅ Delivered"];
const STATUS_ICON = ["🆕", "🧺", "🛵", "✅"];
const METHOD_LABEL: Record<string, string> = { bkash: "bKash", nagad: "Nagad", card: "Card", cod: "Cash on delivery" };
/** Room for the item list; the whole message must stay under Telegram's 4096 characters. */
const ITEMS_BUDGET = 2200;

const placedTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

export function orderMessage(order: Order, sources: OrderSources | null, data: ShopData, siteUrl: string): TelegramMessage {
  const status = orderProgress(order);
  const slot = getSlot(order.delivery.slot, data.delivery);
  const { recipient, sender } = order;

  // Items, cut short (with a count) if a huge order would not fit in one message.
  const itemLines: string[] = [];
  let used = 0;
  order.lines.forEach((line, index) => {
    const info = orderLineInfo(line, data);
    const extras = line.addons.map((id) => findAddon(id, data)?.name ?? id);
    const detail = [info.size, extras.length ? `+ ${extras.join(", ")}` : ""].filter(Boolean).join(" ");
    const card = line.message.trim() ? `\n   💌 <i>${esc(line.message.trim())}</i>` : "";
    const entry = `• <b>${esc(info.name)}</b> × ${line.qty}${detail ? ` (${esc(detail)})` : ""}${card}`;
    if (used + entry.length > ITEMS_BUDGET) {
      if (itemLines.length === index) itemLines.push(`…and ${order.lines.length - index} more (open in admin)`);
      return;
    }
    itemLines.push(entry);
    used += entry.length;
  });

  const wallet = order.payment === "bkash" || order.payment === "nagad";
  const payment = [
    `${esc(METHOD_LABEL[order.payment] ?? order.payment)} — <b>${esc(paymentStatusLabel(order))}</b>`,
    wallet && order.paymentRef ? `TrxID <code>${esc(order.paymentRef)}</code>` : "",
    wallet && order.paymentFrom ? `From <code>${esc(order.paymentFrom)}</code>${order.paymentTo ? ` → ${esc(order.paymentTo)}` : ""}` : "",
    sources?.paymentRisk ? `⚠️ ${esc(sources.paymentRisk)}` : "",
  ];

  const money = [
    `Subtotal ${formatPrice(order.subtotal)}`,
    `Delivery ${formatPrice(order.deliveryFee)}`,
    order.surcharge ? `Time slot ${formatPrice(order.surcharge)}` : "",
    order.discount ? `Coupon${order.coupon ? ` ${esc(order.coupon.code)}` : ""} −${formatPrice(order.discount)}` : "",
    `<b>Total ${formatPrice(order.total)}</b>`,
  ];

  const buyFrom = sources?.lines?.length
    ? groupByShop(sources.lines).map(([shop, lines]) => `<b>${esc(shop)}</b>${lines[0]?.phone ? ` <code>${esc(lines[0].phone)}</code>` : ""}: ${esc(lines.map((line) => `${line.name} × ${line.qty}`).join(", "))}`)
    : [];

  const section = (title: string, rows: string[]) => {
    const body = rows.filter(Boolean);
    return body.length ? `<b>${title}</b>\n${body.join("\n")}` : "";
  };

  const text = [
    `${STATUS_ICON[status]} <b>Order ${esc(order.id)}</b> — <b>${formatPrice(order.total)}</b>\n${status + 1}/4 · ${orderSteps[status]}`,
    section("Items", itemLines),
    section("Delivery", [`${esc(formatDate(order.delivery.date, "long"))} · ${esc(slot?.label ?? order.delivery.slot)}`]),
    section("Deliver to", [
      `${esc(recipient.name)} · <code>${esc(recipient.phone)}</code>`,
      `${esc(recipient.address)}, ${esc(recipient.area)}`,
      recipient.landmark ? `Near ${esc(recipient.landmark)}` : "",
    ]),
    section("From", [
      `${esc(sender.name)} · <code>${esc(sender.phone)}</code>`,
      sender.email ? esc(sender.email) : "",
      sender.anonymous ? "<i>Wants to stay anonymous to the recipient</i>" : "",
    ]),
    section("Payment", payment),
    section("Money", money),
    section("Buy from", buyFrom),
    `<i>Placed ${esc(placedTime(order.placedAt))}</i>`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const keyboard: Button[][] = [];
  if (status < 3) keyboard.push([{ text: NEXT_LABEL[status + 1], callback_data: `pg:status:${order.id}:${status + 1}` }]);
  if (wallet && order.paymentStatus === "pending") {
    keyboard.push([
      { text: `💰 Mark ${walletLabel[order.payment as "bkash" | "nagad"]} paid`, callback_data: `pg:pay:${order.id}:paid` },
      { text: "❌ Not received", callback_data: `pg:pay:${order.id}:failed` },
    ]);
  }
  // Telegram only accepts public https links on buttons (a local http address would make the send fail).
  if (siteUrl.startsWith("https://")) keyboard.push([{ text: "Open in admin", url: `${siteUrl}/admin/orders?id=${encodeURIComponent(order.id)}` }]);

  return { text, reply_markup: { inline_keyboard: keyboard } };
}
