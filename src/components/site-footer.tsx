"use client";

import Link from "next/link";
import BrandLogo from "@/components/brand-logo";
import { ChatIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import NewsletterForm from "@/components/newsletter-form";
import { enabledOccasions, hasStockedType, useShopData, type ShopData } from "@/lib/shop-data";

const buildColumns = (data: ShopData) => [
  {
    title: "Shop",
    links: [
      ["All flowers", "/shop"],
      ["Same-day delivery", "/shop?sameDay=1"],
      ...(hasStockedType("roses", data) ? [["Roses", "/shop?type=roses"]] : []),
      ...(hasStockedType("plants", data) ? [["Plants", "/shop?type=plants"]] : []),
    ],
  },
  ...(enabledOccasions(data).length > 0 ? [{ title: "Occasions", links: enabledOccasions(data).slice(0, 6).map((o) => [o.label, `/occasions/${o.slug}`]) }] : []),
  { title: "Help", links: [["Track your order", "/track"], ["Delivery information", "/delivery"], ["Flower care", "/care"], ["FAQ", "/faq"], ["Contact us", "/contact"]] },
  { title: "Phool Ghor", links: [["Our story", "/about"], ["Your account", "/account"], ["Wishlist", "/account#wishlist"]] },
];

export default function SiteFooter() {
  const data = useShopData();
  const columns = buildColumns(data);
  const { contact } = data.content;
  const brand = data.site.brand;
  const payments = [
    ...(data.payments.bkash ? ["bKash"] : []),
    ...(data.payments.nagad ? ["Nagad"] : []),
    ...(data.payments.card ? ["Visa", "Mastercard"] : []),
    ...(data.payments.cod ? ["Cash on delivery"] : []),
  ];
  return (
    <footer className="bg-bark text-on-bark">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-16 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <Link href="/" aria-label="Phool Ghor home" className="inline-block">
              <BrandLogo variant="full" tone="onDark" sizes="200px" className="h-[132px] sm:h-[150px]" />
            </Link>
            <p className="mt-3 max-w-[300px] text-sm leading-6 text-on-bark-muted">{brand.footerText}</p>
            <ul className="mt-6 space-y-2.5 text-sm text-on-bark-muted">
              {contact.phone && <li className="flex items-center gap-3"><PhoneIcon size={16} className="text-on-bark-accent" /> {contact.phone}{contact.hours && ` (${contact.hours})`}</li>}
              {contact.whatsapp && <li className="flex items-center gap-3"><ChatIcon size={16} className="text-on-bark-accent" /> WhatsApp {contact.whatsapp}</li>}
              {contact.email && <li className="flex items-center gap-3"><MailIcon size={16} className="text-on-bark-accent" /> {contact.email}</li>}
              {contact.address && <li className="flex items-center gap-3"><PinIcon size={16} className="text-on-bark-accent" /> Studio: {contact.address}</li>}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-on-bark-accent">{column.title}</p>
                <ul className="mt-4 space-y-2.5 text-sm text-on-bark-muted">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={href} className="tap link-grow hover:text-white">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 grid gap-8 border-t border-white/15 pt-10 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="display-font text-2xl font-semibold">{brand.newsletterTitle}</p>
            <p className="mt-2 text-sm text-on-bark-muted">{brand.newsletterText}</p>
            <NewsletterForm tone="dark" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-on-bark-accent">We accept</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {payments.map((method) => (
                <li key={method} className="rounded border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-on-bark">
                  {method}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-xs text-on-bark-subtle sm:flex-row">
          <p>{brand.copyright}</p>
          <p>Prices in BDT, VAT included.</p>
        </div>
      </div>
    </footer>
  );
}
