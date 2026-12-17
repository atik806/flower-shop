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
| Orders | Search and filter orders, open one to see the items, card message and address, and move it through Placed → Arranging → Out for delivery → Delivered. The customer's `/order` and `/track` pages follow along. Each order shows a private **Buy from** list (items grouped by the shop you buy them from, with the shop's phone), and you can search orders by shop |
| Products | Add, edit, hide or mark sold out. You can change names, sizes and prices, photos (from the library or uploaded), occasions, colours, badges, star rating, number of ratings and best-seller rank. Products you added can be deleted. Each product has a private **Bought from** box (shop name, phone, note); it's required for new products, and the list can be filtered by shop or "Shop not set" |
| Coupons | Codes customers type at checkout: percent (with optional cap) or taka off, whole basket / product types / chosen products, minimum spend, start and end dates, uses per account and in total, "signed-in customers only", "show in My coupons", and one "welcome gift" coupon every new account gets once |
| Offers | Put products on sale: a percentage or taka amount off, for all products, product types or chosen products, with optional start and end dates and an on/off switch. The shop shows the sale price, the old price crossed out, "Save ৳…" and a tag on the product photo. The basket and checkout show the savings. A demo "Rose week" offer (20% off roses) is included |
| Sections & payments | Switch **Plants** on or off, along with its menu item, products and filter. Also show or hide occasions, and turn payment methods on or off |
| Delivery & add-ons | Same-day cut-off, notice time, free-delivery threshold, zones (areas, fee, cash on delivery) and time slots, plus add-on names, prices and on/off |
| Store content | Logo upload, announcement bar, home hero (text, photo, buttons), occasion names, intros and photos, footer text and contact details |
| Home page | Every home-page heading and text block: promise strip, section headings, the celebration flowers panel (text and photo), how it works steps, reviews heading and rating, delivery text and reminder banner |
| Product page | Text shown on every product page: the size tag, message placeholder and quick message ideas, trust badges, seasonal note, flower and plant care, and extra delivery text. Fees in the delivery section are written from the delivery settings |
| Reviews | Add, edit, hide or delete customer reviews. They appear on product pages and in the home-page reviews strip |
| Info pages | Our story (text, photo, numbers), Help & FAQ (question groups) and the Care guide (tips and plant cards) |

**Reselling: where products are bought.** The shop name for each product is kept in Firestore
`private/sourcing`, and a copy is saved with every order in `orderSources/{orderId}` when the order
is placed (so later changes to a product's shop don't rewrite old orders). Both are readable only by
the admin and written only through `/api/admin/sourcing` and the order API, so customers never see
them: they are not in the public `shop/data` document or the order document.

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
- **Customer profiles** are saved through `PUT /api/account/profile` (checked with Zod); browsers can
  only read `users/{uid}`.
- **Admin changes** (shop data, order status and payment, coupons) all go through `/api/admin/*`, which
  check the admin claim, the session age (7 days) and, with `ADMIN_REQUIRE_MFA=true`, the
  authenticator-app sign-in. Each change is written to `auditLog`, shown under Admin → Security & activity.
- **Security rules** are in `firestore.rules`: browsers can't write anything; every write goes
  through the server.

## Security

What protects the shop, and the switches that turn each part on. Everything marked *optional* is
off until its environment variables are set (see `.env.example`).

