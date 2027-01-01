# Project: [Your Brand Name] — Multi-Vendor Marketplace

Read this file first, every session, before touching code.

## CURRENT STATE (2026-12-20) — v2 is the site, v1 removed from main
- Owner decision (2026-12-20): drop the v1 UI completely; v2 (`v2/`) is the only app. v1 code was removed from `main`; it is kept on branch `v1-backup` (commit 9fb5984). Sections below that describe the root app (`src/`, root `prisma/`, `design/`, `scripts/make-deploy-zip.sh`) are history unless restored from that branch.
- `.github/workflows/deploy-web.yml` now builds `v2/` on every push to `main` and uploads it to the live folder (`FTP_SERVER_DIR`), with `SRIZONI_FORCE_DEMO=1` at build time: srizoni.com runs on the mock catalogue and never touches a database, even though the hosting panel may still have a `DATABASE_URL`. Owner: no database for now; they will connect their own MySQL (no third-party DB) at the final go-live — then remove that env line from the workflow.

## What this is

Multi-vendor e-commerce marketplace. Customers buy from many independent
vendors in one cart/checkout; vendors self-signup and manage their own
catalog after admin approval; admin controls commission, payouts, courier.

**Design structure is inspired by Temu's layout pattern** (deal-driven grid,
countdown timers, gamified homepage) — see `design/layout-spec.md` for the
section-by-section breakdown. **Brand identity is our own**: orange (#FF6A00)
+ black (#111111), see `design/design-tokens.json`. Never pull in Temu's name,
logo, or exact color palette anywhere in the UI or copy.

## Stack (do not deviate without asking)

- Next.js 14, App Router, TypeScript
- Prisma ORM → MySQL (this project's own cPanel-hosted DB — no Supabase, no
  other third-party managed DB)
- next-auth (Credentials provider, JWT session), role-based middleware
- Plain CSS with tokens from `design/design-tokens.json` (no Tailwind unless
  explicitly asked to add it — don't introduce a second styling system)

## Source of truth

- `prisma/schema.prisma` — the data model. Extend it, don't fork it; every
  new feature maps to a field/table here before any UI gets built.
- `design/design-tokens.json` — colors, type scale, spacing, radius. Pull
  every value used in a component from here, never hardcode a hex.
- `design/layout-spec.md` — what each page/section contains and in what
  order. Build to this spec; it is deliberately generic-e-commerce-pattern,
  not a pixel copy of any specific site.
- `design/build-prompts.md` — the ordered list of what to build next, in
  Claude Code session-sized chunks. Work through it top to bottom unless the
  user redirects.

## Business rules (don't re-derive these, they're already decided)

- Commission: per-vendor override in `Vendor.commissionPct`, else
  `DEFAULT_COMMISSION_PERCENT` env var. Snapshot the rate onto `OrderItem` at
  checkout time — never recompute historical commission from a rate that
  might change later.
- One customer cart → one `Order`, but `OrderItem`s carry their own
  `vendorId` so fulfillment, payout and dashboard views split per vendor
  automatically. Don't build a "one order per vendor" model — this is
  intentional and already implemented in `src/app/api/checkout/route.ts`.
- Vendor login is blocked until `Vendor.status === "APPROVED"` (see
  `src/lib/auth.ts`). Don't relax this for convenience during dev — use the
  seeded admin account to approve a test vendor instead.
- Payment: bKash/Nagad start as manual-verification (`PENDING_VERIFICATION`)
  until merchant API credentials exist. Don't block other work on having
  those credentials.
- Payouts are batched per vendor from delivered, not-yet-paid-out
  `OrderItem`s (`src/app/api/admin/payouts/route.ts`). Admin marks paid with
  a reference number — this is the audit trail, don't skip it.

## Conventions

- Server Components by default; `"use client"` only where state/events need
  it (forms, cart widget).
- Validate every API route body with `zod` (see existing routes for the
  pattern) before touching Prisma.
- Money: `Decimal` in the DB, `Number(...)` at the read boundary for display,
  never float math on money inside a transaction.
- Every list endpoint that can grow unbounded (products, orders) is paginated
  — follow the pattern in `src/app/api/products/route.ts`.

## What NOT to do

- Don't add Supabase, Firebase, PlanetScale or any hosted DB — MySQL on this
  project's own cPanel hosting only.
- Don't copy Temu's logo, wordmark, exact color values, or marketing copy.
- Don't invent a new auth/role system — extend the existing `Role` enum and
  middleware instead of adding a parallel permission layer.

## Deployment package (owner asked to remember this)

To give the owner a zip for cPanel File Manager: run `bash scripts/make-deploy-zip.sh`.
It builds a clean copy of the committed code exactly like CI (no DB, no `.env`) and writes
`deploy/srizoni-web-<date>.zip` (extract into the Node app root; `server.js` at its top)
plus `deploy/srizoni-db-migrations.zip` (SQL for phpMyAdmin). `deploy/` is git-ignored.
Steps for the owner are in `docs/DEPLOY_ZIP_BN.md`. Never put `.env`, passwords or the
DATABASE_URL in the zip; they are set as environment variables in the hosting panel. After
building, verify by unzipping elsewhere and running `node server.js` against a test DB.
Whenever a new migration is added, remind the owner to import it in phpMyAdmin.

## Product photo uploads

POST /api/uploads (approved vendors and admins) writes to `UPLOAD_DIR`, default `./uploads-data`
beside `server.js`, outside what a deploy zip replaces; GET /uploads/files/[name] serves them.
They are not under `public/` because the production server does not serve files added there after
it started. Only JPEG/PNG/WebP, decided from the bytes; never SVG. Do not move uploads into the zip.

## Saved addresses
- Logged-in customers can keep up to 5 addresses (`Address` model, `/account/addresses`, `/api/account/addresses[/id]`). Exactly one is the default; deleting the default promotes the newest remaining one. Every query is scoped by the session user id (another user's id → 404).
- Checkout pre-selects the default and lets the buyer pick another saved one or type a new one (optionally saved). The order always stores a *copy* of name/phone/address in the `Order` shipping fields, never a reference, so editing or deleting a saved address never changes past orders. `/api/checkout` is untouched.
- Account deletion removes saved addresses (cascade + explicit delete).
- New migration `20261218090000_saved_addresses` must be imported on cPanel (phpMyAdmin) before this feature works there.

## Launcher (server.js in the deploy package)
`server.js` in the zip/CI package is `scripts/launcher.js`; the generated Next standalone server is `next-server.js`. Next keeps the build in memory, so uploading a new build under a running process made the old process serve pages whose `/_next/static/*` files no longer existed (unstyled site, 400 for the CSS). The launcher runs the real server as a child and restarts it when `.next/BUILD_ID` changes (after the upload has been quiet for 20 s) or when it crashes. `SRIZONI_NO_LAUNCHER=1` bypasses it. Both `scripts/make-deploy-zip.sh` and `.github/workflows/deploy-web.yml` must keep the `mv server.js next-server.js` + `cp scripts/launcher.js server.js` step.

## V2 rebuild (`v2/`, branch `claude/v2-prd-rebuild-*`) — NOT live, NOT on main
The owner chose to rebuild from the PRD ("PRD stack-e rebuild") with the design-export palette (navy #1B3A7D, orange #F97316, green #22A851, gold #E5A100, pink #E5156B, mint #4ADE80, bg #F5F5F5). It lives in its own folder with its own `package.json`; the root site, CI deploy, zip scripts and live site are untouched (root `tsconfig.json` excludes `v2`).
- Stack authorised **for v2 only**: Tailwind, Zustand, Lucide, NextAuth (credentials + optional Google/Facebook, JWT), integer-ID PRD schema (`v2/prisma/schema.prisma`), mysql2. The "no new packages/auth" rule still applies to the root site.
- Google/Facebook buttons appear only when `GOOGLE_CLIENT_ID/SECRET` / `FACEBOOK_CLIENT_ID/SECRET` are set in the hosting panel. Never put them in chat or in git.
- v2 lives on `main` only as a dormant `v2/` folder (the owner asked for it to be pushed): CI (`deploy-web.yml`) and `scripts/make-deploy-zip.sh` build the REPO ROOT only, so the live site stays v1 and v2 is never deployed by a push. Cut-over still needs an explicit decision (data migration from the old schema, CI/zip scripts pointing at `v2/`, missing root features ported). Never edit root `tsconfig.json` to include `v2`. `.github/workflows/deploy-v2.yml` is manual-only (workflow_dispatch): it uploads v2 to its own folder (secret `FTP_V2_SERVER_DIR`, must differ from the live `FTP_SERVER_DIR`), for staging and the final cut-over.
- Business rules kept in v2: commission per seller snapshotted on `OrderItem.commissionRate`; sellers blocked (pages + APIs) until `approved`, role flips to seller on approval and is re-read from the DB on every token refresh; bKash/Nagad payments stay `pending` until an admin marks them paid; prices and stock are always recomputed server-side at checkout; cancel/return releases stock once.
- Local run: `cd v2 && npm i --ignore-scripts && npx prisma generate && DATABASE_URL=… npx prisma db push && SEED_PASSWORD=… npx tsx prisma/seed.ts` (seed refuses production without `SEED_CONFIRM=yes`), then `npm run build` and `PORT=3400 node .next/standalone/server.js` (copy `.next/static` and `public` into `.next/standalone` first).
- Product art is generated offline SVG (`v2/scripts/generate-product-images.ts` → `v2/public/images/products/`); sellers upload photos (`POST /api/uploads`, approved sellers/admins, JPEG/PNG/WebP by magic bytes, ≤2 MB, stored in `UPLOAD_DIR` default `./uploads-data`, served by `/uploads/files/[name]`, never under `public/`) or paste https links.
- Flash deals are enforced server-side: a live deal replaces the base price at checkout while units remain (conditional `soldStock` increment); checkout sends `expectedSubtotal` and a mismatch returns `PRICE_CHANGED` with fresh unit prices so the cart reprices. Admin can manage promo codes, flash deals and product visibility/featured.
- Cutover: see `docs/V2_CUTOVER_PLAN_BN.md`. `v2/scripts/migrate-from-v1.ts` (v1 read-only → v2, dry-run default, verifies counts+money, exports unported tables) and `v2/scripts/make-deploy-zip.sh` (zip + `srizoni-v2-schema.sql`) exist and are tested locally on test data only. The 5 blockers are now ported to v2 (V2-3): bKash/Nagad TrxID (`Order.paymentSender/paymentReference`, `/api/orders/[id]/payment`, `BKASH_NUMBER`/`NAGAD_NUMBER` env shown at checkout); payouts (`Payout` model, delivered + COD-or-paid lines only, integer-paisa maths, `/admin/payouts`, `/seller/payouts`, reference required to mark paid); password reset by email (`PasswordResetToken`, SHA-256 stored, one-time, 60 min, `User.sessionVersion` kills old sign-ins; needs `SMTP_*` + https `NEXTAUTH_URL`); contact form + admin Messages (`CONTACT_NOTIFY_EMAIL`/`SUPPORT_EMAIL`/`SUPPORT_PHONE` env); account deletion (`/account/delete`, anonymise, customers only) + `/privacy`, `/terms`, `/delete-account`. In-memory rate limits (login, register, forgot, reset, contact, checkout) key off `X-Forwarded-For` (`TRUSTED_PROXY_HOPS`, default 1); tests must send a unique header per client. New v2 tables/columns need `v2/prisma/schema.prisma` applied (`prisma db push` or the generated `srizoni-v2-schema.sql`). Still missing before cutover: courier + Android (if used), saved addresses. Never run the migration against live v1 without a read-only DB user and a rehearsal on a v2 copy first.

## Security hardening (audit 2026-12-16)
- Next.js is pinned to 14.2.35 (14.2.5 had a middleware-bypass: `x-middleware-subrequest` skipped `src/middleware.ts`). Admin pages ALSO check the role in `src/app/(portal)/admin/layout.tsx`; never rely on middleware alone. Remaining `npm audit` items for Next need Next 15/16 (a separate, tested upgrade): the image optimizer is off (`images.unoptimized`, no remote hosts) because the site does not use `next/image`; do not add `next/image` remote hosts without revisiting that.
- Security headers live in `next.config.js` (nosniff, frame, referrer, permissions). No CSP/HSTS yet: add HSTS at the host once https-only is certain.
- One bKash/Nagad transaction ID can pay only one live order (`/api/orders/[id]/payment` refuses a reused ID).

## V2 design phase (decision 2026-12-17)
The owner paused ALL migration, cPanel, staging and deployment work (hosting/domain will move to a new host later and v2 will be deployed fresh there; no old cPanel data is kept). Current focus: finish v2 design/UI/UX per the PRD, Temu-style structure, previewable on Vercel. Done on branch `claude/v2-design-gaps`: `/sell` landing (benefits, steps, tools, FAQ, CTA), header search autocomplete (`/api/search/suggest`), wishlist + recently viewed (localStorage Zustand stores), product image hover zoom, cart free-shipping bar, EN/বাংলা language selector (`src/lib/i18n.ts`, storefront chrome only), customer dashboard (`/account`, `/account/profile`, `/account/orders/[orderNumber]` tracking timeline), admin Users + Categories, seller analytics, mobile bottom tab bar. Seed already has 64 products / 10 categories / 5 sellers / 155 reviews / 6 deals / 3 promos. Vercel preview needs a reachable MySQL `DATABASE_URL` entered by the owner in the Vercel dashboard (never in chat/git); product photo uploads write to disk and do not persist on Vercel (use https image links there).

Design-gap round 2 (2026-12-18, branch `claude/v2-design-gaps`): product-specific SVG icons (`v2/scripts/product-icons.ts`, keyword rules by title), admin-editable storefront text (`SiteSetting` table, `/admin/site`, `src/lib/site-content.ts`; defaults used in preview mode and if the table is missing), order tracking timestamps (`OrderEvent` table written at checkout and on every admin status change), PDP delivery estimate / savings / share / mobile sticky buy bar, 3-step seller registration, wider copy coverage. New tables need `prisma db push` on any real database.

Bangla coverage round 3 (2026-12-18): cart, checkout, order-success, sign-in modal, wishlist and the whole customer account (dashboard, orders, order tracking, profile) now switch to বাংলা. `useT()`/`<T k v>` accept `{name}` placeholders, `src/lib/rich.tsx` fills placeholders with React nodes, `LocalDate` shows dates in Bangla digits/months. Seller/admin pages, /sell, static pages and product content stay English.

Preview demo shopper (2026-12-19): in design-preview mode only (no DATABASE_URL) `src/middleware.ts` answers `GET /api/auth/session` with the sample shopper when the `srz_preview=customer` cookie is set; `/preview/as?role=customer|shop&next=/path` sets/clears it (404 with a real database); PreviewBar "Shop/Customer" links, the sign-in modal button "Continue as demo shopper" and header Sign out use it. This is client-side look only: no real account, writes stay refused (orders answer SRZ-PREVIEW1). A demo build must be made without `DATABASE_URL` (the root layout is static).
Demo logins (2026-12-31): the sign-in modal shows Admin / Seller / Hub / User buttons in preview mode only; they fill the fields (`lib/demo/logins.ts`), Sign in sets the preview cookie and opens that dashboard. Never offer them, or any fixed password, with a real database.

Owner decision (2026-12-19): the shop is **English only**. The language selector, Bangla dictionary and language store were removed. `useT()` / `<T k v>` remain only as a `{placeholder}` copy helper (`src/lib/text.ts`). The earlier "Bangla coverage round 3" note is obsolete.

Design build-out round 4 (2026-12-19, v2, English only): admin overview/seller dashboard (needs-attention cards, 30-day and by-status bars via `components/portal/Charts.tsx`, empty-table rows); customer self-service (`POST /api/orders/[id]/cancel` only while pending/confirmed, stock released once via a status-guarded `updateMany`, rate rule `orderCancel`; delivered <=7 days shows "Request a return" -> `/contact?subject=`); saved delivery addresses (`Address` model, max 5, `/api/account/addresses`, `/account/addresses`, checkout picker + "save this address"; addresses are deleted with the account); review star filter + sort; search page with sidebar/bottom-sheet filters (category + sub-category, price bands/range, rating), sort bar, removable filter chips; admin-editable home banner (up to 3 slides, internal path or https links only), footer link columns and category icons (fixed Lucide list in `lib/category-icons.tsx`) via `/admin/site` and `/admin/categories`; branded 404 / error / global-error. NOTE: do not add `loading.tsx` to `(shop)`/`(portal)`: it makes Next stream a 200 for missing pages and breaks HTTP 404/redirects.

Accessibility (2026-12-19): the original palette failed WCAG AA (orange #F97316 and green #22A851 with white text were 2.8:1 / 3.1:1). Tailwind tokens are now text-safe: orange #C2410C (`orange-bright` #F97316 kept for decoration only), green #14733A, pink #D0125F, blue #1D4ED8, faint #6B6B6B, `gold-aa` #8A5C00 for gold text. Measured with a script over 17 pages: no remaining non-gradient text below AA; keyboard Tab shows a focus ring everywhere; skip link added. Not run: Firefox/Safari/real phones (only Chromium is installed), screen reader testing. If the owner wants the brighter orange back, change the two tokens in `v2/tailwind.config.ts` and accept the contrast loss.

Spin wheel (2026-12-20, v2, from the owner's 13-file `spin-wheel.zip`, adapted not copied): the pack was React/Vite, Bangla, and drew the prize and validated coupons in the browser (localStorage), so any shopper could forge a code. In v2 the prize is drawn on the server (`POST /api/spin`, `crypto.randomInt`, weights/limits in `src/lib/spin-wheel.ts`), each win is a single-use `PromoCode` (`source = "spin"`, 72 h) checked again by `/api/cart/promo` and `/api/orders`; one spin per email/phone (`SpinEntry.contact` unique) plus a per-address rate rule `spin`. `DiscountType` gained `free_shipping`. Promo use is counted with a guarded update (`usedCount < maxUses`), so a single-use code cannot be spent by two orders at once. Popup only in the `(shop)` layout, English, after 5 s, once per device; admin switch in `/admin/site`, spin summary in `/admin/promos`. The pack's `spin-wheel-schema.sql` is NOT used (Prisma models replace it). Older Playwright suites need `node -r ./nospin.js` (a preload that dismisses the popup) or they get blocked by it.

Dashboards round 5 (2026-12-22, v2): the admin, seller and customer areas each have their own route group and render in `components/dashboard/DashboardShell.tsx` (fixed navy sidebar on desktop; hamburger + slide-in drawer on phones; badge counts; no shop header/menu/footer): `(admin)/admin`, `(seller)/seller`, `(account)/account` (the old `(portal)` group is gone). Signing in as an admin goes straight to /admin (SignInModal). Never pass a Lucide icon from a server page into a client component (use server components such as `portal/Stat.tsx`).
- Returns (`lib/returns.ts`, models `ReturnRequest`/`ReturnEvent`): marketplace flow. Shopper requests within 7 days of delivery -> the item's SELLER approves (with or without return) or declines -> shopper ships back and adds tracking -> seller confirms receipt -> admin pays the refund and records the reference. A declined request can be escalated to admin, who sides with either party. APIs: `/api/returns`, `/api/returns/[rma]`, `/api/seller/returns/[rma]`, `/api/admin/returns/[rma]`; every state change is a status-guarded `updateMany` plus a `ReturnEvent`. Payouts: lines with an open return are held; refunded amounts come off the line; if the seller was already paid, `recoverFromSeller` takes it off their next payout (`lib/payouts.ts`). Photos as evidence are NOT built (uploads are seller/admin only).
- Live tracking: `Order.courier/trackingNumber/estimatedDelivery` and `OrderEvent.note`, set by the admin ("Tracking" form in Admin > Orders, `PATCH /api/admin/orders/[id]`); the customer's order page (`LiveTracking`) polls `/api/orders/[number]/tracking` every 15 s. There is no courier API integration: the admin types the updates.
- Help & support (`lib/help.ts`, `/account/support/*`): articles, search, topics, support records (ContactMessage by the shopper's email), item requests (stored as ContactMessage "[Item request]"), courier help, contact form. Article text is written for how Srizoni works; edit `lib/help.ts` to change it.
- Mega menu (`components/layout/MegaMenu.tsx`, `GET /api/categories/menu`, cached 5 min): hover/focus a category -> its sub-categories as round pictures; hover a sub-category -> its best sellers with images.

Reference redesign round 6 (2026-12-23, v2): the owner supplied two Temu screenshots, copied for STRUCTURE only (no Temu name, logo or copy).
- Product page: left column = vertical thumbnail strip + main image, then the reviews block (verified-purchase badge, "Recommended" / "Most recent" chips, star filter, 4 reviews then "See all reviews") and the seller card ("Shop all items (n)" -> `/search?seller=<shopSlug>`); right column = deal banner, green delivery line, title, stars, "#n BEST-SELLING ITEM" tag (top 10 of its category, `ProductDetail.rank`), price with compare-at and % off, orange "Unmissable deal" option box, one big Add to Cart button (its accessible name must keep starting with "Add to Cart"), delivery cards, guarantees. Below: Product details (attributes, Item ID + Copy, Save / Report this item), stacked product photos, "Explore your interests" grid. On phones the order is gallery, buying panel, reviews.
- Seller registration (`(seller-center)/sell`, own dark header/footer): hero with the sign-up card (Sign up -> Your shop -> Review; signed-in people skip the first step), 1 / 10 / 1-2 strip, "Why Sell on Srizoni?" cards, FAQ, dark call to action. Not built: the reference's referral code (no referral system exists) and its invented statistics.
- Dates inside client components are formatted by hand (see `lib/tracking.ts`) because the host's Node formats "en-GB" differently from browsers and React then reports hydration errors.
- Header menus (`HoverMenu`, `AccountMenu`, `SupportMenu`): pointing at "Hello, name / Orders & Account" shows recent views on the left and the account links on the right (orders, returns, reviews, profile, coupons, wishlist, browsing history, addresses, security, notifications, switch accounts, sign out); pointing at Support lists Support center, Safety center, Contact us, purchase protection, privacy, terms. They also open on tap and with the keyboard. Left out on purpose because the shop has no such feature: credit balance, followed stores, app permissions. Browsing history and the spin coupon live in the browser only.

AI product photos (2026-12-24, v2): all 64 demo products now have 4 realistic AI-generated photos each (`v2/public/images/products/<slug>-<n>.webp`, 900 px, ~11 MB in total), made with `v2/scripts/ai_product_images.py` (OpenAI image model; image 1 from a text prompt, images 2-4 as edits of image 1 so every angle shows the SAME product; needs `npx tsx scripts/export-catalog.ts scripts/catalog.json` first, Pillow, and OPENAI_API_KEY outside the managed environment). `src/lib/ai-product-images.json` lists the products that have them; `getProductImage()` returns the .webp, otherwise the old drawn .svg (kept as the fallback). They are PLACEHOLDERS for the demo catalogue: real sellers must upload photos of their real products, and AI pictures must not be used for real listings. An existing database keeps old image URLs: after deploying run `UPDATE product_images SET image_url = REPLACE(image_url, '.svg', '.webp') WHERE image_url LIKE '/images/products/%.svg'` (or re-seed).

Home banner (v2): up to 5 slides, each a wide graphic with AI-generated models (not real people; `v2/public/images/banners/`, made by `v2/scripts/ai_banner_images.py`) and HTML headline/button on the empty left side; phones show the picture above the text. No product cards (they were tried and removed on the owner's request). Admin picks built-in artwork, uploads a picture (3:1, subject on the right) or chooses colour only under /admin/site. Slides saved earlier have no picture until edited or reset.

Image caching (v2): `next.config.js` sends `/images/*`, `/fonts/*` and `/logo.webp` with a one-week Cache-Control. Names are not content-hashed, so give a changed picture a new file name. Uploads are already immutable (random names).


Admin catalogue, orders and users round (2026-12-24, v2):
- Products: "Add product" (`/admin/products/new`, admin picks the shop; `POST /api/admin/products`) and per-row View / Edit / Delete. Edit (`/admin/products/[id]/edit`, `PUT /api/admin/products/[id]`) replaces details, pictures and specs and keeps the slug; variants are matched by id, and a removed variant that an order line points at is kept with 0 stock. Delete only works for a product with no orders (409 otherwise: hide it instead). Shared input rules and create/update live in `src/lib/product-input.ts` (the seller API uses the same schema); the form is `components/portal/NewProductForm.tsx` with optional `sellers` / `initial` props.
- Orders page: summary cards, status tabs with counts (plus "Payment to confirm"), search by order no. / TrxID / customer, order cards with item pictures, customer, payment and an "Order details" panel; `OrderActions` (status, Mark paid, Tracking) unchanged. Status colours: `components/portal/StatusPill.tsx`.
- Users: View (`/admin/users/[id]`: profile, orders, total spent, addresses), Edit (name, email, mobile only; `PATCH /api/admin/users/[id]`; the role is never changed here) and Delete (customers only, not yourself, not with an order in progress). Delete uses the same anonymising rules as the customer's own account deletion (`src/lib/account-erase.ts`, shared with `/api/account/delete`). Confirmation dialog: `components/portal/ConfirmDelete.tsx`.

Dashboard redesign, Phase 1 (2026-12-24, v2; master plan approved by the owner: light sidebar, a colour per role, dark mode later):
- Tokens: `.dash` CSS variables in `globals.css` (RGB channels) behind Tailwind `dash-*` colours (canvas, surface, subtle, line, ink, muted, accent, accent-soft, cta, success/warning/danger/info + soft) and `shadow-dash-xs/sm/lg/xl`. `data-role` on the shell sets the accent: admin navy, seller green, customer orange. Dark values live under `.dash[data-theme="dark"]` (switched on in Phase 4). `dash-*` classes only work inside the dashboard shell (outside `.dash` the variables are undefined): never use them in shop pages.
- Shell (`components/dashboard/DashboardShell.tsx`): white sidebar that collapses to icons on desktop (remembered in localStorage `srz_dash_mini`), top bar with breadcrumb, search (Ctrl/Cmd K; admin -> `/admin/search`, seller -> `/seller/search` scoped to the shop, customer -> shop `/search`), notification bell built from the badge counts, "+ New" menu (admin: product, promo, deal; seller: product). Shared pieces in `components/dash/` (`ui.ts` btn()/card, `PageHeader`, `SearchResults`). The old full-width navy banners on the three overviews are replaced by the page header; dashboard pages were moved to the tokens (cards, headings, tables, muted text). Phases 2-5 follow below; all five are done.
- Phase 2 (overviews): `/admin`, `/seller` and `/account` rebuilt from `components/dash/` pieces: `Kpi` (value, % change against the previous period with arrow + words, sparkline; `change()` returns null when there is nothing to compare), `Period` (7/30/90 days as `?days=`; anything else falls back to 30), `AreaChart` (client; drawn at its real width, dashed previous period, hover/tap/arrow-key tooltip, text summary), `Donut` (order statuses, legend carries the numbers), `Tasks` ("Needs you today" rows that open the page where the job is done, all-clear state). Daily buckets are Dhaka days (`lib/series.ts`: `windows`, `daily`, `ago`). Admin: KPIs (sales excl. cancelled/returned, orders, average order, new customers), sales chart, tasks (payments, sellers, returns, messages, out of stock -> `/admin/products?view=out` (the older `?stock=out` still works)), latest orders, status ring, top sellers (all-time), best-selling products, marketplace counts. Seller: shop card (rating, status, View shop, Add product), KPIs incl. "waiting to be paid out", chart, to-do + low stock, recent orders, top products (all scoped to the shop). Customer: orange tracking card for shipped orders (ETA, progress), tasks (payment to verify, returns), order shortcuts, KPIs, recent orders with pictures. The demo DB stand-in now applies `where` after mapping product rows and honours simple top-level `orderBy`.
- Phase 3 (lists and tables): `components/dash/Table.tsx` holds `DataTable` (a table from 768px; below that each row becomes a card whose cells are labelled by column, CSS `.dash-table` in globals.css), `ListCard`, `FilterTabs` (links with counts), `SearchBox` (GET, keeps other filters), `Pager`, `EmptyState`, `Badge`, `pageOf`, `urlWith`. Moved onto it: admin products (views: visible, hidden, out of stock, low stock <=5, featured), users (role tabs), sellers (status tabs + search), payouts (summary cards), promos, deals, categories, messages (unanswered by default, `?show=all`), returns headers; seller orders (To ship / Shipped / Delivered / Cancelled, search, always scoped to the shop's own lines), products (inline price + stock edit, `QuickEdit`), payouts (balance card); customer orders (cards with pictures). The demo database now applies a relation filter when the sample row carries every field it names (so demo tabs count correctly) and ignores it otherwise.
- Phase 4 (forms, detail pages, dark mode): the product form (`portal/NewProductForm.tsx`, seller and admin add/edit) is four numbered sections (Details, Photos, Price and stock, Variants and specs) with a step list that ticks off as you fill them, a sticky save bar, and a live preview card on wide screens; field labels are unchanged. `dash/Drawer.tsx` is an accessible side panel (focus moves in, Tab is trapped, Escape/backdrop close, focus returns); admin Orders uses it for "Order details" (items, totals, address, customer, payment, tracking history). Customer order page: title with status, two columns with a sticky summary; profile in two columns with a delete-account section. Storefront content has a live preview (announcement bar, trust bar, slide picker, pay-later) that is not saved until Save.
- Dark mode: Light / Dark / System switch at the bottom of the sidebar (localStorage `srz_dash_theme`; System follows the device). Dark values are under `.dash[data-theme="dark"]`. Solid fills (accent, cta, success, danger, info) turn light in dark mode, so text on them must use `text-dash-on-fill` (white in light, near-black in dark), never `text-white`; overlays use `bg-black/..`. Shop colours (`srizoni-*`) stay fixed and are only used for gradients/fills that keep white text. Return status tones in `lib/returns.ts` are dashboard tokens. Contrast was measured with a script over 22 dashboard pages in both themes: no text below AA.
- Phase 5 (QA and polish): scripts in the session scratchpad checked all 44 dashboard pages (`qa-routes.js`): six widths (320, 375, 768, 1024, 1280, 1920) x light/dark = 528 page views with no HTTP error, page error, 5xx or sideways scroll; text contrast in both themes (6,936 text elements, none below AA); keyboard (3,054 Tab stops: the skip link comes first, every stop is visible, on screen and shows a focus ring, no positive tabindex); touch targets at 375px (none under 40px). Phones get a 44px minimum for every button, select and input inside `.dash`, standalone links carry `.tap` (globals.css), links inside sentences keep their size. Buttons in dashboards use `rounded-xl` (pills stay for status badges). `/contact`'s form is shared with the account area, so its colours read the dashboard variables with the shop colour as fallback. Not checked here: Safari, Firefox, real phones, screen readers.

Footer and information pages (2026-12-25, v2): every footer link opens its own page. The list of pages is `src/lib/info-links.ts` (footer defaults and the side menu `components/static/InfoNav.tsx` both read it; a footer saved in /admin/site overrides only the footer). Text lives in `(shop)/[info]/page.tsx` (about, careers, returns, shipping, price-adjustment, report-problem, support, track-order, payments, safety, purchase-protection); terms, privacy and contact have their own folders; all use `StaticPage`. Return days and delivery fees come from the code. The policies still need the owner's review. Footer: logo above Company info, the owner's "Pay With / Verified by SSLCommerz" artwork (`public/images/footer/`, a wide file and a seven-per-row file for narrow screens) instead of the old payment chips, and a "Design by AbrarIT" link to https://abrarit.com in a new tab. SSLCommerz is NOT integrated: checkout still offers only bKash, Nagad and COD, and /payments says so; update that text when the gateway goes in.

Technical SEO (2026-12-25, v2): `src/lib/seo.ts` holds the one public address (`SITE_URL`), `pageMeta()` (title, description, canonical, share card; use it on every new public page, and never put a canonical in the root layout) and the schema builders, rendered with `components/seo/JsonLd`. `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`, `app/icon.png|apple-icon.png|favicon.ico`, `/images/og-srizoni.jpg`. A new information page joins the sitemap and llms.txt through `info-links.ts`. While the sample catalogue is on (`isDemo`), product and category pages are noindex, are left out of the sitemap and publish no Product data, because those products, prices and reviews are invented; all of it switches on with the real database. Private pages and the whole Vercel preview get `X-Robots-Tag: noindex` in `next.config.js` (not robots.txt, or crawlers could not see it). Product ratings in schema are counted from stored reviews, not the cached counters. Use `/images/logo-480.webp` in the UI; `/logo.webp` (2000px) is only for schema.

SEO step 2 (2026-12-25, v2): product pictures go through `components/ui/ProductImage` (never a bare `<Image>`): the built-in photos have w200/ and w450/ copies made by `scripts/product_image_sizes.py`, rerun it after changing a photo. Sellers' and banner uploads are shrunk in the browser first (`lib/shrink-image.ts`), so 5 MB phone photos work with the 2 MB server limit. Buying guides: `src/lib/guides.tsx` + `/guides`, in the sitemap, llms.txt and footer; every fact needs a checkable source, and `updated` must change with the text. Category advice: `src/lib/category-tips.ts`, by slug, main categories only, shown on page 1 of a category.

Seller page (2026-12-26, v2): `(seller-center)/sell/page.tsx` has image sections (dashboard features, who can sell, tools, four steps, FAQ, call to action). Photos are AI illustrations with fictional people (`scripts/ai_sell_images.py` → `public/images/sell/`, shown with `components/sell/SellPhoto`); never present them as real sellers or add testimonials or buyer numbers. Every claim there must match what the seller dashboard really does.

Delivery system (2026-12-31, v2; client's voice message, plan in `docs/DELIVERY_PLAN_BN.md`): one `Shipment` (parcel) per seller per order, linked from `OrderItem.shipmentId`, made at checkout (`lib/shipments.ts`; older orders are backfilled when a delivery page loads). Two ways: through a Srizoni hub (seller drops it, admin receives, may move it between hubs, hands it to a courier) or the seller's own courier (seller adds courier + tracking). The third, fulfilment-style way is deliberately not built. Only an admin marks delivered. The order status follows its parcels forwards only. Unpaid bKash/Nagad orders cannot move. A seller-sent COD parcel is not paid out until an admin presses "Cash received" (`lib/payouts.ts`). `Product.dhakaOnly` (eggs, fish, chicken): Dhaka city addresses only, through a Dhaka hub. Hubs: `/admin/hubs` (two levels). Pages: `/admin/delivery`, `/seller/delivery`, printable `/slip/[id]`. A real database needs `prisma db push` (tables `hubs`, `shipments`, `shipment_events`, `hub_stock`, `hub_stock_movements`, `sms_logs`; `products.dhaka_only`, `order_items.shipment_id/variant_key/options`, `users.hub_id`, role `hub_staff`). Do not write on shop pages that hubs exist in particular places until the owner gives them.

Hub staff, hub stock, couriers, SMS (2027-01-01, v2):
- Role `hub_staff` + `User.hubId`; `requireHub/apiHub` re-read both from the database. Staff accounts are made per hub on `/admin/hubs` (new accounts only); removing access clears the password and bumps `sessionVersion`. Desk: `/hub` (parcels), `/hub/stock`. What staff may do is `HUB_ACTIONS` + `allow()` in `lib/shipments.ts`: own hub only, never "delivered" or cash. A staff "move" sets `to_hub` (the other hub counts it in); an admin move stays `at_hub`.
- Stock (`lib/hub-stock.ts`): every change goes through `changeStock` (conditional decrement + ledger row), keyed by product + `variantKey` ("12-15", all chosen options; `lib/variant-key.ts`). `from_stock` packs a pending parcel; cancel/return restores it only while it is still at_hub/to_hub. Hub stock is separate from the sellable `Product.stockQuantity`.
- Couriers (`lib/courier.ts`, Steadfast/Pathao/RedX) and SMS (`lib/sms.ts`, sms.net.bd) are server-only, keys from env (see `v2/.env.example`, setup in `docs/DELIVERY_PLAN_BN.md`); `*_BASE_URL` overrides point at a mock for tests. None has been run against a live account. A booking claims the parcel first (`bookingStartedAt`); an unclear courier answer keeps the claim. SMS is fire-and-forget after commit, always logged in `SmsLog`, never fails the action.
- Older bug fixed: an order line stored only the first chosen option (a shirt lost its size). Lines now keep `variantKey` and `options`; lines made before this only have the first.

