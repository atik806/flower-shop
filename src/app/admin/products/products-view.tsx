"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/dialog";
import { PlusIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { matchesQuery, productTypes, typeLabel } from "@/lib/catalog";
import { deleteProduct, fromPricingOf, isTypeEnabled, sectionForType, sectionInfo, setProductFlags, useShopData, type AdminProduct } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { knownShops } from "@/lib/sourcing";
import { saveProductSource, useSourcing } from "../admin-data";
import { Button, Card, inputClass, money, PageHeader, Switch } from "../ui";
import ProductForm from "./product-form";

type StatusFilter = "all" | "live" | "soldOut" | "hidden";

export default function ProductsView() {
  const data = useShopData();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const sourcing = useSourcing();
  const shops = knownShops(sourcing);
  const [shop, setShop] = useState("all");
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);
  const deletingOffers = deleting ? data.offers.filter((offer) => offer.products.includes(deleting.slug)).length : 0;

  const remove = (product: AdminProduct) => {
    deleteProduct(product.slug);
    if (sourcing.products[product.slug]) saveProductSource(product.slug, null).catch(() => {});
    toast(`${product.name} deleted`, "It's gone from the shop. Past orders still show it.");
    setDeleting(null);
  };

  const list = useMemo(
    () =>
      data.products.filter((p) => {
        if (type !== "all" && p.type !== type) return false;
        if (status === "live" && (p.hidden || p.soldOut)) return false;
        if (status === "soldOut" && !p.soldOut) return false;
        if (status === "hidden" && !p.hidden) return false;
        const source = sourcing.products[p.slug];
        if (shop === "none" && source?.shop) return false;
        if (shop !== "all" && shop !== "none" && source?.shop.trim() !== shop) return false;
        return matchesQuery(p, query) || (!!query.trim() && !!source?.shop.toLowerCase().includes(query.trim().toLowerCase()));
      }),
    [data.products, query, type, status, shop, sourcing],
  );

  const flag = (product: AdminProduct, patch: Pick<AdminProduct, "hidden" | "soldOut">) => {
    if (!setProductFlags(product.slug, { hidden: product.hidden, soldOut: product.soldOut, ...patch })) {
      toast("Couldn't save", "Please try again. Remove some uploaded photos.");
      return;
    }
    if ("hidden" in patch) toast(patch.hidden ? `${product.name} hidden` : `${product.name} is live`, patch.hidden ? "It no longer shows in the shop." : "It shows in the shop again.");
    else toast(patch.soldOut ? `${product.name} marked sold out` : `${product.name} back in stock`);
  };

  return (
    <>
      <PageHeader
        title="Products"
        text="Edit prices, photos and details. Hide a product to take it off the shop for now, mark it sold out to keep it visible but not buyable, or delete it for good."
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon size={15} /> Add product
          </Button>
        }
      />
      <Card className="!p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <label className="relative min-w-[200px] flex-1">
            <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" aria-label="Search products" className={`${inputClass} pl-9`} />
          </label>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className={`${inputClass} w-auto`}>
            <option value="all">All types</option>
            {productTypes.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.label}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} aria-label="Status" className={`${inputClass} w-auto`}>
            <option value="all">Any status</option>
            <option value="live">Live</option>
            <option value="soldOut">Sold out</option>
            <option value="hidden">Hidden</option>
          </select>
          <select value={shop} onChange={(e) => setShop(e.target.value)} aria-label="Bought from" className={`${inputClass} w-auto`}>
            <option value="all">Any shop</option>
            {shops.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            <option value="none">Shop not set</option>
          </select>
        </div>
        <p className="border-b border-line px-4 py-2.5 text-xs text-subtle">
          {list.length} of {data.products.length} products
        </p>
        <ul className="divide-y divide-line">
          {list.map((product) => {
            const sectionOff = !isTypeEnabled(product.type, data);
            const section = sectionForType(product.type);
            const source = sourcing.products[product.slug];
            return (
              <li key={product.slug} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
                <button type="button" onClick={() => setEditing(product)} className="flex min-w-0 flex-1 basis-[260px] items-center gap-3 text-left">
                  <Image src={product.images[0]} alt="" width={48} height={58} className={`h-[58px] w-12 shrink-0 rounded object-cover ${product.hidden ? "opacity-40" : ""}`} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink hover:text-rose-ink">{product.name}</span>
                    <span className="block truncate text-xs text-subtle">
                      {typeLabel(product.type)} · {data.sizeChoice && "from "}{money(fromPricingOf(product, data).price)}{fromPricingOf(product, data).saving > 0 && <span className="font-semibold text-sale"> · on offer (was {money(fromPricingOf(product, data).original)})</span>}
                      {product.custom && " · added by you"}
                    </span>
                    {source?.shop && (
                      <span className="block truncate text-xs text-sage-ink">
                        Bought from {source.shop}
                        {source.phone && ` · ${source.phone}`}
                      </span>
                    )}
                    <span className="mt-1 flex flex-wrap gap-1">
                      {product.badge && <span className="rounded bg-cream px-1.5 py-0.5 text-[10px] font-bold text-subtle">{product.badge}</span>}
                      {!source?.shop && <span className="rounded bg-blush px-1.5 py-0.5 text-[10px] font-bold text-rose-ink">Shop not set</span>}
                      {sectionOff && section && <span className="rounded bg-blush px-1.5 py-0.5 text-[10px] font-bold text-rose-ink">{sectionInfo[section].label} off</span>}
                    </span>
                  </span>
                </button>
                <div className="flex items-center gap-5">
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <Switch checked={!product.hidden} onChange={(on) => flag(product, { hidden: !on })} label={`Show ${product.name} in the shop`} />
                    Visible
                  </label>
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <Switch checked={!product.soldOut} onChange={(on) => flag(product, { soldOut: !on })} label={`${product.name} in stock`} />
                    In stock
                  </label>
                  <Button variant="ghost" onClick={() => setEditing(product)} className="!px-3 !py-2">
                    Edit
                  </Button>
                  <button type="button" onClick={() => setDeleting(product)} aria-label={`Delete ${product.name}`} title="Delete" className="tap rounded p-2 text-rose-ink hover:bg-blush">
                    <TrashIcon size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {list.length === 0 && <p className="p-10 text-center text-sm text-subtle">No products match.</p>}
      </Card>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} label={editing === "new" ? "Add product" : "Edit product"} variant="right" className="flex flex-col sm:!w-[640px] sm:!max-w-[92vw]">
        {editing !== null && (
          <ProductForm
            key={editing === "new" ? "new" : editing.slug}
            product={editing === "new" ? undefined : editing}
            onClose={() => setEditing(null)}
            onDelete={(product) => {
              setEditing(null);
              setDeleting(product);
            }}
          />
        )}
      </Dialog>
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} label="Delete product" variant="top" className="rounded-lg p-6">
        <h2 className="display-font text-2xl font-bold text-ink">Delete {deleting?.name}?</h2>
        <p className="mt-3 text-sm text-muted">
          It disappears from the shop, search and baskets straight away. Orders already placed keep its name and photo.
          {deletingOffers > 0 && ` It is also taken out of ${deletingOffers === 1 ? "1 offer" : `${deletingOffers} offers`}.`}
        </p>
        <p className="mt-2 text-xs text-subtle">To take it off the shop for a while instead, switch off &ldquo;Visible&rdquo;.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => deleting && remove(deleting)}>
            Delete product
          </Button>
        </div>
      </Dialog>
    </>
  );
}
