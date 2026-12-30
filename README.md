# Phool Ghor

An online florist in Dhaka: same-day flower delivery, bouquets and plants. Flowers only: no cakes.
Shop data, orders, coupons and customer accounts live in **Firebase** (Firestore + Authentication,
free Spark plan, project `phoolghor-35d77`, database in `asia-south1`). No online payment is taken
yet: customers pay by bKash Send Money (checked by hand) or cash on delivery.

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
| `/checkout` | 2 steps: delivery details → payment (bKash Send Money or cash on delivery) and confirm |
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
| Open / close shop | Close the whole website to customers with one switch, and write what they read while it's closed (heading, message, when you open again). See "Closing the shop" below |
| Orders | Search and filter orders, open one to see the items, card message and address, and move it through Placed → Arranging → Out for delivery → Delivered. The customer's `/order` and `/track` pages follow along. Each order shows a private **Buy from** list (items grouped by the shop you buy them from, with the shop's phone), and you can search orders by shop |
| Orders → Add order | Type in an order that came by phone, WhatsApp, Facebook, Instagram or in person: products from the shop and/or custom items at any price. See "Orders added by hand" below |
| Products | Add, edit, hide or mark sold out. You can change names, sizes and prices, photos (from the library or uploaded), occasions, colours, badges, star rating, number of ratings and best-seller rank. Products you added can be deleted. Each product has a private **Bought from** box (shop name, phone, note); it's required for new products, and the list can be filtered by shop or "Shop not set" |
| Coupons | Codes customers type at checkout: percent (with optional cap) or taka off, whole basket / product types / chosen products, minimum spend, start and end dates, uses per account and in total, "signed-in customers only", "show in My coupons", and one "welcome gift" coupon every new account gets once |
| Offers | Put products on sale: a percentage or taka amount off, for all products, product types or chosen products, with optional start and end dates and an on/off switch. The shop shows the sale price, the old price crossed out, "Save ৳…" and a tag on the product photo. The basket and checkout show the savings. A demo "Rose week" offer (20% off roses) is included |
| Sections & payments | Switch **Plants** on or off, along with its menu item, products and filter. Also show or hide occasions, and turn payment methods on or off |
| Delivery & add-ons | Same-day cut-off, notice time, free-delivery threshold, zones (areas, fee, cash on delivery) and time slots, plus add-on names, prices and on/off |
| Store content | Logo upload, announcement bar, home hero (text, photo, buttons), occasion names, intros and photos, footer text and contact details |
| Home page | Every home-page heading and text block: promise strip, section headings, the celebration flowers panel (text and photo), how it works steps, reviews heading and rating, delivery text and reminder banner |
| Product page | Text shown on every product page: the size tag, message placeholder and quick message ideas, trust badges, seasonal note, flower and plant care, and extra delivery text. Fees in the delivery section are written from the delivery settings |
| Reviews | Add, edit, hide or delete customer reviews. They appear on product pages and in the home-page reviews strip |
| Team | Owner only. Add people with their own sign-in as **Admin** (the whole shop) or **Staff** (orders and customer messages), change their role, make a new password link, or remove them |
| Info pages | Our story (text, photo, numbers), Help & FAQ (question groups) and the Care guide (tips and plant cards) |

**Reselling: where products are bought.** The shop name for each product is kept in Firestore
`private/sourcing`, and a copy is saved with every order in `orderSources/{orderId}` when the order
is placed (so later changes to a product's shop don't rewrite old orders). Both are readable only by
the admin and written only through `/api/admin/sourcing` and the order API, so customers never see
them: they are not in the public `shop/data` document or the order document.

"Reset shop settings…" in the sidebar puts every setting back to the original values (orders and coupons are kept, and a closed shop stays closed).

### Orders added by hand

Admin → Orders → **Add order** (everyone on the team). The order joins the same list as website orders,
is sent to Telegram, counts in the sales figures, and the customer can follow it on `/track`.

