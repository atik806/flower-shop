# Phool Ghor — demo storefront

A VibeFlow demo of an online florist in Dhaka: same-day flower delivery, flower + cake combos and plants.
It is **frontend-only**. Catalogue, basket, orders and reminders are mock data kept in the browser's
`localStorage`, and no real payment is taken. The data layer in `src/lib/` is shaped so an API can
replace it later.

Built with Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19 and Tailwind CSS 4.

## Run it

```bash
npm install
npx next dev -p 3101   # http://localhost:3101
npm run lint
npm run build
```

Don't run `next build` while the dev server is running. Both write to `.next/`, and the dev page
starts reloading in a loop. Stop the dev server first, or restart it after the build.

## Routes

| Route | What it does |
|---|---|
| `/` | Home: hero, occasions, best sellers, combos, same-day picks, how it works, reviews, delivery areas, reminders |
| `/shop` | Catalogue with filters (type, occasion, colour, price, same-day), sort and search. Filters live in the URL (`?q=roses&type=roses`) |
| `/occasions/[slug]` | Occasion landing pages (birthday, anniversary, love, …), statically generated |
| `/product/[slug]` | Product page: size, delivery date + time slot, free card message, add-ons, reviews |
| `/cart` | Full basket |
| `/checkout` | 4 steps: delivery & recipient → your details → payment (bKash / Nagad / card / COD) → review |
| `/order?id=PG-…` | Confirmation and tracking timeline |
| `/track` | Order lookup by order number + sender's or recipient's mobile |
| `/account` | Orders (reorder), wishlist, saved addresses, occasion reminders |
| `/delivery`, `/care`, `/faq`, `/contact`, `/about` | Info pages |
| `/admin` | Admin panel: overview, orders, products, sections & payments, delivery & add-ons, store content (see below) |

## Admin panel

Open `/admin` and enter the demo passcode **`phoolghor-admin`**. This lock is for demos only and is not real security.

| Page | What you can do |
|---|---|
| Overview | Today's orders and sales, open orders, orders by status, best sellers, sold-out and hidden products |
| Orders | Search and filter orders, open one to see the items, card message and address, and move it through Placed → Arranging → Out for delivery → Delivered. The customer's `/order` and `/track` pages follow along |
| Products | Add, edit, hide or mark sold out. You can change names, sizes and prices, photos (from the library or uploaded), occasions, colours, badges, star rating, number of ratings and best-seller rank. Products you added can be deleted |
| Offers | Put products on sale: a percentage or taka amount off, for all products, product types or chosen products, with optional start and end dates and an on/off switch. The shop shows the sale price, the old price crossed out, "Save ৳…" and a tag on the product photo. The basket and checkout show the savings. A demo "Rose week" offer (20% off roses) is included |
| Sections & payments | Switch **Cakes & gifts** and **Plants** on or off, along with their menu items, products, filters and gift extras. Also show or hide occasions, and turn payment methods on or off |
| Delivery & add-ons | Same-day cut-off, notice time, free-delivery threshold, zones (areas, fee, cash on delivery) and time slots, plus add-on names, prices and on/off |
| Store content | Logo upload, announcement bar, home hero (text, photo, buttons), occasion names, intros and photos, footer text and contact details |
| Home page | Every home-page heading and text block: promise strip, section headings, the flowers & cake panel (text and photo), how it works steps, reviews heading and rating, delivery text and reminder banner |
| Product page | Text shown on every product page: the size tag, message placeholder and quick message ideas, trust badges, seasonal note, flower and plant care, and extra delivery text. Fees in the delivery section are written from the delivery settings |
| Reviews | Add, edit, hide or delete customer reviews. They appear on product pages and in the home-page reviews strip |
| Info pages | Our story (text, photo, numbers), Help & FAQ (question groups) and the Care guide (tips and plant cards) |

"Reset demo data…" in the sidebar puts everything back to the original values.

**Demo storage.** Admin changes are saved in this browser's `localStorage` under the key `phoolghor-shop-data`. They show on the shop in the same browser, and other open tabs update live. Other visitors and devices don't see them yet. The admin lists orders placed in this browser plus 8 sample orders.

**Moving to a database.** Every read and write goes through `src/lib/shop-data.ts`. For orders, it's `ordersStore`, `demoOrdersStore` and `updateOrderStatus` in `src/lib/shop-state.ts`. Reimplement those (for example with Supabase and server actions) and replace the passcode with real sign-in. The pages don't need to change.

## Demo rules worth knowing

- **Same-day cut-off** defaults to 2 pm Dhaka time, and slots need 3 hours' notice. Both can be changed in the admin; the defaults are in `defaultDelivery` in `src/lib/delivery.ts`.
- **Delivery fees**: central Dhaka ৳150, outer areas ৳300. Free in Dhaka city over ৳5,000. Midnight slot +৳300.
  Cash on delivery is only offered in central areas.
- **Phone validation** accepts Bangladeshi mobiles (`01[3-9]` + 8 digits, with or without `+880`).
- **Order status** moves forward on its own for the demo (arranged after 2 min, out for delivery after
  6 min, delivered after 12 min) until the admin sets it by hand.
- To reset everything, clear the site's `localStorage` (all keys start with `phoolghor-`).

## Placeholder content

The phone numbers, WhatsApp number, email and studio address in the footer and contact page are
placeholders. The headline stats (rating, review and delivery counts) and the reviews are
illustrative. Replace them before using this for a real shop.

## Code map

- `src/lib/catalog.ts`: products, occasions, types, colours, search
- `src/lib/delivery.ts`: zones, slots, cut-off, Dhaka-time date helpers
- `src/lib/addons.ts`: add-ons and `formatPrice`
- `src/lib/shop-data.ts`: everything the admin controls (products, sections, delivery, add-ons, payments, content)
- `src/app/admin/`: the admin panel
- `src/lib/store.ts`, `src/lib/shop-state.ts`: `localStorage`-backed stores (basket, wishlist, delivery choice, orders, reminders, toasts)
- `src/components/`: header (mega menu, search), footer, basket drawer, dialogs, product card, delivery picker, motion helpers
- `src/app/(shop)/`: storefront pages sharing one header and footer layout
- `src/app/globals.css`: design tokens (light and dark), keyframes, and the reduced-motion rules

## Photos

Product photos are CC0 / public domain, from the WordPress Photo Directory via Openverse.
The sources are listed in [`public/products/CREDITS.md`](public/products/CREDITS.md).
