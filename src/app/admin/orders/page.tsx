import { Suspense } from "react";
import OrdersView from "./orders-view";

export const metadata = { title: "Orders" };

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-lg" />}>
      <OrdersView />
    </Suspense>
  );
}