- Prices, delivery charge, discount, area and time are what the team agreed with the customer, so sold-out or
  hidden products, past dates, any area and the time after the same-day cut-off are allowed, also while the shop is closed.
- Money already received is saved as an advance (`advance`) or paid in full; the order shows what is still to pay.
  A TrxID is optional and can't be used again, here or on the website.
- The private note, the shop a custom item is bought from and who added the order are in `orderSources/{id}` (team only).
- **Send details to customer** on the order opens WhatsApp with the order number and tracking link typed in.
- **Edit order** on the order opens the same form (`/admin/orders/edit?id=PG-…`). The number, status and tracking stay the same,
  prices stay as agreed, and the Telegram message is updated. A save is refused if someone else changed the order meanwhile (`revision`).
- An admin or the owner can delete an order added by hand; website orders can't be edited or deleted.

Code: `src/app/admin/orders/order-form.tsx`, `POST /api/admin/orders`, `PUT /api/admin/orders/[id]`, `src/lib/manual-orders.server.ts`. These orders carry `channel`.

### Closing the shop

Admin → **Open / close shop** (admins and the owner). While the shop is closed:

- every customer page, including basket, checkout, order and tracking pages, shows the closed page with the
  shop's contact details from Store content; `/admin` keeps working;
- `POST /api/orders` refuses new orders, so a page left open can't order either. Open pages also check
  `/api/shop/status` (a cached file, no database reads) when the visitor changes page or comes back to
  the tab, and switch over by themselves. The checkout is left alone, so nobody loses a half-typed payment;
- signed-in team members still see the shop, with a "closed" bar on top, but can't place orders.

The setting is `closure` in `shop/data`; the gate is `src/components/shop-gate.tsx`. "Opens again" is only
text: open the shop with the switch.

### Team roles

| Role | Can do | Where it is stored |
|---|---|---|
| Owner | Everything, including the team | `admin` custom claim (`scripts/seed.mjs`) |
| Admin | Everything except the team | `admins/{uid}.role = "admin"` |
| Staff | Orders (status, payment, where to buy) and customer messages | `admins/{uid}.role = "staff"` |

Adding someone gives the owner a one-time link to send them; they choose their own password with it.
`requireStaff` / `requireAdmin` / `requireOwner` in `src/lib/firebase/server-auth.ts` and
`firestore.rules` read the role on every request, so removing someone works at once. After changing
`firestore.rules`, publish them with `node scripts/deploy-firestore.mjs`.

## How the data flows

- **Shop data** (products, offers, content, delivery…) is one document, `shop/data`. The server reads it
  in a `"use cache"` function tagged `shop` (`src/lib/shop-data.server.ts`), so visitors cost no
  database reads. Admin saves go to `PUT /api/admin/shop`, which checks the admin claim, writes the
  document and revalidates the tag. Firestore documents are capped at 1 MiB, so uploaded photos
  (stored as data URLs) should stay few and small.
- **Orders** are created only by `POST /api/orders` (customers) and `POST /api/admin/orders` (the team). The server re-prices the basket from its own copy
  of the shop data, checks the delivery slot, and uses the coupon inside a transaction.
  Guests read their order back with a secret `trackKey`, or on `/track` with order number + phone.
- **Coupons** are in `coupons/{CODE}`; only the admin and the server can read them. Per-account use is
  counted in `users/{uid}/couponUses/{CODE}`.
- **Customers** (optional Google sign-in) have `users/{uid}`: saved addresses, wishlist, reminders and
  the welcome coupon. Without signing in, wishlist and reminders stay in the browser.
- **Customer profiles** are saved through `PUT /api/account/profile` (checked with Zod); browsers can
  only read `users/{uid}`.
- **Admin changes** (shop data, order status and payment, coupons) all go through `/api/admin/*`, which
  check the role, the session age (7 days) and, with `ADMIN_REQUIRE_MFA=true`, the
  authenticator-app sign-in. Each change is written to `auditLog`, shown under Admin → Security & activity.
