# Lumiere Flowers — demo storefront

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
| `/order?id=LM-…` | Confirmation and tracking timeline |
| `/track` | Order lookup by order number + sender's or recipient's mobile |
| `/account` | Orders (reorder), wishlist, saved addresses, occasion reminders |
| `/delivery`, `/care`, `/faq`, `/contact`, `/about` | Info pages |
| `/admin` | The original admin mock-up (unchanged) |

## Demo rules worth knowing

- **Same-day cut-off** is 2 pm Dhaka time, and slots need 3 hours' notice (`src/lib/delivery.ts`).
- **Delivery fees**: central Dhaka ৳150, outer areas ৳300. Free in Dhaka city over ৳5,000. Midnight slot +৳300.
  Cash on delivery is only offered in central areas.
- **Phone validation** accepts Bangladeshi mobiles (`01[3-9]` + 8 digits, with or without `+880`).
- **Order status** moves forward on its own for the demo: arranged after 2 min, out for delivery after
  6 min, delivered after 12 min.
- To reset everything, clear the site's `localStorage` (all keys start with `lumiere-`).

## Placeholder content

The phone numbers, WhatsApp number, email and studio address in the footer and contact page are
placeholders. The headline stats (rating, review and delivery counts) and the reviews are
illustrative. Replace them before using this for a real shop.

## Code map

- `src/lib/catalog.ts`: products, occasions, types, colours, search
- `src/lib/delivery.ts`: zones, slots, cut-off, Dhaka-time date helpers
- `src/lib/addons.ts`: add-ons and `formatPrice`
- `src/lib/store.ts`, `src/lib/shop-state.ts`: `localStorage`-backed stores (basket, wishlist, delivery choice, orders, reminders, toasts)
- `src/components/`: header (mega menu, search), footer, basket drawer, dialogs, product card, delivery picker, motion helpers
- `src/app/(shop)/`: storefront pages sharing one header and footer layout
- `src/app/globals.css`: design tokens (light and dark), keyframes, and the reduced-motion rules

## Photos

Product photos are CC0 / public domain, from the WordPress Photo Directory via Openverse.
The sources are listed in [`public/products/CREDITS.md`](public/products/CREDITS.md).
