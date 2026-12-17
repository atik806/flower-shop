// The Discord card for one order: an embed with everything needed to make and deliver it, plus
// buttons for the next step. Pure (no server calls), so it can be tested on its own.

import { formatPrice } from "@/lib/addons";
import { formatDate, getSlot } from "@/lib/delivery";
import { orderLineInfo, orderProgress, orderSteps, paymentStatusLabel, type Order, type OrderStatus } from "@/lib/order-model";
import { findAddon, walletLabel, type ShopData } from "@/lib/shop-model";
import { groupByShop, type OrderSources } from "@/lib/sourcing";

export type DiscordMessage = {
  content?: string;
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
};

/** Button ids: "pg:status:PG-XXXX:2" and "pg:pay:PG-XXXX:paid". */
export type CardAction = { orderId: string; status: OrderStatus } | { orderId: string; paymentStatus: "paid" | "failed" };

export function parseAction(customId: string): CardAction | null {
  const match = /^pg:(status|pay):(PG-[A-Z0-9]{6,10}):(\w+)$/.exec(customId);
  if (!match) return null;
  const [, kind, orderId, value] = match;
  if (kind === "status" && /^[1-3]$/.test(value)) return { orderId, status: Number(value) as OrderStatus };
  if (kind === "pay" && (value === "paid" || value === "failed")) return { orderId, paymentStatus: value };
  return null;
}

const STATUS_COLOURS = [0xb63c58, 0xd97706, 0x2563eb, 0x16a34a];
const NEXT_LABEL = ["", "Start arranging", "Out for delivery", "Delivered"];
const METHOD_LABEL: Record<string, string> = { bkash: "bKash", nagad: "Nagad", card: "Card", cod: "Cash on delivery" };

/** Embed fields have length limits; cut long text instead of having Discord reject the message. */
const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text) || "—";

export function orderCard(order: Order, sources: OrderSources | null, data: ShopData, siteUrl: string): DiscordMessage {
  const status = orderProgress(order);
  const slot = getSlot(order.delivery.slot, data.delivery);

  const items = order.lines
    .map((line) => {
      const info = orderLineInfo(line, data);
      const extras = line.addons.map((id) => findAddon(id, data)?.name ?? id);
      const detail = [info.size, extras.length ? `+ ${extras.join(", ")}` : ""].filter(Boolean).join(" ");
      const card = line.message.trim() ? `\n  💌 "${line.message.trim()}"` : "";
      return `• **${info.name}** × ${line.qty}${detail ? ` (${detail})` : ""}${card}`;
    })
    .join("\n");

  const { recipient, sender } = order;
  const deliverTo = [`**${recipient.name}** · ${recipient.phone}`, `${recipient.address}, ${recipient.area}`, recipient.landmark ? `Near ${recipient.landmark}` : ""].filter(Boolean).join("\n");
  const from = [`${sender.name} · ${sender.phone}`, sender.email, sender.anonymous ? "_Wants to stay anonymous to the recipient_" : ""].filter(Boolean).join("\n");

  const money = [
    `Subtotal ${formatPrice(order.subtotal)}`,
    `Delivery ${formatPrice(order.deliveryFee)}`,
    order.surcharge ? `Time slot ${formatPrice(order.surcharge)}` : "",
    order.discount ? `Coupon${order.coupon ? ` ${order.coupon.code}` : ""} −${formatPrice(order.discount)}` : "",
    `**Total ${formatPrice(order.total)}**`,
  ].filter(Boolean).join("\n");

  const wallet = order.payment === "bkash" || order.payment === "nagad";
  const payment = [
    `${METHOD_LABEL[order.payment] ?? order.payment} — **${paymentStatusLabel(order)}**`,
    wallet && order.paymentRef ? `TrxID \`${order.paymentRef}\`` : "",
    wallet && order.paymentFrom ? `From ${order.paymentFrom}${order.paymentTo ? ` → ${order.paymentTo}` : ""}` : "",
    order.paymentRisk ? `⚠️ ${order.paymentRisk}` : "",
  ].filter(Boolean).join("\n");

  const buyFrom = sources?.lines.length
    ? groupByShop(sources.lines)
        .map(([shop, lines]) => `**${shop}**${lines[0]?.phone ? ` (${lines[0].phone})` : ""}: ${lines.map((line) => `${line.name} × ${line.qty}`).join(", ")}`)
        .join("\n")
    : "";

  const adminUrl = `${siteUrl}/admin/orders?id=${encodeURIComponent(order.id)}`;
  const embed = {
    title: `${status === 3 ? "✅" : "🌸"} Order ${order.id} — ${formatPrice(order.total)}`,
    url: adminUrl,
    color: STATUS_COLOURS[status],
    description: cut(items, 4000),
    fields: [
      { name: "Delivery", value: cut(`${formatDate(order.delivery.date, "long")}\n${slot?.label ?? order.delivery.slot}`, 1024), inline: true },
      { name: "Payment", value: cut(payment, 1024), inline: true },
      { name: "Deliver to", value: cut(deliverTo, 1024) },
      { name: "From", value: cut(from, 1024) },
      { name: "Money", value: cut(money, 1024), inline: true },
      ...(buyFrom ? [{ name: "Buy from", value: cut(buyFrom, 1024), inline: true }] : []),
    ],
    footer: { text: `${status + 1}/4 · ${orderSteps[status]}` },
    timestamp: order.placedAt,
  };

  const buttons: Record<string, unknown>[] = [];
  if (status < 3) buttons.push({ type: 2, style: status === 2 ? 3 : 1, label: NEXT_LABEL[status + 1], custom_id: `pg:status:${order.id}:${status + 1}` });
  if (wallet && order.paymentStatus === "pending") {
    buttons.push({ type: 2, style: 3, label: `Mark ${walletLabel[order.payment as "bkash" | "nagad"]} paid`, custom_id: `pg:pay:${order.id}:paid` });
    buttons.push({ type: 2, style: 4, label: "Not received", custom_id: `pg:pay:${order.id}:failed` });
  }
  buttons.push({ type: 2, style: 5, label: "Open in admin", url: adminUrl });

  return { embeds: [embed], components: [{ type: 1, components: buttons }] };
}
