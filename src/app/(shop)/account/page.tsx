import type { Metadata } from "next";
import AccountView from "./account-view";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return <AccountView />;
}
