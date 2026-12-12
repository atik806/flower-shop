import type { Metadata } from "next";
import { Suspense } from "react";
import OrderView from "./order-view";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <OrderView />
    </Suspense>
  );
}
