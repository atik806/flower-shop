"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/dialog";
import { CheckIcon, CloseIcon, PlusIcon, SearchIcon, WhatsAppIcon } from "@/components/icons";
import { whatsappLink } from "@/lib/contact-links";
import { addDays, dhakaNow, formatDate, getSlot } from "@/lib/delivery";
import { findAddon, useShopData } from "@/lib/shop-data";
import { orderProgress, toast, type Order, type OrderStatus } from "@/lib/shop-state";
import { amountDue, channelLabel, isCustomLine, lineDetail, orderLineInfo, paymentStatusLabel } from "@/lib/order-model";
import { groupByShop, NO_SHOP, type OrderLineSource, type OrderSources, type Sourcing } from "@/lib/sourcing";
import { deleteManualOrder, updatePaymentStatus, updateOrderStatus, useAllOrders, useOrderSources, useSourcing } from "../admin-data";
import { useCan } from "../team-role";
import { Button, Card, inputClass, money, PageHeader, statusLabels, StatusPill } from "../ui";

/**
 * Where to buy each line of an order: the shop saved on the order when it was placed, or (older
 * orders, or a line with no shop then) the product's current shop.
 */
function lineSources(order: Order, saved: OrderSources | undefined, sourcing: Sourcing, data: ReturnType<typeof useShopData>): (OrderLineSource & { current: boolean })[] {
  return order.lines.map((line) => {
    const fromOrder = saved?.lines?.find((l) => l.lineId === line.id);
    if (fromOrder?.shop) return { ...fromOrder, current: false };
    const info = orderLineInfo(line, data);
    const now = sourcing.products[line.slug];
    return {
      lineId: line.id,
      slug: line.slug,
      name: fromOrder?.name ?? info.name,
      size: fromOrder?.size ?? info.size,
      qty: line.qty,
      shop: now?.shop ?? "",
      phone: now?.phone,
      note: now?.note,
      current: Boolean(now?.shop),
    };
  });
}

