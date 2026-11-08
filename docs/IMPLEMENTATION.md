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
| Visitor | `/`, `/shop`, `/product/:slug` | Browse, search, filter, select a size and add a variant to cart |
| Visitor | `/sign-in`, `/sign-up`, `/reset-password` | Sign in, register, request reset and set a new password |
| Customer | `/cart`, `/checkout`, `/orders`, `/orders/:id` | Review cart, enter Ulaanbaatar delivery details, pay through Bonum, return to order status and see order history |
| Admin | `/admin`, `/admin/products`, `/admin/orders`, `/admin/customers` | View summary, maintain products, inspect customers and payments, update fulfillment |

Desktop wireframe

```text
[ R&G kicks ]   [ Search Kobe models         ] [ MN/EN ] [ Theme ] [ Account ] [ Cart ]
[ Featured Kobe collection                         ] [ View collection ]
[ Model / size / price filters ]  [ Product ] [ Product ] [ Product ]
                                   [ Product ] [ Product ] [ Product ]  [ Chat ]
```

Mobile wireframe

```text
[ R&G kicks ]       [ MN/EN ] [ Theme ] [ Cart ]
[ Search models                           ]
[ Featured collection ] [ View collection ]
[ Filters ]                        [ Sort ]
[ Product card     ]  [ Product card     ]
[ Product card     ]  [ Product card     ]
                                     [ Chat ]
```

