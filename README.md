# Phool Ghor

An online florist in Dhaka: same-day flower delivery, bouquets and plants. Flowers only: no cakes.
Shop data, orders, coupons and customer accounts live in **Firebase** (Firestore + Authentication,
free Spark plan, project `phoolghor-35d77`, database in `asia-south1`). No online payment is taken
yet: bKash, Nagad and card are recorded as the chosen method only.

Built with Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19, Tailwind CSS 4 and Firebase.

## Run it

Create `.env.local` (see `.env.example`): the public web config and the Admin SDK service account
(base64 of the JSON from Firebase console → Project settings → Service accounts).

```bash
npm install
node scripts/seed.mjs          # once: admin account + WELCOME10 welcome coupon
node scripts/deploy-firestore.mjs   # publish firestore.rules (the orders index is created in the console)
npx next dev -p 3101   # http://localhost:3101
npm run lint
npm run build
```

Don't run `next build` while the dev server is running. Both write to `.next/`, and the dev page
starts reloading in a loop. Stop the dev server first, or restart it after the build.

## Routes

| Route | What it does |
|---|---|
| `/` | Home: hero, occasions, best sellers, celebration flowers, same-day picks, how it works, reviews, delivery areas, reminders |
| `/shop` | Catalogue with filters (type, occasion, colour, price, same-day), sort and search. Filters live in the URL (`?q=roses&type=roses`) |
| `/occasions/[slug]` | Occasion landing pages (birthday, anniversary, love, …), statically generated |
| `/product/[slug]` | Product page: size, delivery date + time slot, free card message, add-ons, reviews |
| `/cart` | Full basket |
| `/checkout` | 4 steps: delivery & recipient → your details → payment (bKash / Nagad / card / COD) → review |
| `/order?id=PG-…` | Confirmation and tracking timeline |
| `/track` | Order lookup by order number + sender's or recipient's mobile |
| `/account` | Optional Google sign-in. Orders (reorder), my coupons, wishlist, saved addresses, occasion reminders |
| `/delivery`, `/care`, `/faq`, `/contact`, `/about` | Info pages |
| `/admin` | Admin panel: overview, orders, products, sections & payments, delivery & add-ons, store content (see below) |

## Admin panel

Open `/admin` and sign in with the admin email and password (Firebase email/password sign-in; the
account carries an `admin` custom claim). `node scripts/seed.mjs` creates it from `ADMIN_SEED_EMAIL`
and writes the generated password to `admin-credentials.local.txt` (gitignored).
`node scripts/seed.mjs --reset-password` sets a new one; "Forgot password?" on the sign-in page emails a reset link.

| Page | What you can do |
|---|---|
| Overview | Today's orders and sales, open orders, orders by status, best sellers, sold-out and hidden products |
| Orders | Search and filter orders, open one to see the items, card message and address, and move it through Placed → Arranging → Out for delivery → Delivered. The customer's `/order` and `/track` pages follow along |
| Products | Add, edit, hide or mark sold out. You can change names, sizes and prices, photos (from the library or uploaded), occasions, colours, badges, star rating, number of ratings and best-seller rank. Products you added can be deleted |
| Coupons | Codes customers type at checkout: percent (with optional cap) or taka off, whole basket / product types / chosen products, minimum spend, start and end dates, uses per account and in total, "signed-in customers only", "show in My coupons", and one "welcome gift" coupon every new account gets once |
| Offers | Put products on sale: a percentage or taka amount off, for all products, product types or chosen products, with optional start and end dates and an on/off switch. The shop shows the sale price, the old price crossed out, "Save ৳…" and a tag on the product photo. The basket and checkout show the savings. A demo "Rose week" offer (20% off roses) is included |
| Sections & payments | Switch **Plants** on or off, along with its menu item, products and filter. Also show or hide occasions, and turn payment methods on or off |
| Delivery & add-ons | Same-day cut-off, notice time, free-delivery threshold, zones (areas, fee, cash on delivery) and time slots, plus add-on names, prices and on/off |
| Store content | Logo upload, announcement bar, home hero (text, photo, buttons), occasion names, intros and photos, footer text and contact details |
| Home page | Every home-page heading and text block: promise strip, section headings, the celebration flowers panel (text and photo), how it works steps, reviews heading and rating, delivery text and reminder banner |
| Product page | Text shown on every product page: the size tag, message placeholder and quick message ideas, trust badges, seasonal note, flower and plant care, and extra delivery text. Fees in the delivery section are written from the delivery settings |
| Reviews | Add, edit, hide or delete customer reviews. They appear on product pages and in the home-page reviews strip |
| Info pages | Our story (text, photo, numbers), Help & FAQ (question groups) and the Care guide (tips and plant cards) |

