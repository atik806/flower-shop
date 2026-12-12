import type { Metadata } from "next";
import { onlinePaymentsEnabled } from "@/lib/payments.server";
import CheckoutView from "./checkout-view";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <CheckoutView onlinePayments={onlinePaymentsEnabled()} />;
}