- **Security rules** are in `firestore.rules`: browsers can't write anything; every write goes
  through the server. Nothing can be read without signing in, and the team's access ends 7 days after signing in.

## Security

What protects the shop, and the switches that turn each part on. Everything marked *optional* is
off until its environment variables are set (see `.env.example`).

| Protection | Where |
|---|---|
| Firebase ID tokens (JWT) verified on the server with `jose` (signature, issuer, audience) | `src/lib/firebase/server-auth.ts` |
| Every API input checked with Zod schemas (orders, coupons, profile, admin shop data incl. photo sources) | `src/lib/validation.ts` |
| Rate limits per IP: sensitive routes share theirs across servers via Firestore; busy read routes count in memory, so they can't use up the daily database quota | `src/lib/security/rate-limit.ts`, `guard.ts` |
| Cross-site POSTs refused (Origin check) | `src/lib/security/guard.ts` |
| Order numbers are 8 random characters (`PG-AB12CD34`); `/track` answers with status only | `src/lib/orders.server.ts`, `publicOrderView` |
| Coupons for signed-in customers need a Google account; welcome coupon: first order only, once per phone number (sender and recipient) | `couponCheck` in `src/lib/orders.server.ts` |
| Security headers: CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy | `next.config.ts` |
| Admin activity log | `auditLog`, Admin → Security & activity |
| Admin 2-step sign-in (authenticator app) | Admin → Security & activity; enforce with `ADMIN_REQUIRE_MFA=true` |
| *Optional:* Cloudflare Turnstile bot check at checkout | `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` |
| *Optional:* Firebase App Check (reCAPTCHA Enterprise) | `NEXT_PUBLIC_APP_CHECK_SITE_KEY`, then `FIREBASE_APP_CHECK_ENFORCE=true` |
| *Optional:* online payments through SSLCommerz, confirmed server-side with its validation API | `SSLCOMMERZ_*`, `src/lib/payments.server.ts` |
| *Optional:* Sentry error monitoring (no personal data sent) | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` |
| *Optional:* Telegram order alerts; webhook calls must carry the secret header, buttons limited to listed Telegram user ids | `TELEGRAM_*`, `src/lib/telegram/` |

**Payments.** Without SSLCommerz keys the checkout offers cash on delivery only. With them, bKash,
Nagad and card orders are saved as "Awaiting payment", the customer pays on SSLCommerz, and the order
turns "Paid" only after the server confirms it with SSLCommerz (the return page and the IPN both
check). Unpaid orders show "Pay now" on the order page, and a red "Not paid" note plus "Mark as paid"
(for a transfer you checked by hand) in the admin. Don't send out an online order until it says Paid.

### One-time setup checklist

1. `node scripts/deploy-firestore.mjs` publishes the rules and indexes, and tries to set the TTL policy
   that clears old rate-limit counters (it needs Firestore admin rights; if it can't, the daily
   `/api/cron/cleanup` job does the same — set `CRON_SECRET` on Vercel, Production, any random 32+ characters).
2. In the Firebase console, upgrade to **Authentication with Identity Platform** (Authentication →
   Settings), then run `node scripts/enable-admin-security.mjs` to switch on authenticator-app
   sign-in and email enumeration protection. Sign in to `/admin`, open **Security & activity**, set up
   the authenticator app, then set `ADMIN_REQUIRE_MFA=true` on Vercel, change
   `mfaRequired()` to `true` in `firestore.rules` and publish the rules (so reading orders needs it too).
   Do this only once everyone on the team has set up their app.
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

## Deploying

Merging to `master` deploys to phoolghor.store: the Vercel project `phool-ghor` is linked to this repo,
and every other branch gets a preview. After changing `firestore.rules`, publish them separately with
`node scripts/deploy-firestore.mjs`.

## Telegram order alerts (optional)

Each new order is sent to you on Telegram by the bot **@phoolghor_orders_bot**, with buttons for the
next step (**Start arranging → Out for delivery → Delivered**) and, for a bKash/Nagad order waiting to
be checked, **Mark paid / Not received**. Pressing a button updates the order (the customer's tracking
page follows) and is written to the admin activity log. Changes made in the admin panel, or by the
payment gateway, edit the same message. Off until the variables below are set; a Telegram problem never
stops an order.

| Variable | What |
|---|---|
| `TELEGRAM_BOT_TOKEN` | The token @BotFather gave when the bot was made (secret; `/token` in @BotFather shows it again) |
| `TELEGRAM_CHAT_ID` | Where orders go: your own Telegram user id (private chat with the bot), or a private group's id (negative) |
| `TELEGRAM_ADMIN_IDS` | Telegram user id(s), comma-separated: only they can press the buttons |
| `TELEGRAM_WEBHOOK_SECRET` | Random string Telegram sends back with every call (`node scripts/telegram-setup.mjs secret`) |

Setup:
1. Open the bot in Telegram and press **Start** (a bot can only message people who started it).
2. Put the four variables in `.env.local`, then `node scripts/telegram-setup.mjs` checks the token and
   sends a test message. (`... chats` lists chat ids if you want a group instead.)
3. Add them on Vercel (Production + Preview; token and secret as Sensitive) and deploy.
4. `node scripts/telegram-setup.mjs webhook` points the bot at `https://phoolghor.store/api/telegram/webhook`.
   Writing `/start` to the bot then answers "orders will appear in this chat".

