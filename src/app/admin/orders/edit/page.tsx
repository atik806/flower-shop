import { Suspense } from "react";
import EditOrderView from "./edit-order-view";

export const metadata = { title: "Edit order" };

export default function AdminEditOrderPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-lg" />}>
      <EditOrderView />
    </Suspense>
  );
}
