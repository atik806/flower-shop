import Link from "next/link";
import { ChatIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import NewsletterForm from "@/components/newsletter-form";
import { occasions } from "@/lib/catalog";

const columns = [
  { title: "Shop", links: [["All flowers", "/shop"], ["Same-day delivery", "/shop?sameDay=1"], ["Roses", "/shop?type=roses"], ["Flowers & cake", "/shop?type=combos"], ["Plants", "/shop?type=plants"]] },
  { title: "Occasions", links: occasions.slice(0, 6).map((o) => [o.label, `/occasions/${o.slug}`]) },
  { title: "Help", links: [["Track your order", "/track"], ["Delivery information", "/delivery"], ["Flower care", "/care"], ["FAQ", "/faq"], ["Contact us", "/contact"]] },
  { title: "Lumiere", links: [["Our story", "/about"], ["Your account", "/account"], ["Wishlist", "/account#wishlist"]] },
];

const payments = ["bKash", "Nagad", "Visa", "Mastercard", "Cash on delivery"];

export default function SiteFooter() {
  return (
    <footer className="bg-bark text-[#f9eee8]">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-16 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <p className="display-font text-3xl font-bold">
              lumiere<span className="text-[#e7aab0]">.</span>
            </p>
            <p className="mt-3 max-w-[300px] text-sm leading-6 text-[#cfbdb5]">Hand-tied flowers, cakes and plants, delivered across Dhaka by our own riders since 2019.</p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#cfbdb5]">
              <li className="flex items-center gap-3"><PhoneIcon size={16} className="text-[#e7aab0]" /> 09612-345678 (9 am – 10 pm)</li>
              <li className="flex items-center gap-3"><ChatIcon size={16} className="text-[#e7aab0]" /> WhatsApp +880 1700-000000</li>
              <li className="flex items-center gap-3"><MailIcon size={16} className="text-[#e7aab0]" /> hello@lumiere.example</li>
              <li className="flex items-center gap-3"><PinIcon size={16} className="text-[#e7aab0]" /> Studio: Road 11, Banani, Dhaka</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#e7aab0]">{column.title}</p>
                <ul className="mt-4 space-y-2.5 text-sm text-[#cfbdb5]">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={href} className="link-grow hover:text-white">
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
            <p className="display-font text-2xl font-semibold">A little beauty, in your inbox.</p>
            <p className="mt-2 text-sm text-[#cfbdb5]">Seasonal arrivals, care tips and early access to Valentine&apos;s and Eid collections.</p>
            <NewsletterForm tone="dark" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#e7aab0]">We accept</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {payments.map((method) => (
                <li key={method} className="rounded border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-[#f9eee8]">
                  {method}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-xs text-[#a9958e] sm:flex-row">
          <p>© 2026 Lumiere Flowers. A VibeFlow demo storefront. No real orders or payments.</p>
          <p>Prices in BDT, VAT included.</p>
        </div>
      </div>
    </footer>
  );
}
