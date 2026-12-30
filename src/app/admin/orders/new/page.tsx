import { Suspense } from "react";
import NewOrderView from "./new-order-view";

export const metadata = { title: "Add an order" };

export default function AdminNewOrderPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-lg" />}>
      <NewOrderView />
    </Suspense>
  );
}