function BuyFrom({ sources }: { sources: ReturnType<typeof lineSources> }) {
  return (
    <section>
      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Buy from · private</h3>
      <ul className="mt-3 space-y-2.5">
        {groupByShop(sources).map(([shop, lines]) => {
          const phone = lines.find((l) => l.phone)?.phone;
          const missing = shop === NO_SHOP;
          return (
            <li key={shop} className={`rounded-md border p-3 ${missing ? "border-rose/40 bg-blush-soft" : "border-line bg-paper"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className={`text-sm font-bold ${missing ? "text-rose-ink" : "text-ink"}`}>{shop}</p>
                {phone && (
                  <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="text-xs font-semibold text-sage-ink underline-offset-2 hover:underline">
                    {phone}
                  </a>
                )}
              </div>
              <ul className="mt-1.5 space-y-1 text-xs text-muted">
                {lines.map((line) => (
                  <li key={line.lineId}>
                    {line.qty} × {line.name}{line.size && ` (${line.size})`}
                    {line.note && <span className="text-subtle"> · {line.note}</span>}
                    {line.current && <span className="text-subtle"> · current shop (none saved on this order)</span>}
                  </li>
                ))}
              </ul>
              {missing && lines.some((line) => !isCustomLine(line)) && <p className="mt-1.5 text-[11px] text-rose-ink">Set the shop on the product (Products → Edit → Bought from).</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const paymentLabel: Record<Order["payment"], string> = { bkash: "bKash", nagad: "Nagad", card: "Card", cod: "Cash on delivery" };

/** The order in a WhatsApp message to the customer, with how to track it. */
function confirmationText(order: Order, data: ReturnType<typeof useShopData>) {
  const due = amountDue(order);
  const slot = getSlot(order.delivery.slot, data.delivery)?.label;
  return [
    `Hello ${order.sender.name}, thank you for ordering from Phool Ghor. Your order number is ${order.id}.`,
    order.lines.map((line) => `• ${line.qty} × ${orderLineInfo(line, data).name}`).join("\n"),
    `Delivery: ${formatDate(order.delivery.date, "long")}${slot ? `, ${slot}` : ""}\nTo: ${order.recipient.name}, ${order.recipient.area}`,
    `Total: ${money(order.total)}${due === 0 ? " (paid)" : order.advance ? ` (${money(order.advance)} received, ${money(due)} still to pay)` : ""}`,
    `Track your order with this number and your mobile: ${window.location.origin}/track`,
  ].join("\n\n");
}

/** Delete an order added by hand (a mistake or a test), after a second press. */
function DeleteOrder({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await deleteManualOrder(id);
      toast(`${id} deleted`);
      onDeleted();
    } catch (error) {
      toast("Couldn't delete the order", (error as Error).message);
      setBusy(false);
    }
  };
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="text-xs font-semibold text-subtle hover:text-rose-ink">
        Delete this order…
      </button>
    );
  }
  return (
    <div className="rounded-md border border-rose/40 bg-blush-soft p-4">
      <p className="text-sm text-ink">Delete {id}? It also leaves your sales figures, and the customer can no longer track it. This can&apos;t be undone.</p>
      <div className="mt-3 flex gap-2">
        <Button variant="danger" disabled={busy} onClick={() => void remove()}>{busy ? "Deleting…" : "Delete order"}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => setAsking(false)}>Keep it</Button>
      </div>
    </div>
  );
}

function OrderDetail({ order, now, onClose }: { order: Order; now: number; onClose: () => void }) {
  const data = useShopData();
  const sourcing = useSourcing();
  const orderSources = useOrderSources();
  const sources = lineSources(order, orderSources[order.id], sourcing, data);
  const { paymentRisk, note, addedBy, editedBy, editedAt } = orderSources[order.id] ?? {};
  const canDelete = useCan("admin") && Boolean(order.channel);
  const status = orderProgress(order, now);
  const setStatus = (next: OrderStatus) => {
    updateOrderStatus(order.id, next).then(
      () => toast(`${order.id}: ${statusLabels[next]}`, "The customer's tracking page now shows this."),
      (error: Error) => toast("Couldn't update the order", error.message),
    );
  };
  const markNotReceived = () => {
    updatePaymentStatus(order.id, "failed").then(
      () => toast(`${order.id}: payment not received`, "The customer's order page asks them to contact you."),
      (error: Error) => toast("Couldn't update the payment", error.message),
    );
  };
  const markPaid = () => {
    updatePaymentStatus(order.id, "paid").then(
      () => toast(`${order.id}: marked as paid`),
      (error: Error) => toast("Couldn't update the payment", error.message),
    );
  };
  const unpaidOnline = order.payment !== "cod" && order.paymentStatus !== "paid" && order.paymentStatus !== "refunded";
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-rose-ink">{order.channel ? `Added by hand · ${channelLabel[order.channel]}` : order.uid ? "Signed-in customer" : "Guest order"}</p>
          <h2 className="display-font mt-1 text-2xl font-bold text-ink">{order.id}</h2>
          <p className="mt-1 text-xs text-subtle">Placed {new Date(order.placedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}{addedBy && ` by ${addedBy}`}</p>
          {editedAt && <p className="mt-0.5 text-xs text-subtle">Edited {new Date(editedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}{editedBy && ` by ${editedBy}`}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label="Close order" className="rounded-full p-2 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Status</h3>
          <ol className="mt-3 grid grid-cols-4 gap-2" aria-label="Set order status">
            {statusLabels.map((label, index) => {
              const done = index <= status;
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => setStatus(index as OrderStatus)}
                    aria-pressed={index === status}
                    className={`press flex w-full flex-col items-center gap-1.5 rounded-md border px-1 py-2.5 text-center text-[11px] font-semibold transition ${index === status ? "border-rose bg-blush text-rose-ink" : done ? "border-line bg-blush-soft text-ink" : "border-line text-subtle hover:border-rose-ink"}`}
                  >
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full ${done ? "bg-rose text-white" : "bg-line text-subtle"}`}>{done ? <CheckIcon size={13} /> : index + 1}</span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
          {status < 3 && (
            <button type="button" onClick={() => setStatus((status + 1) as OrderStatus)} className="press mt-3 w-full rounded-md bg-rose py-3 text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-rose-dark">
              Mark as {statusLabels[status + 1].toLowerCase()}
            </button>
          )}
          {order.channel && (
            <a href={whatsappLink(order.sender.phone, confirmationText(order, data))} target="_blank" rel="noopener noreferrer" className="press mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-line-strong py-3 text-xs font-bold uppercase tracking-[0.1em] text-ink hover:border-rose-ink">
              <WhatsAppIcon size={16} /> Send details to customer
            </a>
          )}
          {order.channel && (
            <Link href={`/admin/orders/edit?id=${order.id}`} className="press mt-3 flex w-full items-center justify-center rounded-md border border-line-strong py-3 text-xs font-bold uppercase tracking-[0.1em] text-ink hover:border-rose-ink">
              Edit order
            </Link>
          )}
        </section>

        {note && (
          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Note · private</h3>
            <p className="mt-2 whitespace-pre-line rounded-md bg-cream p-3 text-sm text-ink">{note}</p>
          </section>
        )}

        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Items</h3>
          <ul className="mt-3 space-y-4">
            {order.lines.map((line) => {
              const info = orderLineInfo(line, data);
              return (
                <li key={line.id} className="flex gap-3">
                  {info.image ? <Image src={info.image} alt="" width={56} height={68} className="h-[68px] w-14 rounded object-cover" /> : <span className="h-[68px] w-14 shrink-0 rounded bg-cream" />}
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-ink">
                      {line.qty} × {info.name}
                    </p>
                    <p className="text-xs text-subtle">
                      {lineDetail(info.size, line.addons.map((id) => findAddon(id, data)?.name ?? id))}
                    </p>
                    {line.detail && <p className="mt-1 whitespace-pre-line text-xs text-muted">{line.detail}</p>}
                    {line.price !== undefined && <p className="mt-1 text-xs text-subtle">{money(line.price)} each</p>}
                    {line.message && <p className="mt-1.5 rounded bg-blush-soft px-2.5 py-1.5 text-xs italic text-muted">Card: “{line.message}”</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <BuyFrom sources={sources} />

        <section className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Deliver to</h3>
            <p className="mt-2 text-sm font-semibold text-ink">{order.recipient.name}</p>
            <p className="text-sm text-muted">{order.recipient.phone}</p>
            <p className="mt-1 text-sm text-muted">
              {order.recipient.address}, {order.recipient.area}
            </p>
            {order.recipient.landmark && <p className="text-xs text-subtle">Near {order.recipient.landmark}</p>}
            <p className="mt-2 text-xs font-semibold text-sage-ink">
              {formatDate(order.delivery.date, "long")} · {getSlot(order.delivery.slot, data.delivery)?.label}
            </p>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">From</h3>
            <p className="mt-2 text-sm font-semibold text-ink">
              {order.sender.name}
              {order.sender.anonymous && <span className="ml-2 rounded bg-cream px-1.5 py-0.5 text-[10px] font-bold text-subtle">Anonymous</span>}
            </p>
            <p className="text-sm text-muted">{order.sender.phone}</p>
            {order.sender.email && <p className="text-sm text-muted">{order.sender.email}</p>}
          </div>
        </section>

        <section className="rounded-md bg-cream p-4 text-sm">
          <dl className="space-y-1.5">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-ink">{money(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-ink">{order.deliveryFee + order.surcharge === 0 ? "Free" : money(order.deliveryFee + order.surcharge)}</dd></div>
            {order.coupon && <div className="flex justify-between font-semibold text-sale"><dt>Coupon {order.coupon.code}</dt><dd>−{money(order.coupon.discount)}</dd></div>}
            {!order.coupon && Boolean(order.discount) && <div className="flex justify-between font-semibold text-sale"><dt>Discount</dt><dd>−{money(order.discount ?? 0)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 font-bold"><dt className="text-ink">Total</dt><dd className="text-ink">{money(order.total)}</dd></div>
            {Boolean(order.advance) && amountDue(order) > 0 && (
              <>
                <div className="flex justify-between"><dt className="text-muted">Advance received</dt><dd className="text-ink">−{money(order.advance ?? 0)}</dd></div>
                <div className="flex justify-between font-bold"><dt className="text-rose-ink">Still to pay</dt><dd className="text-rose-ink">{money(amountDue(order))}</dd></div>
              </>
            )}
            <div className="flex justify-between pt-1"><dt className="text-muted">Payment</dt><dd className={unpaidOnline ? "font-semibold text-rose-ink" : "text-ink"}>{paymentLabel[order.payment]} ({paymentStatusLabel(order).toLowerCase()})</dd></div>
            {paymentRisk && (
              <p className="rounded-md bg-blush-soft px-3 py-2 text-xs font-semibold text-rose-ink">⚠ Risky payment: {paymentRisk}. Call the customer to confirm before sending.</p>
            )}
            {order.paymentRef && <div className="flex justify-between"><dt className="text-muted">{order.paymentFrom || order.channel ? "TrxID" : "Payment ref"}</dt><dd className="font-mono text-xs font-semibold text-ink">{order.paymentRef}</dd></div>}
            {order.paymentFrom && <div className="flex justify-between"><dt className="text-muted">Sent from</dt><dd className="font-mono text-xs text-ink">{order.paymentFrom}</dd></div>}
            {order.paymentTo && <div className="flex justify-between"><dt className="text-muted">Sent to</dt><dd className="font-mono text-xs text-ink">{order.paymentTo}</dd></div>}
          </dl>
          {unpaidOnline && (
            <div className="mt-3 border-t border-line pt-3">
              {order.paymentFrom ? (
                <p className="text-xs text-muted">
                  Open {paymentLabel[order.payment]} ({order.paymentTo}) and look for {money(order.total)} from {order.paymentFrom} with TrxID <span className="font-mono font-semibold text-ink">{order.paymentRef}</span>. Don&apos;t send the order out until it&apos;s there.
                </p>
              ) : order.channel ? (
                <p className="text-xs text-muted">Waiting for {money(amountDue(order))} by {paymentLabel[order.payment]}. Mark it as paid when the money arrives.</p>
              ) : (
                <p className="text-xs text-muted">Not paid online yet. Don&apos;t send it out until the payment is confirmed. If the customer paid you another way, record it here.</p>
              )}
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={markPaid} className="press flex-1 rounded-md border border-line-strong py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-ink hover:border-rose-ink">
                  Mark as paid
                </button>
                {order.paymentFrom && order.paymentStatus !== "failed" && (
                  <button type="button" onClick={markNotReceived} className="press flex-1 rounded-md border border-line py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-muted hover:border-rose-ink hover:text-rose-ink">
                    Not received
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {canDelete && <DeleteOrder key={order.id} id={order.id} onDeleted={onClose} />}
      </div>
    </div>
  );
}

export default function OrdersView() {
  const data = useShopData();
  const orders = useAllOrders();
  const sourcing = useSourcing();
  const orderSources = useOrderSources();
  const shopsOf = (order: Order) => [...new Set(lineSources(order, orderSources[order.id], sourcing, data).map((l) => l.shop.trim()).filter(Boolean))];
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [day, setDay] = useState<"all" | "today" | "tomorrow">("all");
  const openId = params.get("id");
  const open = orders.find((order) => order.id === openId);
  const today = dhakaNow(new Date(now)).date;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (status !== "all" && orderProgress(order, now) !== status) return false;
      if (day === "today" && order.delivery.date !== today) return false;
      if (day === "tomorrow" && order.delivery.date !== addDays(today, 1)) return false;
      if (!q) return true;
      return [order.id, order.sender.name, order.recipient.name, order.sender.phone, order.recipient.phone, order.recipient.area, ...shopsOf(order)].join(" ").toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, query, status, day, now, today, orderSources, sourcing, data]);

  const setOpen = (id: string | null) => router.replace(id ? `${pathname}?id=${id}` : pathname, { scroll: false });
  const counts = [0, 1, 2, 3].map((s) => orders.filter((order) => orderProgress(order, now) === s).length);

  return (
    <>
      <PageHeader
        title="Orders"
        text="Open an order to see the card message and address, and to move it along. The customer's tracking page updates as you go."
        actions={
          <Link href="/admin/orders/new" className="press inline-flex items-center gap-2 rounded-md bg-rose px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-rose-dark">
            <PlusIcon size={14} /> Add order
          </Link>
        }
      />
      <Card className="!p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <label className="relative min-w-[220px] flex-1">
            <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search order, name, phone, area or shop" aria-label="Search orders" className={`${inputClass} pl-9`} />
          </label>
          <select value={day} onChange={(e) => setDay(e.target.value as typeof day)} aria-label="Delivery day" className={`${inputClass} w-auto`}>
            <option value="all">Any delivery day</option>
            <option value="today">Delivering today</option>
            <option value="tomorrow">Delivering tomorrow</option>
          </select>
        </div>
        <div className="hide-scrollbar flex gap-1 overflow-x-auto border-b border-line px-4 py-2" role="tablist" aria-label="Filter by status">
          {(["all", 0, 1, 2, 3] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={status === s}
              onClick={() => setStatus(s)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${status === s ? "bg-ink text-paper" : "text-muted hover:bg-blush-soft"}`}
            >
              {s === "all" ? `All ${orders.length}` : `${statusLabels[s]} ${counts[s]}`}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-subtle">No orders match.</p>
        ) : (
          <ul className="divide-y divide-line">
            {filtered.map((order) => {
              const first = order.lines[0] ? orderLineInfo(order.lines[0], data) : undefined;
              const items = order.lines.reduce((sum, line) => sum + line.qty, 0);
              const shops = shopsOf(order);
              return (
                <li key={order.id}>
                  <button type="button" onClick={() => setOpen(order.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left hover:bg-blush-soft md:grid-cols-[110px_1.4fr_1.2fr_110px_120px]">
                    <span className="text-sm font-bold text-ink">
                      {order.id}
                      {order.demo && <span className="ml-1.5 align-middle text-[9px] font-bold uppercase tracking-wider text-subtle">sample</span>}
                      {order.channel && <span className="mt-0.5 block text-[11px] font-semibold text-sage-ink">{channelLabel[order.channel]}</span>}
                    </span>
                    <span className="hidden min-w-0 md:block">
                      <span className="block truncate text-sm text-ink">{first?.name ?? "No items"}{items > 1 && ` +${items - 1}`}</span>
                      <span className="block truncate text-xs text-subtle">from {order.sender.name}</span>
                      <span className={`block truncate text-xs ${shops.length ? "text-sage-ink" : "text-rose-ink"}`}>{shops.length ? `Buy: ${shops.join(", ")}` : NO_SHOP}</span>
                    </span>
                    <span className="col-span-2 min-w-0 md:col-span-1">
                      <span className="block truncate text-sm text-ink">{order.recipient.name} · {order.recipient.area}</span>
                      <span className="block truncate text-xs text-subtle">
                        {order.delivery.date === today ? "Today" : formatDate(order.delivery.date)}, {getSlot(order.delivery.slot, data.delivery)?.label.replace("Midnight surprise · ", "Midnight ")}
                      </span>
                      <span className={`block truncate text-xs md:hidden ${shops.length ? "text-sage-ink" : "text-rose-ink"}`}>{shops.length ? `Buy: ${shops.join(", ")}` : NO_SHOP}</span>
                    </span>
                    <span className="text-sm font-bold text-ink md:text-right">{money(order.total)}</span>
                    <span className="row-start-1 col-start-2 md:col-start-auto md:row-start-auto md:text-right">
                      <StatusPill status={orderProgress(order, now)} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Dialog open={!!open} onClose={() => setOpen(null)} label="Order details" variant="right" className="flex flex-col">
        {open && <OrderDetail order={open} now={now} onClose={() => setOpen(null)} />}
      </Dialog>
    </>
  );
}
