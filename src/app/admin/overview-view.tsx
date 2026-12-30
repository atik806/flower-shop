"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { addDays, dhakaNow, formatClock, getSlot } from "@/lib/delivery";
import { findProduct, sectionInfo, useShopData, type SectionKey } from "@/lib/shop-data";
import { isCustomLine, orderLineInfo } from "@/lib/order-model";
import { orderProgress, type Order } from "@/lib/shop-state";
import { useAllOrders } from "./admin-data";
import { Card, money, PageHeader, Stat, StatusPill } from "./ui";

const dayOf = (order: Order) => dhakaNow(new Date(order.placedAt)).date;

export default function OverviewView() {
  const data = useShopData();
  const orders = useAllOrders();
  const [now] = useState(() => Date.now());
  const today = dhakaNow(new Date(now)).date;
  const weekAgo = addDays(today, -6);

  const todays = orders.filter((order) => dayOf(order) === today);
  const week = orders.filter((order) => dayOf(order) >= weekAgo);
  const open = orders.filter((order) => orderProgress(order, now) < 3);
  const dueToday = orders.filter((order) => order.delivery.date === today && orderProgress(order, now) < 3);
  const byStatus = [0, 1, 2, 3].map((status) => orders.filter((order) => orderProgress(order, now) === status).length);

  const sales = new Map<string, number>();
  // Custom items are one-offs, so they can't be best sellers.
  orders.forEach((order) => order.lines.filter((line) => !isCustomLine(line)).forEach((line) => sales.set(line.slug, (sales.get(line.slug) ?? 0) + line.qty)));
  const top = [...sales.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const soldOut = data.products.filter((p) => p.soldOut);
  const hidden = data.products.filter((p) => p.hidden);

  return (
    <>
      <PageHeader title="Good day" text={`Here's how the shop is doing. Same-day cut-off is ${formatClock(data.delivery.cutoffMinutes)}.`} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Orders today" value={todays.length} detail={`${money(todays.reduce((sum, o) => sum + o.total, 0))} in sales`} />
        <Stat label="Last 7 days" value={money(week.reduce((sum, o) => sum + o.total, 0))} detail={`${week.length} orders`} />
        <Stat label="Open orders" value={open.length} detail={`${dueToday.length} due today`} />
        <Stat label="Live products" value={data.products.filter((p) => !p.hidden && !p.soldOut).length} detail={`${soldOut.length} sold out · ${hidden.length} hidden`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-xs font-bold text-rose-ink">All orders →</Link>}>
          <ul className="divide-y divide-line">
            {orders.slice(0, 6).map((order) => {
              const first = order.lines[0] ? orderLineInfo(order.lines[0], data) : undefined;
              return (
                <li key={order.id}>
                  <Link href={`/admin/orders?id=${order.id}`} className="flex items-center gap-3 py-3 hover:bg-blush-soft sm:gap-4">
                    {first?.image ? <Image src={first.image} alt="" width={44} height={52} className="h-[52px] w-11 shrink-0 rounded object-cover" /> : <span className="h-[52px] w-11 shrink-0 rounded bg-cream" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {order.id} · {order.recipient.name}
                      </span>
                      <span className="block truncate text-xs text-subtle">
                        {first?.name ?? "No items"} · {order.delivery.date === today ? "Today" : order.delivery.date}, {getSlot(order.delivery.slot, data.delivery)?.label}
                      </span>
                    </span>
                    <span className="hidden text-sm font-bold text-ink sm:block">{money(order.total)}</span>
                    <StatusPill status={orderProgress(order, now)} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card title="Orders by status">
            <ul className="space-y-3">
              {byStatus.map((count, status) => (
                <li key={status} className="flex items-center gap-3">
                  <span className="w-32 shrink-0">
                    <StatusPill status={status as 0 | 1 | 2 | 3} />
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-rose transition-[width] duration-700" style={{ width: `${orders.length ? (count / orders.length) * 100 : 0}%` }} />
                  </span>
                  <span className="w-6 text-right text-sm font-bold text-ink">{count}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Sections" actions={<Link href="/admin/sections" className="text-xs font-bold text-rose-ink">Manage →</Link>}>
            <ul className="space-y-2">
              {(Object.keys(sectionInfo) as SectionKey[]).map((key) => (
                <li key={key} className="flex items-center justify-between text-sm">
                  <span className="text-ink">{sectionInfo[key].label}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${data.sections[key] ? "bg-sage text-sage-ink" : "bg-blush text-rose-ink"}`}>{data.sections[key] ? "On" : "Off"}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Best sellers" text="By quantity across all orders">
          {top.length === 0 ? (
            <p className="text-sm text-subtle">No orders yet.</p>
          ) : (
            <ol className="space-y-3">
              {top.map(([slug, qty], index) => {
                const product = findProduct(slug, data);
                return (
                  <li key={slug} className="flex items-center gap-3 text-sm">
                    <span className="w-5 text-subtle">{index + 1}</span>
                    <span className="flex-1 text-ink">{product?.name ?? slug}</span>
                    <span className="font-bold text-ink">{qty} sold</span>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
        <Card title="Needs attention" actions={<Link href="/admin/products" className="text-xs font-bold text-rose-ink">Products →</Link>}>
          {soldOut.length + hidden.length === 0 ? (
            <p className="text-sm text-subtle">Every product is live and in stock.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {soldOut.map((p) => (
                <li key={p.slug} className="flex justify-between gap-3">
                  <span className="text-ink">{p.name}</span>
                  <span className="text-xs font-bold text-rose-ink">Sold out</span>
                </li>
              ))}
              {hidden.map((p) => (
                <li key={p.slug} className="flex justify-between gap-3">
                  <span className="text-ink">{p.name}</span>
                  <span className="text-xs font-bold text-subtle">Hidden</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
