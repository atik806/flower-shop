"use client";

import Link from "next/link";
import BrandLogo from "@/components/brand-logo";
import { ChatIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import NewsletterForm from "@/components/newsletter-form";
import { emailLink, phoneLink, whatsappLink } from "@/lib/contact-links";
import { enabledOccasions, hasStockedType, useShopData, type ShopData } from "@/lib/shop-data";
import { landingPath, openLandings } from "@/lib/landing";
import { walletLabel, walletMethods } from "@/lib/shop-model";

/** Search pages worth a link on every page; the rest are linked from the home page. Flowers are under "Shop". */
const footerLandings = ["birthday-flowers", "anniversary-flowers", "midnight-flower-delivery", "flower-bouquet-price"];

const buildColumns = (data: ShopData) => [
  {
    title: "Shop",
    links: [
      ["All flowers", "/shop"],
      ["Same-day delivery", "/shop?sameDay=1"],
      ...openLandings(data).filter((landing) => landing.group === "flower").map((landing) => [landing.label, landingPath(landing)]),
      ...(hasStockedType("plants", data) ? [["Plants", "/shop?type=plants"]] : []),
    ],
  },
  ...(enabledOccasions(data).length > 0 ? [{ title: "Occasions", links: enabledOccasions(data).slice(0, 6).map((o) => [o.label, `/occasions/${o.slug}`]) }] : []),
  { title: "Popular", links: [...openLandings(data).filter((landing) => footerLandings.includes(landing.slug)).map((landing) => [landing.label, landingPath(landing)]), ["বাংলা", "/bn"]] },
  { title: "Help", links: [["Track your order", "/track"], ["Delivery information", "/delivery"], ["Flower care", "/care"], ["FAQ", "/faq"], ["Contact us", "/contact"]] },
  { title: "Phool Ghor", links: [["Our story", "/about"], ["Your account", "/account"], ["Wishlist", "/account#wishlist"]] },
];

export default function SiteFooter() {
  const data = useShopData();
  const columns = buildColumns(data);
  const { contact } = data.content;
  const brand = data.site.brand;
  const payments = [
    { title: "Mobile financial services (MFS)", methods: walletMethods.filter((method) => data.payments[method]).map((method) => walletLabel[method]) },
    { title: "Other ways to pay", methods: [...(data.payments.card ? ["Visa", "Mastercard"] : []), ...(data.payments.cod ? ["Cash on delivery"] : [])] },
  ].filter((group) => group.methods.length > 0);
  return (
    <footer className="bg-bark text-on-bark">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-16 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <Link href="/" aria-label="Phool Ghor home" className="inline-block">
              <BrandLogo tone="onDark" sizes="200px" className="h-[120px] sm:h-[136px]" />
            </Link>
            {/* The tagline as text: inside the logo picture it was too small to read. An uploaded logo has its own. */}
            {!brand.logo && <p className="display-font mt-3 text-sm tracking-wide text-on-bark-muted">Flowers • Happiness • Always</p>}
            <p className="mt-3 max-w-[300px] text-sm leading-6 text-on-bark-muted">{brand.footerText}</p>
            <ul className="mt-6 space-y-2.5 text-sm text-on-bark-muted">
              {contact.phone && <li className="flex items-center gap-3"><PhoneIcon size={16} className="text-on-bark-accent" /> <span><a href={phoneLink(contact.phone)} className="tap underline-offset-4 hover:text-white hover:underline">{contact.phone}</a>{contact.hours && ` (${contact.hours})`}</span></li>}
              {contact.whatsapp && <li className="flex items-center gap-3"><ChatIcon size={16} className="text-on-bark-accent" /> <a href={whatsappLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="tap underline-offset-4 hover:text-white hover:underline">WhatsApp {contact.whatsapp}</a></li>}
              {contact.email && <li className="flex items-center gap-3"><MailIcon size={16} className="text-on-bark-accent" /> <a href={emailLink(contact.email)} className="tap underline-offset-4 hover:text-white hover:underline">{contact.email}</a></li>}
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
            {payments.map((group) => (
              <div key={group.title} className="mt-3">
                <p className="text-sm text-on-bark-muted">{group.title}</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {group.methods.map((method) => (
                    <li key={method} className="rounded border border-white/20 px-3 py-1.5 text-xs font-semibold text-on-bark">
                      {method}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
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