"Reset shop settings…" in the sidebar puts every setting back to the original values (orders and coupons are kept).

## How the data flows

- **Shop data** (products, offers, content, delivery…) is one document, `shop/data`. The server reads it
  in a `"use cache"` function tagged `shop` (`src/lib/shop-data.server.ts`), so visitors cost no
  database reads. Admin saves go to `PUT /api/admin/shop`, which checks the admin claim, writes the
  document and revalidates the tag. Firestore documents are capped at 1 MiB, so uploaded photos
  (stored as data URLs) should stay few and small.
- **Orders** are created only by `POST /api/orders`. The server re-prices the basket from its own copy
  of the shop data, checks the delivery slot, and uses the coupon inside a transaction.
  Guests read their order back with a secret `trackKey`, or on `/track` with order number + phone.
- **Coupons** are in `coupons/{CODE}`; only the admin and the server can read them. Per-account use is
  counted in `users/{uid}/couponUses/{CODE}`.
- **Customers** (optional Google sign-in) have `users/{uid}`: saved addresses, wishlist, reminders and
  the welcome coupon. Without signing in, wishlist and reminders stay in the browser.
- **Security rules** are in `firestore.rules`.

## Rules worth knowing

- **Same-day cut-off** defaults to 2 pm Dhaka time, and slots need 3 hours' notice. Both can be changed in the admin; the defaults are in `defaultDelivery` in `src/lib/delivery.ts`.
- **Delivery fees**: central Dhaka ৳150, outer areas ৳300. Free in Dhaka city over ৳5,000. Midnight slot +৳300.
  Cash on delivery is only offered in central areas.
- **Phone validation** accepts Bangladeshi mobiles (`01[3-9]` + 8 digits, with or without `+880`).
- **Order status** is set by the admin; the customer's order page checks for updates every minute.
- **Coupons** come off the item total after offers; delivery is never discounted. One coupon per order.

## Placeholder content

The phone numbers, WhatsApp number, email and studio address in the footer and contact page are
placeholders. The headline stats (rating, review and delivery counts) and the reviews are
illustrative. Replace them before using this for a real shop.

## Code map

- `src/lib/catalog.ts`: products, occasions, types, colours, search
- `src/lib/delivery.ts`: zones, slots, cut-off, Dhaka-time date helpers
- `src/lib/addons.ts`: add-ons and `formatPrice`
- `src/lib/shop-model.ts`: shop data types, defaults and helpers (shared by browser and server); `src/lib/shop-data.ts` is the browser store, `src/lib/shop-data.server.ts` the cached server read
- `src/lib/order-model.ts`, `src/lib/coupons.ts`: order pricing and coupon rules (shared by checkout and the order API)
- `src/lib/orders.server.ts`, `src/app/api/`: order, coupon, account and admin APIs
- `src/lib/firebase/`: Firebase client, Admin SDK and token checks; `src/lib/auth.tsx`: sign-in and the customer profile
- `src/app/admin/`: the admin panel
- `src/lib/store.ts`, `src/lib/shop-state.ts`: browser stores (basket, wishlist, delivery choice, a copy of orders placed here, reminders, toasts)
- `src/components/`: header (mega menu, search), footer, basket drawer, dialogs, product card, delivery picker, motion helpers
- `src/app/(shop)/`: storefront pages sharing one header and footer layout
- `src/app/globals.css`: design tokens (light and dark), keyframes, and the reduced-motion rules

## Photos

Product photos are CC0 / public domain, from the WordPress Photo Directory via Openverse.
The sources are listed in [`public/products/CREDITS.md`](public/products/CREDITS.md).