Code: `src/lib/telegram/` (message, Bot API calls, notifier), `src/app/api/telegram/webhook/route.ts`.
Message ids are kept in `telegramMessages/{orderId}` (server only).

## Search engines (SEO)

- `src/lib/seo.ts` writes every page's title, description, canonical link and structured data from the live
  shop data, so prices, payment methods and flower types in search results follow the admin.
- `/shop` and the occasion pages put the full, unfiltered catalogue in their HTML; filters apply in the browser.
  Filtered addresses (`?type=…`) name `/shop` as the canonical page.
- An occasion switched off in the admin is `noindex` and left out of the sitemap; switching it on puts it back.
- Star ratings go into structured data only for products with ratings. Enter real ones only: Google penalises made-up ratings.
- `public/images/share-cover.jpg` (1200×630) is the picture for shared links; product links use the product's photo.
- Google Search Console: set `GOOGLE_SITE_VERIFICATION` on Vercel (Production), redeploy, verify, then submit `/sitemap.xml`.

## Visitor numbers

Vercel → project `phool-ghor` → **Analytics** counts shop visits (`src/components/visitor-analytics.tsx`). It must be
enabled there once. No cookies, and the admin pages don't load it.

- The path customers take is visible as page counts: `/product/…` → `/checkout` → `/order` (an order was placed).
- Everything after `?` is removed before sending, because order links carry the order number. Only `utm_…` tags stay.
- A browser that has signed in to the admin is not counted (`src/lib/team-device.ts`).

## Rules worth knowing

- **Same-day cut-off** defaults to 2 pm Dhaka time, and slots need 3 hours' notice. Both can be changed in the admin; the defaults are in `defaultDelivery` in `src/lib/delivery.ts`.
- **Delivery fees**: central Dhaka ৳150, outer areas ৳300. Free in Dhaka city over ৳5,000. Midnight slot +৳300.
  Cash on delivery is only offered in central areas.
- **Phone validation** accepts Bangladeshi mobiles (`01[3-9]` + 8 digits, with or without `+880`).
- **Order status** is set by the admin; the customer's order page checks for updates every minute.
- **Coupons** come off the item total after offers; delivery is never discounted. One coupon per order.

## Built-in content

A new shop, or one reset in the admin, starts with the text in `src/lib/site-content.ts` and the
starter products in `src/lib/catalog.ts`. Contact details, reviews and headline figures start empty:
fill them in from the admin with real ones. Payments start as bKash (Send Money) and cash on delivery.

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
