import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth";
import { ShopDataProvider } from "@/lib/shop-data";
import { getShopDataRaw } from "@/lib/shop-data.server";
import AdminShell from "./admin-shell";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin | Phool Ghor" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const shopData = await getShopDataRaw();
  return (
    <ShopDataProvider initial={shopData}>
      <AuthProvider>
        <AdminShell>{children}</AdminShell>
      </AuthProvider>
    </ShopDataProvider>
  );
}
