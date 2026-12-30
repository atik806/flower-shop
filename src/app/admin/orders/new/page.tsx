import { Suspense } from "react";
import { NewOrderForm } from "../order-form";

export const metadata = { title: "Add an order" };

export default function AdminNewOrderPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-lg" />}>
      <NewOrderForm />
    </Suspense>
  );
}
