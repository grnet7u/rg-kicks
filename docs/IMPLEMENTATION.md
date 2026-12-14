# R&G kicks implementation plan

## Target and current status

**November 10, 2026 · Defense 1.** Demonstrate the store locally. The course baseline is user flow, wireframes, ERD, React routing, real Supabase Auth and RLS, and working catalog CRUD. Aim to show the complete purchase journey as a stretch goal. Start the Bonum access check immediately because it depends on a third party. Reserve the final rehearsal slot for the known-good flow.

**Defense 2.** Complete all requirements, demonstrate the sandbox payment with automatic webhook confirmation, and deploy the frontend on Vercel with the owner's HTTPS domain. Finish the admin statistics, deployment and handoff material.

**Status (2026-11-09).** Schema, RLS, the `product-images` bucket and an 8-product seed are in `supabase/migrations/` and `supabase/seed.sql`. They have been verified on the **local** Docker stack (`tests/rls.test.js`: visitor, customers A/B, admin). The site UI, hosted Supabase link and Bonum connection are pending. Check off an item only after exercising its acceptance checks. Keep any new blocker beside its phase.

## Architecture and boundaries

- React Router handles pages. Add `src/features/` only as slices land. Use one Supabase browser client in `src/lib/`. Keep data calls alongside their feature, reuse a small cart state provider and persist only variant IDs and quantities. Use one message dictionary per language and CSS tokens for theme colors and spacing.
- Supabase provides Auth, database access, image Storage and Edge Functions. The storefront queries published catalog data through RLS. Customers use their session to read their own orders. Shared money and inventory decisions live in transactional database code called by the checkout path.
- Use one browser-facing checkout Edge Function and a distinct Bonum webhook Edge Function. The first authenticates a user. The second verifies Bonum's signature. Separate the customer return page from the server webhook URL.

### Screens and role flow

| Role | Route | Flow |
| --- | --- | --- |
| Visitor | `/`, `/shop`, `/product/:slug`, `/cart` | Browse, live search, filter (sidebar), pick a size, add to cart, demo assistant |
| Visitor | `/sign-in`, `/sign-up`, `/reset-password` | Sign in, register, request reset and set a new password |
| Customer | `/account`, `/checkout`, `/orders`, `/orders/:id` | Profile dashboard, UB delivery details (demo addresses), payment window, order history with shoe pictures |
| Admin | `/admin`, `/admin/products`, `/admin/orders`, `/admin/customers`, `/admin/inventory` | Dashboard (paid revenue only), product CRUD + images, who bought what, customers, stock |

User flow

```mermaid
flowchart LR
    V([Visitor]) --> H[Home /] --> S[Shop /shop<br/>search · filters]
    S --> P[Product /product/:slug<br/>size · ratings · video]
    P --> C[Cart /cart]
    C -->|not signed in| SI[Sign in / Sign up]
    SI --> CO
    C -->|signed in| CO[Checkout /checkout<br/>UB address]
    CO -->|create_checkout| O[Order /orders/:id]
    O --> PW[Payment window<br/>QR · items · total]
    PW -.->|verified Bonum webhook<br/>planned| PAID([Paid])
    O --> A[Account /account<br/>dashboard]
    AD([Admin]) --> D[Dashboard /admin]
    D --> AP[Products] & AO[Orders] & AC[Customers] & AI[Inventory]
```

Desktop wireframe (shop)

```text
[ R&G kicks  Home  Shop  Admin ]  [ (search) Kobe models   ]  [globe MN] [moon] [user] [bag 2]
[ Men's Basketball Shoes (10)                         [ Hide Filters ] [ Sort By  v ] ]
[ Low Top            ]  [ chip x ] [ chip x ] Clear All
[ Mid Top            ]  [ Product ] [ Product ] [ Product ]
[ High Top           ]  [ Product ] [ Product ] [ Product ]
[ Gender (1)       v ]
[ Sale & Offers    v ]                    [ < 1 / 2 > ]
[ Color  o o o o   v ]
[ Shop by Price    v ]
[ Size  [40][41]   v ]
[ Shoe Height      v ]
[ Collections / Brand / Athletes ]                                              [ Chat ]
[ footer: about + (f) (ig) | Shop | Help | Info ]
```

Mobile wireframe (shop)

