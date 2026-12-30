"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { useAllOrders, useOrderSources, useOrdersLoaded } from "../../admin-data";
import OrderForm from "../order-form";

/** Opens the order form filled in with an order that was added by hand (?id=PG-…). */
export default function EditOrderView() {
  const id = useSearchParams().get("id") ?? "";
  const order = useAllOrders().find((item) => item.id === id);
  const sources = useOrderSources()[id];
  const loaded = useOrdersLoaded();

  // Next.js keeps a page's state after you leave it. The form is taken away then and made again on
  // each visit, so it always starts from the order as it is now.
  const [visiting, setVisiting] = useState(false);
  // Runs on each visit, not only the first: there is no event to do this from.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setVisiting(true), []);
  useLayoutEffect(() => () => setVisiting(false), []);

  // The note and suppliers come separately. Without them the form would save the order without them.
  if (visiting && order?.channel && sources) return <OrderForm key={id} existing={{ order, sources }} />;
  if (!loaded || order?.channel) return <div className="skeleton h-96 rounded-lg" aria-busy="true" />;
  return (
    <div className="py-16 text-center">
      <h1 className="display-font text-2xl font-bold text-ink">{order ? "This order can't be edited" : "Order not found"}</h1>
      <p className="mt-3 text-sm text-muted">{order ? "It was placed on the website. Only orders added by hand can be edited." : "It may have been deleted."}</p>
      <Link href="/admin/orders" className="tap mt-6 inline-block text-sm font-semibold text-rose-ink">All orders →</Link>
    </div>
  );
}