| Protection | Where |
|---|---|
| Firebase ID tokens (JWT) verified on the server with `jose` (signature, issuer, audience) | `src/lib/firebase/server-auth.ts` |
| Every API input checked with Zod schemas (orders, coupons, profile, admin shop data incl. photo sources) | `src/lib/validation.ts` |
| Rate limits per IP (and per phone for order tracking), shared across servers via Firestore | `src/lib/security/rate-limit.ts`, `guard.ts` |
| Cross-site POSTs refused (Origin check) | `src/lib/security/guard.ts` |
| Order numbers are 8 random characters (`PG-AB12CD34`); `/track` answers with status only | `src/lib/orders.server.ts`, `publicOrderView` |
| Welcome coupon: first order only, once per phone number (sender and recipient) | `couponCheck` in `src/lib/orders.server.ts` |
| Security headers: CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy | `next.config.ts` |
| Admin activity log | `auditLog`, Admin → Security & activity |
| Admin 2-step sign-in (authenticator app) | Admin → Security & activity; enforce with `ADMIN_REQUIRE_MFA=true` |
| *Optional:* Cloudflare Turnstile bot check at checkout | `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` |
| *Optional:* Firebase App Check (reCAPTCHA Enterprise) | `NEXT_PUBLIC_APP_CHECK_SITE_KEY`, then `FIREBASE_APP_CHECK_ENFORCE=true` |
| *Optional:* online payments through SSLCommerz, confirmed server-side with its validation API | `SSLCOMMERZ_*`, `src/lib/payments.server.ts` |
| *Optional:* Sentry error monitoring (no personal data sent) | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` |
| *Optional:* Discord order alerts; button presses are Ed25519-signed by Discord and limited to listed user ids | `DISCORD_*`, `src/lib/discord/` |

**Payments.** Without SSLCommerz keys the checkout offers cash on delivery only. With them, bKash,
Nagad and card orders are saved as "Awaiting payment", the customer pays on SSLCommerz, and the order
turns "Paid" only after the server confirms it with SSLCommerz (the return page and the IPN both
check). Unpaid orders show "Pay now" on the order page, and a red "Not paid" note plus "Mark as paid"
(for a transfer you checked by hand) in the admin. Don't send out an online order until it says Paid.

### One-time setup checklist

1. `node scripts/deploy-firestore.mjs` publishes the rules and indexes, and sets the TTL policy that
   clears old rate-limit counters.
2. In the Firebase console, upgrade to **Authentication with Identity Platform** (Authentication →
   Settings), then run `node scripts/enable-admin-security.mjs` to switch on authenticator-app
   sign-in and email enumeration protection. Sign in to `/admin`, open **Security & activity**, set up
   the authenticator app, then set `ADMIN_REQUIRE_MFA=true` on Vercel.
3. **Authentication → Settings → Authorized domains**: keep only `phoolghor.store`, `localhost` and the
   Firebase domains. Remove old preview domains.
4. **Google Cloud console → APIs & Services → Credentials**: restrict the Browser API key to the
   `https://phoolghor.store/*` and `http://localhost:3101/*` referrers.
5. **App Check**: register the web app with reCAPTCHA Enterprise, set `NEXT_PUBLIC_APP_CHECK_SITE_KEY`,
   watch the App Check metrics until requests show as verified, then enforce it for Firestore and set
   `FIREBASE_APP_CHECK_ENFORCE=true`.
6. **Turnstile**: add a widget for `phoolghor.store` in Cloudflare and set its two keys.
7. **Vercel env**: put `FIREBASE_SERVICE_ACCOUNT` and the payment keys in **Production** only. If the
   service-account key was ever shared or pasted anywhere, create a new key and delete the old one.

## Discord order alerts (optional)

Each new order is posted as a card in a private Discord channel, with buttons for the next step
(**Start arranging → Out for delivery → Delivered**) and, for a bKash/Nagad order waiting to be
checked, **Mark paid / Not received**. Pressing a button updates the order (the customer's tracking page
follows) and is written to the admin activity log. Changes made in the admin panel, or by the payment
gateway, redraw the same card. Off until the variables below are set; a Discord problem never stops an order.

| Variable | What |
|---|---|
| `DISCORD_BOT_TOKEN` | Bot tab → Reset Token (secret) |
| `DISCORD_PUBLIC_KEY` | General Information → Public Key |
| `DISCORD_ORDERS_CHANNEL_ID` | Right-click the channel → Copy Channel ID (Developer Mode on) |
| `DISCORD_ADMIN_USER_IDS` | Your Discord user id(s), comma-separated: only they can press the buttons |

Setup:
1. <https://discord.com/developers/applications> → **New Application** ("Phool Ghor Orders") → **Bot** →
   Reset Token, copy it. Copy the **Public Key** from General Information.
2. **OAuth2 → URL Generator**: scope `bot`; permissions View Channels, Send Messages, Embed Links,
   Read Message History. Open the URL and add the bot to your server.
3. Make a **private** `#orders` channel (it shows customers' phones and addresses) and add the bot to it.
4. Put the four variables in `.env.local` and check with `node scripts/discord-test-post.mjs`.
5. Add them on Vercel (Production + Preview, token as Sensitive), redeploy, then set **Interactions
   Endpoint URL** (General Information) to `https://phoolghor.store/api/discord/interactions`. Discord
   tests the URL when you save, so the deploy with `DISCORD_PUBLIC_KEY` must be live first.

Code: `src/lib/discord/` (card, REST calls, signature check, notifier),
`src/app/api/discord/interactions/route.ts`. Card message ids are kept in `discordMessages/{orderId}` (server only).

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