```text
[ R&G kicks          [globe] [moon] [user] [bag] ]
[ (search) Kobe models                         ]
[ Men's Basketball Shoes (10)                  ]
[ Filters (2) ]                     [ Sort  v ]
[ chip x ] [ chip x ] Clear All
[ Product card ]  [ Product card ]
[ Product card ]  [ Product card ]
                                        [ Chat ]
Filters drawer:  [ Filters            x ]
                 [ ...same sections...  ]
                 [ Clear All ][ Show Results (4) ]
```

Checkout and payment

```mermaid
sequenceDiagram
    actor U as Customer
    participant B as Browser (React)
    participant F as Edge Function checkout
    participant DB as Postgres (create_checkout)
    participant BN as Bonum sandbox
    U->>B: Place order (cart IDs + qty, UB address)
    B->>F: POST + user JWT + request key
    F->>F: Verify user, drop client prices
    F->>DB: create_checkout (service role)
    DB->>DB: Lock variants, check stock, deduct,<br/>save order + item snapshots + payment
    DB-->>F: order id, transaction ref, total
    F-->>B: orderId, totalMnt (paymentUrl: null for now)
    B->>U: Order page + payment window (demo QR)
    Note over F,BN: Planned once sandbox credentials arrive
    F-)BN: Create invoice (transaction ref, total)
    BN-)DB: Webhook (x-checksum-v2) → verify → mark payment + order paid
    B->>DB: Poll order status (5 s, 2 min) — paid only after webhook
```

## Data model

