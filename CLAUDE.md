# R&G kicks

This is a SWE334 sneaker-store project. Build it in readable, demonstrable slices the student can explain in Mongolian. The project owner codes in VS Code with Claude Code.

## Read before editing

- Read `README.md` for setup and `docs/IMPLEMENTATION.md` for phases, acceptance checks, ERD and demo notes. Check `git status --short` and inspect existing callers and migrations. Continue from the first unmet acceptance check.
- Use React + JavaScript (Vite), React Router, Tailwind CSS and Supabase Auth, Postgres, RLS, Storage and Edge Functions. Final frontend hosting is Vercel. Stay with npm and the committed lockfile.
- Explain the approach in a few lines before editing. Plan schema, endpoint, UI and verification together for the slice. Prefer a small complete slice over touching every page at once. Keep running features intact.
- Reuse existing logic, keep route components thin and give state one owner. Introduce a dependency or a new abstraction only when it solves a concrete problem. Keep domain rules out of JSX. Use readable JavaScript and explain only the decisions the code cannot show.
- Change a deployed schema with a new migration. Update the ERD, env examples and tests when their contracts change. Respect user edits and preserve real development history with small, meaningful commits when authorized.

## Product rules

- One sneaker shop, with a small Nike Kobe demo catalog. Preserve source links and use demo prices and inventory. Use approved images in Supabase Storage or local placeholders. The NikeTown reference provides product information and attribution. Follow the course's asset-use rules for published materials.
- Shoppy is the navigation reference. Use monochrome with restrained glass effects, generous spacing and clear contrast in both themes. Design for touch, keyboard, mobile and desktop.
- Default to Mongolian, support EN/MN for storefront, checkout, account, admin and chatbot text, and persist the explicit choice. Update the document language. Default to the OS color scheme and persist explicit light/dark selections.
- Ulaanbaatar delivery only. Free when merchandise subtotal is strictly greater than 300,000 MNT. The demo fee is 10,000 MNT at or below the threshold, pending the owner's confirmation. Store currency as integer tugriks. The server owns the charged total.
- The demo chat is local and fixture-driven, with a small floating button. Label it a demo assistant, provide useful bilingual answers and keep it independent of external AI services. Do not request payment, account or address details in chat.
- Visitors browse and search. Signed-in customers place orders and see their own history. Admins manage the catalog and view/manage authorized order data. Keep user role separate from editable profile fields.

## Backend and payment invariants

- Enforce authorization in Postgres and server functions. Enable RLS on every application table. Test as a visitor, two separate users and an admin. Keep privileged keys and credentials in server-only env/secrets. Put only Supabase URL and publishable key in `VITE_` values. Never expose, log or commit secrets, demo passwords or customer data.
- Use Bonum Gateway Web Payment in sandbox only. Identify the checkout and webhook registration paths early with official docs and sandbox credentials. Record what was actually verified.
- Create orders from authenticated requests and server-side prices/stock. Save line-item prices and a stable transaction reference before calling Bonum. Retries must not create duplicate orders, stock deductions or payable invoices. A browser return is for navigation. Only the verified Bonum webhook can mark an order paid.
- On the webhook route, verify `x-checksum-v2` using Bonum's documented payload serialization and signing key. Match invoice, transaction, amount and currency before atomically updating the payment and order. Handle repeated and out-of-order delivery safely. Keep payment separate from fulfillment status.
- A local signed fixture is useful for testing handler behavior. Clearly distinguish it from a Bonum-delivered sandbox webhook. Never add an endpoint or button that bypasses payment verification.

## Finish each slice

- Run `npm.cmd test` and `npm.cmd run build` on Windows. Add focused checks for new rules and test the actual flow in a browser. For a database change, test the allowed and denied cases with the correct roles. Record exact gaps in `docs/IMPLEMENTATION.md`.
- During review, check empty/loading/error states, small screens, EN/MN, dark mode and keyboard access on the changed flow. Briefly explain the files changed, how to run the result and what remains.