## Data model

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : has
    PROFILES ||--o{ ORDERS : places
    CATEGORIES ||--o{ PRODUCTS : groups
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : identifies
    ORDERS ||--o{ PAYMENTS : attempts
```

`order_items` links orders to many variants and variants to many orders. `product_images` stores Storage paths and attribution. Use FKs, unique slugs, unique SKU and product/size pairs, positive quantities, nonnegative stock and integer MNT amounts. Persist product name, size, quantity and price snapshots on order items. Save subtotal, delivery fee and total on orders. Use unique provider invoice IDs and unique attempt transaction references. Scope each checkout request key to its customer and reject reuse with changed cart or delivery details.

RLS and grants

| Data | Visitor | Customer | Admin |
| --- | --- | --- | --- |
| Published catalog and images | Read | Read | Read/write |
| Profile | None | Read/update safe own fields | Read for admin screen |
| Orders, line items, payments | None | Read own only | Read all. Fulfillment changes through an authorized operation |

Use a server-owned admin claim (`app_metadata`) checked by policies and server code. Restrict owner-editable profile columns explicitly. Grant no direct client writes to orders, line items, payments or stock changes from checkout. Give privileged order transitions only to the server path. Restrict Storage writes to admins and validate declared MIME, size and permitted paths. Preserve purchased variants and order history when catalog items are archived. Use demo users with test-only addresses and phone data.

## Phase 0 · Confirm infrastructure and payment path

- [ ] Create or select a dedicated Supabase project and use a localhost frontend with it. Configure Auth Site URL and exact allowed return URLs for localhost and later Vercel. Prepare two customer test accounts and one admin via a trusted admin path. Initialize Supabase CLI config when actually using the CLI. Use migration files as the schema source of truth.
- [ ] Check the official Bonum sandbox authentication and invoice creation using the test terminal and keys from the official docs or an assigned sandbox merchant. Confirm a way to complete a test payment and how to register the hosted Supabase webhook URL. A link that opens or a status query alone cannot verify webhook delivery.
- [ ] Record findings early.

**Phase 0 progress (2026-11-09).** Supabase CLI 3.0.0 is a devDependency. `supabase/config.toml` sets Site URL `http://localhost:5180` and requires email confirmation. Local `supabase start` works. **Blocked on owner:** hosted Supabase project URL and publishable key, Vercel URL for redirects, and Bonum sandbox merchant credentials (terminal ID, app secret, checksum key) plus webhook registration contact. Bonum has not been contacted or verified yet. If Bonum access or registration is pending, continue with Phase 1 and later show a clearly labeled local signature fixture separately from any provider demo. Keep the pending state visible in the UI.

## Phase 1 · Real Defense 1 core

- [x] Build schema, policies, Storage bucket and a repeatable seed of eight demo products. Seed candidates include Kobe 3 Low Protro Grinch, Orca, Platinum Grey and FC Barcelona, Kobe 6 Protro, Kobe 8 Protro Mambacurial Suwon, Kobe 9 Game Royal and Kobe 9 Elite Protro Masterpiece. Use fictional demo stock per EU size and demo prices, not live retailer inventory. Record a source URL for each and asset permission/credit where relevant. Start with placeholders where photo usage is unverified.
  - Done locally: allowed and denied cases pass for every role. Gaps: not yet pushed to a hosted project. No images are seeded because photo permission is unverified, so the UI must show placeholders. "Kobe 9 Elite Protro Masterpiece" had no NikeTown listing, so "Kobe 9 Elite Low Protro Moonwalker" (`/products/51218/736470`) replaces it. Admin fulfillment updates and checkout writes are deferred to the Phase 2 server functions; browser roles have no write grants on orders, items or payments.
- [ ] Build the shared shell, catalog, product details and account pages. Implement server-side search by name, category and price/date filters, stable sort with ID tie-breaker, pagination and an empty result state. Prevent stale results when filters change. Add one source for each EN/MN string and persist language/theme.
  - Done (2026-11-09, local stack): shell with skip link, MN/EN and theme toggles saved in localStorage (OS theme by default, `document.documentElement.lang` updated), `/`, `/shop`, `/product/:slug` and a 404 page. The shop keeps search, model, min/max price, sort and page in the URL, sorts with an `id` tie-breaker, paginates 6 per page and shows empty, loading and error states. `useAsync` ignores stale responses. Browser-checked: category + sort, name search + min price, product page, EN + light mode persisting across reload. Gaps: account pages wait for the auth slice. Mobile width and keyboard-only size selection were not checked in a real browser (resize had no effect). Add to cart stays disabled until Phase 2.
- [ ] Add email registration, confirmation, sign-in/out and password reset. Verify route guards and database permissions independently. Add admin product create, view, edit and delete/archive with validation and confirmation. Allow image preview and reject disallowed type/size before upload. Verify the saved image still loads after refresh.
  - Auth done (2026-11-09, local stack): `/sign-up` (email confirmation required, duplicate email detected), `/sign-in` with a same-site-only `next` redirect, `/reset-password` (request + set new password from the recovery link), `/account` (edit name/phone with the same phone rule as the DB check, sign out) and a `RequireAuth` guard (with an `admin` option for the admin slice). Browser-checked with a throwaway `@example.test` user via local Mailpit: guard redirect, sign-up, confirm, profile save with bad/good phone (verified in DB), reload keeps the session, sign out, reset email, new password, old password rejected, new password signs in and returns to `next`. The test user was deleted afterwards.
  - Admin products done in code (2026-11-09, local stack): `/admin` → `/admin/products` list (all statuses, total stock, archive/restore, delete with an inline second-click confirmation), `/admin/products/new` and `/admin/products/:id` (name, slug, category, price, status, MN/EN description, https source link, EU size + stock rows) and an image section with local preview, JPG/PNG/WebP and 5 MB checks before upload, alt text and delete. Rules live in `src/features/admin/productForm.js` (`tests/admin.test.js`); RLS still decides. Deleting a product or size that is in an order fails on the FK and the UI says to archive or set stock to 0. Verified with a throwaway local admin by running the same Supabase calls as `src/features/admin/api.js` (scratch script, not committed): create, variant upsert/edit, image upload and public URL 200, draft hidden from visitors until published, FK-blocked delete, duplicate slug 23505, cleanup. **Gap:** not clicked through in a real browser (Chrome extension not connected), so the form UI, focus, mobile, dark mode and "image still loads after refresh" in the page are unchecked. Product and variant saves are two requests, not one transaction. No category CRUD (seeded models only).
- [ ] Verify visitor read, a successful customer sign-in, admin CRUD and failed writes by a regular user. Refresh to prove data persists. Commit finished slices as they happen. Keep a wireframe/ERD screenshot or export ready for slides.

## Phase 2 · End-to-end purchase

- [ ] Add a cart keyed by variant ID. Validate Ulaanbaatar district, address and phone at checkout. Ignore client price and stock data. Calculate delivery from merchandise subtotal on the server. For the demo use 10,000 MNT at or below 300,000 and zero above it. Show the charged total before opening Bonum.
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