Generated from `supabase/migrations/` (7 migrations). PK = primary key, FK = foreign key, UK = unique.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has (trigger)"
    PROFILES ||--o{ ORDERS : places
    CATEGORIES ||--o{ PRODUCTS : groups
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_VARIANTS : "has sizes"
    PRODUCTS ||--o| PRODUCT_RATINGS : "rated by"
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : "sold as"
    ORDERS ||--o{ PAYMENTS : "paid by"

    AUTH_USERS {
        uuid id PK
        text email UK
        jsonb raw_app_meta_data "role = admin (server only)"
    }
    PROFILES {
        uuid id PK, FK "auth.users.id"
        text full_name "max 120"
        text phone "8-12 digits"
        timestamptz created_at
    }
    CATEGORIES {
        bigint id PK
        text slug UK
        text name_mn
        text name_en
    }
    PRODUCTS {
        bigint id PK
        bigint category_id FK
        text slug UK
        text name
        integer price_mnt "charged price, > 0"
        integer compare_at_mnt "was-price, > price"
        text status "draft | published | archived"
        text height "low | mid | high"
        text gender "men | women | unisex"
        text_array colors "fixed palette"
        text brand
        text athlete
        text description_mn
        text description_en
        text source_url "https, NikeTown"
        text review_video_url "YouTube only"
        text review_video_title
        text review_video_channel
        timestamptz created_at
    }
    PRODUCT_IMAGES {
        bigint id PK
        bigint product_id FK
        text storage_path "products/slug/file"
        text alt
        text credit
        integer position
    }
    PRODUCT_VARIANTS {
        bigint id PK
        bigint product_id FK
        text sku UK
        numeric size_eu "UK with product_id"
        integer stock ">= 0"
    }
    PRODUCT_RATINGS {
        bigint product_id PK, FK
        smallint traction "1-10"
        smallint cushion "1-10"
        smallint support "1-10"
        smallint aesthetics "1-10"
        smallint technology "1-10"
        text best_for_mn
        text best_for_en
        text source_label "demo until cited"
        text source_url
    }
    ORDERS {
        bigint id PK
        uuid user_id FK
        uuid request_key "UK with user_id"
        text request_fingerprint
        text payment_status "pending | paid | failed | expired"
        text fulfillment_status "unfulfilled ... delivered"
        integer subtotal_mnt
        integer delivery_fee_mnt "0 if subtotal > 300000"
        integer total_mnt "= subtotal + fee"
        text district "9 UB districts"
        text address
        text phone
        timestamptz created_at
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint variant_id FK "restrict delete"
        text product_name "snapshot"
        numeric size_eu "snapshot"
        integer quantity "> 0"
        integer unit_price_mnt "snapshot"
    }
    PAYMENTS {
        bigint id PK
        bigint order_id FK
        text transaction_ref UK
        text invoice_id UK
        text follow_up_url "https"
        integer amount_mnt
        text currency "MNT"
        text status "initiating | pending | paid | failed | expired"
    }
```

Server functions: `create_checkout()` (service role only, one transaction), `delivery_fee()`, `admin_customers()` (admin JWT only), `is_admin()`.

`order_items` links orders to many variants and variants to many orders. `product_images` stores Storage paths and attribution. Use FKs, unique slugs, unique SKU and product/size pairs, positive quantities, nonnegative stock and integer MNT amounts. Persist product name, size, quantity and price snapshots on order items. Save subtotal, delivery fee and total on orders. Use unique provider invoice IDs and unique attempt transaction references. Scope each checkout request key to its customer and reject reuse with changed cart or delivery details.

RLS and grants

| Data | Visitor | Customer | Admin |
| --- | --- | --- | --- |
| Published catalog, images, ratings | Read | Read | Read/write |
| Profile | None | Read/update safe own fields | Read; emails via `admin_customers()` |
| Orders, line items, payments | None | Read own only | Read all. Fulfillment changes through an authorized operation |

Use a server-owned admin claim (`app_metadata`) checked by policies and server code. Restrict owner-editable profile columns explicitly. Grant no direct client writes to orders, line items, payments or stock changes from checkout. Give privileged order transitions only to the server path. Restrict Storage writes to admins and validate declared MIME, size and permitted paths. Preserve purchased variants and order history when catalog items are archived. Use demo users with test-only addresses and phone data.

## Phase 0 · Confirm infrastructure and payment path

- [ ] Create or select a dedicated Supabase project and use a localhost frontend with it. Configure Auth Site URL and exact allowed return URLs for localhost and later Vercel. Prepare two customer test accounts and one admin via a trusted admin path. Initialize Supabase CLI config when actually using the CLI. Use migration files as the schema source of truth.
- [ ] Check the official Bonum sandbox authentication and invoice creation using the test terminal and keys from the official docs or an assigned sandbox merchant. Confirm a way to complete a test payment and how to register the hosted Supabase webhook URL. A link that opens or a status query alone cannot verify webhook delivery.
- [ ] Record findings early.

**Phase 0 progress (2026-11-09).** Supabase CLI 3.0.0 is a devDependency. `supabase/config.toml` sets Site URL `http://localhost:5180` and requires email confirmation. Local `supabase start` works. **Blocked on owner:** hosted Supabase project URL and publishable key, Vercel URL for redirects, and Bonum sandbox merchant credentials (terminal ID, app secret, checksum key) plus webhook registration contact. Bonum has not been contacted or verified yet. If Bonum access or registration is pending, continue with Phase 1 and later show a clearly labeled local signature fixture separately from any provider demo. Keep the pending state visible in the UI.

**Botxon (QPay) gateway (2026-11-30).** The teacher provided a Botxon Gateway (https://botxon.chat/gateway/docs) and gave permission to use it for payments instead of Bonum. Botxon documents only live `gw_live_` keys and no sandbox. Its webhook is sent once, with no retries, and its `GET /api/gateway/v1/invoices/{id}` is the source of truth.
- Server-only secrets `BOTXON_GATEWAY_URL`, `BOTXON_GATEWAY_KEY` and `BOTXON_WEBHOOK_SECRET` go in `supabase/functions/.env` (git-ignored) locally and in Edge Function secrets when hosted.
- `checkout` creates the invoice after the order transaction. `orderRef` is our `transaction_ref`, and only one request can move the payment from `initiating` to `pending`. It saves `invoice_id` and the https `shortUrl` as `follow_up_url`, which the QR then encodes.
- `botxon-webhook` has `verify_jwt = false`. It verifies `X-Botxon-Signature` (HMAC-SHA256 of the raw body, compared in constant time). It then re-reads the invoice from Botxon.
- `payment-status` is called by the owner from the order page. It asks Botxon on the server.
- Both paths call `mark_payment_paid()` (migration `20261130000000`, service_role only). It matches reference, amount and MNT, updates payment and order together, and returns `already_paid` on repeats.
- Deviation from the Bonum rule "only the webhook marks paid": because Botxon's webhook is one-shot, a server-side GET with our secret key also counts as verification. The browser never supplies a status.
- `tests/botxon.test.js` is a **local signed fixture**, not a Botxon-delivered webhook.
- **Verified locally (2026-11-30):** the migration applied with `supabase migration up`. `npm.cmd test` passed 57/57, including the `mark_payment_paid` role, amount and repeat cases and the checkout HTTP test without a key. A scratch script ran against a **mock Botxon server** (not the real gateway) with fake keys. It confirmed: one invoice per order and the same invoice on retry, with the server total sent; webhook 401 for a missing or wrong signature; a signed webhook does not mark paid while Botxon says pending; payment-status returns 404 for another user, 401 for a visitor and pending for the owner; polling then marks paid, and a late webhook returns `already_paid`. Test data was removed and stock restored.
- **Hosted (2026-11-30):** Supabase project `rg-kicks` (ref `ipgmvwxcumrqxymcyiyi`, Tokyo). `db push --remote --include-seed` applied all 8 migrations and the catalog seed. The Botxon secrets are set, and checkout, payment-status and botxon-webhook are deployed. Smoke test: the webhook answers 401 for an unsigned or wrong signature (from our handler, so JWT checking is off). checkout and payment-status answer 401 without a session.
- **QR fix (2026-11-30):** migration `20261130010000_payment_qr.sql` adds `payments.qr_text` and `bank_links`. The QR now encodes Botxon `qrText`, which bank apps scan, and falls back to `shortUrl` for older invoices. On phones (below `md`) bank-app deeplinks show up as buttons. `safeBankLinks` drops `javascript:`/`data:`-type links and non-https logos (`tests/cart.test.js`). Auto-refresh runs for 7 minutes (`POLL_LIMIT` 84). Checked against the mock Botxon and deployed to hosted.
- **Vercel (2026-11-30):** project `rg-kicks` (team `anarbayan`) is linked to `grnet7u/rg-kicks` and deploys `main` to production at https://rg-kicks.vercel.app (also rg-kicks-anarbayan.vercel.app). Vercel Authentication covers previews only. Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set there (plain, public). `vercel.json` rewrites every path to `index.html` for React Router.
- **Social sign-in (2026-11-30):** sign-in and sign-up pages show Continue with Google / Facebook (Apple dropped by the owner) (`src/features/auth/SocialSignIn.jsx`, `signInWithProvider` in `api.js`). The button first reads the public `/auth/v1/settings`; a provider that is off shows a message instead of redirecting. **Gap: both are off on the hosted project.** To switch one on: create the OAuth app (Google Cloud Console → OAuth client "Web"; Meta for Developers → Facebook Login app), set its redirect URI to `https://ipgmvwxcumrqxymcyiyi.supabase.co/auth/v1/callback`, paste the client ID/secret in Supabase → Authentication → Providers, and add `https://rg-kicks.vercel.app/**` (and `http://localhost:5199/**` for local tests) to Authentication → URL Configuration → Redirect URLs. New social users get a profile row from the existing `handle_new_user` trigger and no admin role.
- **Hosted grants fix (2026-11-30):** the hosted project does not auto-grant new tables to API roles, so even `service_role` had no SELECT and the catalog showed "permission denied". Migration `20261130020000_explicit_api_grants.sql` revokes everything from anon/authenticated and then grants least privilege: catalog read for all; catalog writes for authenticated (RLS admin-only); own orders/payments/profiles read; profile update limited to `full_name` and `phone`; full access for `service_role`. Visitors now get `42501` on orders instead of zero rows (`tests/rls.test.js` updated, 58/58). On hosted: 10 products readable, visitor writes denied.
- **Demo QPay item (2026-11-30, hosted only):** `kobe-1-protro-undftd-black-friday` costs 1,000₮ (was 399,000₮), sizes EU 40–45 × 3. It is not delivered. Migration `20261130030000_delivery_exempt.sql` adds `products.delivery_exempt`. When every line in an order is exempt, `create_checkout` charges no fee, and `summarizeCart` shows the same. A mixed cart uses the normal rule. The address form is still required. Archive the item after the payment test.
- **Not verified yet:** no real Botxon invoice, payment or webhook delivery. Payment window with real bank links not seen in a browser. Webhook URL not yet registered with Botxon. Frontend still points at the local stack. Not checked in a browser. The webhook URL is not registered with Botxon. "Pay now" on orders created before the keys were set still shows the demo QR, because their invoice is never created. If an invoice response is lost, a retry can open a second invoice. Either invoice settles the order by `orderRef` and amount.

## Phase 1 · Real Defense 1 core

- [x] Build schema, policies, Storage bucket and a repeatable seed of eight demo products. Seed candidates include Kobe 3 Low Protro Grinch, Orca, Platinum Grey and FC Barcelona, Kobe 6 Protro, Kobe 8 Protro Mambacurial Suwon, Kobe 9 Game Royal and Kobe 9 Elite Protro Masterpiece. Use fictional demo stock per EU size and demo prices, not live retailer inventory. Record a source URL for each and asset permission/credit where relevant. Start with placeholders where photo usage is unverified.
  - Done locally: allowed and denied cases pass for every role. Gaps: not yet pushed to a hosted project. No images are seeded because photo permission is unverified, so the UI must show placeholders. "Kobe 9 Elite Protro Masterpiece" had no NikeTown listing, so "Kobe 9 Elite Low Protro Moonwalker" (`/products/51218/736470`) replaces it. Admin fulfillment updates and checkout writes are deferred to the Phase 2 server functions; browser roles have no write grants on orders, items or payments.
- [ ] Build the shared shell, catalog, product details and account pages. Implement server-side search by name, category and price/date filters, stable sort with ID tie-breaker, pagination and an empty result state. Prevent stale results when filters change. Add one source for each EN/MN string and persist language/theme.
  - Done (2026-11-09, local stack): shell with skip link, MN/EN and theme toggles saved in localStorage (OS theme by default, `document.documentElement.lang` updated), `/`, `/shop`, `/product/:slug` and a 404 page. The shop keeps search, model, min/max price, sort and page in the URL, sorts with an `id` tie-breaker, paginates 6 per page and shows empty, loading and error states. `useAsync` ignores stale responses. Browser-checked: category + sort, name search + min price, product page, EN + light mode persisting across reload. Gaps: account pages wait for the auth slice. Mobile width and keyboard-only size selection were not checked in a real browser (resize had no effect). Add to cart stays disabled until Phase 2.
- [ ] Add email registration, confirmation, sign-in/out and password reset. Verify route guards and database permissions independently. Add admin product create, view, edit and delete/archive with validation and confirmation. Allow image preview and reject disallowed type/size before upload. Verify the saved image still loads after refresh.
  - Auth done (2026-11-09, local stack): `/sign-up` (email confirmation required, duplicate email detected), `/sign-in` with a same-site-only `next` redirect, `/reset-password` (request + set new password from the recovery link), `/account` (edit name/phone with the same phone rule as the DB check, sign out) and a `RequireAuth` guard (with an `admin` option for the admin slice). Browser-checked with a throwaway `@example.test` user via local Mailpit: guard redirect, sign-up, confirm, profile save with bad/good phone (verified in DB), reload keeps the session, sign out, reset email, new password, old password rejected, new password signs in and returns to `next`. The test user was deleted afterwards.
  - Admin products done in code (2026-11-09, local stack): `/admin` → `/admin/products` list (all statuses, total stock, archive/restore, delete with an inline second-click confirmation), `/admin/products/new` and `/admin/products/:id` (name, slug, category, price, status, MN/EN description, https source link, EU size + stock rows) and an image section with local preview, JPG/PNG/WebP and 5 MB checks before upload, alt text and delete. Rules live in `src/features/admin/productForm.js` (`tests/admin.test.js`); RLS still decides. Deleting a product or size that is in an order fails on the FK and the UI says to archive or set stock to 0. Verified with a throwaway local admin by running the same Supabase calls as `src/features/admin/api.js` (scratch script, not committed): create, variant upsert/edit, image upload and public URL 200, draft hidden from visitors until published, FK-blocked delete, duplicate slug 23505, cleanup. **Gap:** not clicked through in a real browser (Chrome extension not connected), so the form UI, focus, mobile, dark mode and "image still loads after refresh" in the page are unchecked. Product and variant saves are two requests, not one transaction. No category CRUD (seeded models only).
  - Browser click-through done (2026-11-09, local stack, throwaway admin + customer removed afterwards): customer sees "admin only" on `/admin` and `/admin/products/new`; admin empty-submit errors, create draft (slug generated), GIF and 6 MB PNG rejected before upload, preview, upload, image still loads after refresh, price edit + publish visible on the storefront, archive, two-click delete gone after refresh. **Found and fixed:** Storage `remove()` needs a select policy, so deletes silently left orphan files (`20261109020000_storage_admin_select.sql`, checked in `tests/rls.test.js`). `/account` went blank when the profile load failed (stale session of a deleted user); it now shows the error state. Not checked: mobile width, keyboard-only admin form.
- [ ] Verify visitor read, a successful customer sign-in, admin CRUD and failed writes by a regular user. Refresh to prove data persists. Commit finished slices as they happen. Keep a wireframe/ERD screenshot or export ready for slides.

### Storefront and admin additions (2026-11-09, local stack)

- **Catalog attributes + filter sidebar.** Migration `20261109030000_product_attributes.sql` adds brand, athlete, gender, height, colors and `compare_at_mnt` ("was" price; the charged price stays `price_mnt`, so checkout is unchanged). The seed now has 10 shoes: the Kobe 11 Elite Protro and the Kobe x Air Force 1 "Court Purple" were added from NikeTown listings. **Gap:** NikeTown does not state their cut, so their high/mid values are unverified demo values. The Kobe 6 Protro colors are empty because NikeTown does not name the colorway. `/shop` has a sidebar (Low/Mid/High quick links sharing the `height` param, then Gender, Sale & Offers, Color, Shop by Price, Size, Shoe Height, Collections, Brand, Athletes with selected counts), chips, Clear All, an empty-state reset, Hide Filters, Sort By and a `<dialog>` drawer below `lg`. Options come from published rows (`fetchFacetRows`); filtering is server-side (OR within a section, AND across). Browser-checked: High Top + EU 43 shows only the Kobe 11, quick link ↔ section sync both ways, a combined filter, Clear All back to 10, the no-match reset, keyboard Space on a swatch, drawer Escape. Skipped "Pick Up Today" and "Nike By You": the store has neither. **Gap:** mobile width not checked (window resize has no effect); the drawer was opened from script.
- **Pictures.** No photos were downloaded: rights to Nike/retailer photos are not verified. `ShoeArt.jsx` draws an original sneaker (no brand marks) from each product's colors and height. Photos uploaded through admin replace it automatically.
- **Background, header, footer, toasts.** Half-court line art and drifting glows (CSS mask, theme ink, off under reduced motion). Icon header (globe, theme, account, cart badge) with aria-labels and tooltips. A four-column footer with NikeTown attribution. Toasts for add to cart, profile saved, admin actions and order placed; errors stay inline.
- **Live search.** The header search shows a grid of matches (highlighted characters, price, height, colors) 200 ms after typing, and Enter opens `/shop?q=`. Browser-checked: "or" → Force/Orca, Escape keeps the text, Enter navigates.
- **Demo assistant.** A floating, button-only chat (no text box, no AI service): shoe info (price, in-stock sizes, ratings, link), delivery, sale, under 300,000, high tops, payment. Rules are in `src/features/chat/replies.js` (`tests/chat.test.js`). Browser-checked: focus goes in on open, Escape closes and returns focus.
- **Ratings.** `20261109050000_product_ratings.sql` (public read for published products, admin write; `tests/rls.test.js`). The seed values are **demo ratings, not from real reviews**, and the UI says so (`source_label = 'demo'`). Replace them with cited reviewer data and set `source_label`/`source_url`.
- **Admin.** A tab bar with Dashboard, Products, Orders (who bought what, filterable per customer), Customers (`admin_customers()` security-definer RPC, admin-only, `42501` otherwise; `tests/rls.test.js`) and Inventory (stock per size, units held by pending/paid orders, low stock). The dashboard counts revenue from `paid` orders only and shows pending value, average paid order, units, customers, stock value, low stock, a 14-day order-value chart with a table view, and top products (`src/features/admin/stats.js`, `tests/stats.test.js`). Browser-checked with a throwaway admin, a customer and one real `create_checkout` order (all removed afterwards, stock restored). **Gap:** fulfillment status cannot be changed yet; paid revenue stays 0 until a verified Bonum webhook exists.

- **Payment window.** `PaymentDialog.jsx` opens automatically after checkout (and from "Pay now" on a pending order). It shows a QR, the order items, subtotal, delivery, total, the transaction reference and the live payment status (auto-refresh every 5 s for 2 minutes, plus a manual "Check status"). It has no control that marks an order paid. The QR encodes the Bonum `follow_up_url` only when it is https (`qrTarget`, `tests/cart.test.js`). Until Bonum is connected it is a **labelled demo QR that only opens the order page**. New dependency: `qrcode@1.5.4` (MIT), used to draw the QR. Browser-checked with a throwaway customer (removed, stock restored): auto-open, Escape, reopen with focus inside, refresh keeps "awaiting payment".
- **Brand lockup + hero particles (2026-12-14).** `BrandMark.jsx` draws "R&G | KICKS" in the R&G Techworks logo style (heavy italic R&G, a rule, wide caps, no tagline) as text, so it follows the theme. It replaces the header name and the hero `h1`; the `home.title` key ("Kobe цуглуулга") is gone. `HeroParticles.jsx` (WebGL, `variant="cycle"`: ball → R&G | KICKS → emblem) fills the hero's right column until `HeroCarousel` has featured products, and stays when the catalog fails or has none. Colours are monochrome from `heroTheme.js` (ink → muted, a copy of the CSS tokens checked by `tests/catalog.test.js`); dark uses additive glow, light uses premultiplied normal blending, and a `data-theme`/OS change recolours without a rebuild. A shader/WebGL failure leaves the column empty instead of throwing. Checked in Chrome on localhost with the local stack down: light and dark, theme toggle, wordmark morph. **Gaps:** with a working catalog the carousel replaces the particles after ~0.1–0.3 s (production timing), so visitors barely see them; mobile width, keyboard and `prefers-reduced-motion` were not checked in the browser (the automation window could not be resized); the in-browser timing was unreliable in the automation Chrome (19 fps on `/shop` without particles), so real-device frame rate is unmeasured.

## Phase 2 · End-to-end purchase

- [ ] Add a cart keyed by variant ID. Validate Ulaanbaatar district, address and phone at checkout. Ignore client price and stock data. Calculate delivery from merchandise subtotal on the server. For the demo use 10,000 MNT at or below 300,000 and zero above it. Show the charged total before opening Bonum.
  - Cart done (2026-11-09, local stack): `CartProvider` owns `{ variantId, qty }` lines in localStorage (malformed or duplicate entries dropped, max 10 per line). `/cart` loads current price and stock through RLS (`src/features/cart/api.js`), flags sold-out, short-stock and unpublished variants, and previews subtotal, Ulaanbaatar delivery and total. Header shows the item count; the product page adds the chosen size. Rules in `src/features/cart/cart.js` (`tests/cart.test.js`, incl. 299,999 / 300,000 / 300,001). The variant query was run against the local DB as a visitor (unknown ID dropped). **Gaps:** not clicked through in a browser (Chrome extension not connected). The checkout button stays disabled until the checkout Edge Function exists; the server must repeat the delivery rule. Delivery details form not built yet.
  - Checkout without Bonum (2026-11-09, local stack): migration `20261109010000_checkout.sql` adds `delivery_fee()` (same rule as the JS) and `create_checkout()` (service_role only). One transaction validates the UB district, address and phone, merges duplicate lines, locks variants in id order, rejects unpublished or short-stock variants, deducts stock, and saves the order, item snapshots and one `initiating` payment with a stable `transaction_ref`. Same request key + same details returns the same order; changed details → `request_key_reused`. Edge Function `supabase/functions/checkout` authenticates the bearer token and sends only IDs/quantities. `/checkout` (delivery form, key kept in sessionStorage across refresh), `/orders` and `/orders/:id`. `tests/checkout.test.js` covers browser roles denied, server prices, retry, changed key, bad input, archived product, concurrent last unit, the 401 and client-price cases over HTTP (needs `npx supabase functions serve`), and cross-user read. Browser-checked with a throwaway local user (removed afterwards, stock restored): visitor → sign-in → back to checkout, empty-form errors, MN order 698,000 free delivery, EN order 299,000 with 10,000 fee, order page after placing, light mode, another order id shows "not found". Fixed in that run: the empty-cart redirect beat the navigation to the order page.
  - **Gaps:** Bonum invoice is not created (no sandbox credentials); the payment stays `initiating` and the order "awaiting payment", so reserved stock is never released yet (expiry/failure handling is the next item). Mobile width not checked (window resize had no effect). `mn-MN` dates fall back to English month names in Chrome.
- [ ] Checkout authenticates the caller and checks its request key. In one DB transaction validate variants, lock stock in stable order, reserve inventory and save a pending order, immutable item snapshots and one initiating payment attempt. Call Bonum outside that transaction. Store invoice ID and follow-up URL. Reject malformed or non-HTTPS provider URLs. Preserve the same attempt on retries and serialize invoice creation for it.
- [ ] For a known provider rejection, store the failure and release reserved inventory once in a transaction. For an ambiguous timeout after submission, keep the attempt pending and reconcile it before creating any replacement. Release stock on a verified terminal failure or confirmed expiry. Keep verified paid orders paid when duplicate or stale events arrive. Keep restocks and fulfillment changes independent of customer return navigation.
- [ ] Register the deployed receiver with Bonum. Configure the external webhook route without Supabase JWT validation and verify its provider signature inside the handler before any writes. Follow the provider's documented signed representation, and verify it against an actual signed payload when available. Use constant-time verification. Validate event type, status, invoice ID, transaction reference, MNT amount and currency. Persist a verified event that races invoice-ID storage for server-side reprocessing, or return a retryable error only if Bonum confirms retry behavior. Apply a successful verified event once with a transaction that updates payment and order together. Acknowledge already processed events safely.
- [ ] On return, route to the signed-in customer's order page and refresh its DB status for a bounded period with a manual refresh fallback. Show pending, paid, expired and failure states clearly. Show paid only after the database has accepted the verified notification. Test wrong signature, amount mismatch, duplicate notification, cross-user order access, and reload with a pending order.

## Phase 3 · Polish, presentation and final deployment

- [ ] Add the bilingual floating demo assistant with example prompts for available sizes, delivery and shoe suggestions. Use a small deterministic reply map and demo catalog entries. Keyboard focus goes into the panel on open, Escape closes it and focus returns to the launcher.
- [ ] Finish admin stats for users, orders and paid revenue. Count paid revenue from verified payments only. Add a simple chart and tabular totals. Finish fulfillment and authorized reads of payments and customers.
- [ ] Check responsive layout, EN/MN in core flows, theme persistence and keyboard navigation. Verify auth refresh and direct URLs. Add Vercel SPA deep-link handling, allowed auth redirects and custom domain HTTPS for Defense 2. Prepare the setup README, test account handoff and short sandbox instructions. Keep credentials out of slides and Git history.

## Verification and rehearsal

| Check | Expected |
| --- | --- |
| Cart of 299,999 / 300,000 / 300,001 MNT | Delivery 10,000 / 10,000 / 0 MNT at the current demo fee |
| Concurrent checkout for the last unit | Only one checkout can reserve it |
| Repeat submit or refresh while paying | One order, stock reservation and active invoice |
| Customer A looks up customer B's order directly | Denied by RLS |
| Change paid amount in the browser or skip the checkout return | Server total remains correct and paid status requires a verified webhook |
| Valid, duplicate, forged and mismatched webhook | Valid applies once. Other events cannot move an unpaid order to paid |
| Visitor keyboard and mobile walkthrough | Filter, product, cart and chat are reachable. Layout and text stay readable in both modes |

**Five-minute slides.** Problem and target users, storefront design, React/Supabase architecture, ERD/RLS, progress and Bonum flow. Export PDF for Defense 1 as requested by the course. Include real Git history and wireframe/ERD with the submission.

**Three-minute demo.** Start in the catalog. Find a Kobe by name, choose an EU size, and add it to the cart. Sign in, show the order and delivery fee, then use the sandbox only if the full flow has been rehearsed. Show that the order persists after refresh. Switch to the prepared admin account and demonstrate one real catalog edit. Keep the known-good Defense 1 flow ready if Bonum onboarding is pending.

**Two-minute code practice.** Trace a page component and its state. Explain where RLS rejects cross-user access. Trace the difference between a browser return and the verified event that updates the order. Have the relevant files open.

## Primary references

- `SWE334_Tosliin_udirdamj.pdf`, pp. 1–6. The course rubric and the instructor's separate Bonum sandbox requirement drive the acceptance checks above.
- [Bonum Gateway API](https://psp.bonum.mn/bonum-gateway-apis.html) and [online merchant setup](https://psp.bonum.mn/online-merchant-guide.html)
- [Supabase Edge Function auth and signed webhooks](https://supabase.com/docs/guides/functions/auth) and [Edge Function secrets](https://supabase.com/docs/guides/functions/secrets)
- [Vite setup](https://vite.dev/guide/), [Tailwind Vite setup](https://tailwindcss.com/docs/installation/using-vite) and [Claude Code project instructions](https://code.claude.com/docs/en/memory)
- [NikeTown Kobe listings](https://niketown.mn/products?name=kobe) and [Shoppy storefront reference](https://shoppy.mn/)
