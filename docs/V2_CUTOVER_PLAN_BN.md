# Srizoni v2 — Cutover plan (live site v1 → v2)

Status: **plan + tooling ready, cutover NOT done.** Live site (v1) is untouched. Nothing in this plan runs automatically; `main` still deploys v1.

---

## 1. Decision gate: v2 ekhono v1-er shob feature dey na

v2 ekhon notun storefront + product/cart/checkout + seller/admin basic. Live-e v1-e ja ache kintu v2-te nei:

| Feature | v1 (live) | v2 (branch) | Cutover-er agei lagbe? |
|---|---|---|---|
| bKash/Nagad **sender number + TrxID** checkout-e newa, admin verify | ✅ | ✅ (V2-3: checkout-e sender + TrxID, duplicate refuse, customer ekbar fix korte pare, admin orders-e dekhay) | Done |
| Vendor payout batch + reference number | ✅ | ✅ (V2-3: admin batch + mark paid with method + reference, seller payouts page, migrate-e import) | Done |
| Courier booking (Steadfast/Pathao) | ✅ | ❌ | Jodi courier use koren: Hya |
| Forgot / reset password (email) | ✅ | ✅ (V2-3: email link, 60 min, ekbar, purono login bondho; SMTP lagbe — SMTP_* env) | Done (real SMTP-te owner-ke test korte hobe) |
| Contact form + admin inbox | ✅ | ✅ (V2-3: /contact + admin Messages inbox, honeypot, rate limit) | Done |
| Saved addresses | ✅ | ❌ | Na (pore) |
| Account deletion / privacy pages (Play Store lagbe) | ✅ | ✅ (V2-3: /account/delete, /delete-account, real /privacy + /terms draft) | Done (legal review owner/lawyer-er) |
| Admin-editable site content (hero slides, links, footer text, settings) | ✅ | ❌ (code-e fixed) | Na (pore) |
| Review edit / admin hide | ✅ | ❌ | Na |
| Per-product shipping fee, delivery days, return days, warranty | ✅ | ❌ (flat: ৳1,500-er upore free, nahole ৳60; baki info spec row hishebe jay) | Na |
| Coupon: max-discount cap, start date | ✅ | ❌ | Na (migrate-e warning dey) |
| Android app (v1 API-r upor) | ✅ | ❌ (v2 API alada) | **Hya jodi app live thake** — app v1 endpoints-e chole, v2 e switch korle bhenge jabe |
| Rejected vendor state | ✅ | suspended hishebe jay | — |

**Status (V2-3 done):** niche-r 5-ta blocker port hoye geche. Courier + Android ekhono baki. Original recommendation chilo: (1) bKash/Nagad TrxID, (2) payouts, (3) password reset, (4) contact form, (5) account deletion/privacy. Courier + Android decision owner-er. Eta pore-er phase-gulo (V2-3, V2-4).

Jodi shob feature na-o laage, **alternative**: v1 live-e thak, v2-r shudhu UI/design v1-e port kora (ki ki design change chai bolun). Cutover-er cheye kom risk.

---

## 2. Principle (kokhono bhangbe na)

1. **v1 app + v1 database kokhono modify/delete hobe na.** Cutover = notun app + notun database + domain switch. Rollback = domain abar v1-e.
2. v2 er **alada database** (v1-er DB-te v2 schema chalano jabe na — table name clash + data nosto).
3. Shob password/DB URL/NEXTAUTH_SECRET/OAuth key **shudhu Webuzo/cPanel panel-e** daben. Chat-e / git-e na.
4. Migration script v1 DB **read-only** e pore (SELECT only), tai live site-er kono kkhoti hoy na.
5. `main` e v2 merge hobe **shesh step-e, owner-er explicit "go" dile**, karon `main` push = live auto-deploy.

---

## 3. Tooling jeta ekhon-i ready (tested locally)

| Tool | Kaj | Test result |
|---|---|---|
| `v2/scripts/migrate-from-v1.ts` | v1 DB → v2 DB data copy (dry-run default, `--apply`, `--reset` rehearsal) | v1 test data (48 user, 3 vendor, 6 product, 11 order, 2 coupon) → v2: count + টাকার total mile (৳8,860); **purono password diye v2-te login hoy**; admin role thake; order history ashe; second apply refuse; same-DB refuse; production `--reset` guarded |
| `v2/scripts/make-deploy-zip.sh` | Committed v2 code theke zip (launcher soho) + `srizoni-v2-schema.sql` | Unzip kore chalano: home 200, CSS 200, logo 200; schema SQL empty DB-te import hoy (13 table) |

Migration ja kore:
- users (bcrypt hash as-is → customer-ra **same password** diye login korbe), vendors→sellers (rate explicit, non-approved vendor-er role `customer`), categories (+ "Uncategorized" jodi lage), products/images/variants/specs, orders + items (**commission snapshot, unit price, total** hubohu), reviews (hidden bad), coupons→promo codes.
- Product-er v1-only fact (condition, warranty, returns, delivery days) → **Specifications row** hishebe thake.
- Order-er paymentReference/paymentSender/couponCode → order-er address JSON-er `legacy` field-e (delete hoy na).
- Ja migrate hoy na (courier, saved addresses, site settings/links/hero; payouts, contact messages, TrxID ekhon migrate hoy) → `--export-dir` e **JSON export** hoy, report-e list + warning.
- Order number notun format: `SRZ-YYMMDD-0001…`; v1 order id `legacy.v1OrderId` + `id-map-orders.json` e.

---

## 4. Step-by-step

### Phase A — Parity build (amar kaj, branch-e)
V2-3: bKash/Nagad TrxID + payouts + password reset (SMTP lagbe) + contact + account deletion/privacy + (optional) courier. Tarpor oi checks abar.

### Phase B — Staging (owner + ami)
1. Webuzo/cPanel-e **notun Node app** (alada folder, alada subdomain, e.g. `v2.srizoni.com`). v1-er app **chhuibe na**.
2. phpMyAdmin-e **notun database + notun user** (nam e.g. `…_srizoni_v2`). Import: `srizoni-v2-schema.sql`.
3. v1-er DB-te ekta **read-only MySQL user** banan (cPanel → MySQL Databases → shudhu SELECT privilege). Password amake dite hobe na; migration ami **tomar jonno command ready kore dibo**, tumi cPanel Terminal/SSH-e chalabe jekhane password tomar hate thake.
4. Node app-e environment variables (panel-e): `DATABASE_URL` (v2 DB), `NEXTAUTH_SECRET` (notun random, v1-er ta noy), `NEXTAUTH_URL=https://v2.srizoni.com`, `UPLOAD_DIR` (app folder-er **baire**, e.g. `/home/USER/srizoni-uploads`), optional `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_CLIENT_ID/SECRET`.
5. (Option A) GitHub Actions → **Deploy v2 (manual only)** → Run workflow (GitHub Secret `FTP_V2_SERVER_DIR` = notun v2 folder, v1-er folder theke alada; na thakle workflow nijei thambe). (Option B) `bash v2/scripts/make-deploy-zip.sh` → zip extract → **Stop → Start** (Restart na). Log-e `[launcher] … starting server` dekhte hobe.
6. v1 `uploads-data/` folder **copy** (move na) v2 `UPLOAD_DIR`-e. (Naming/URL scheme ek-i: `/uploads/files/<32hex>.jpg|png|webp`.)
7. **Rehearsal migration** (v2 DB-te, live-e na):
   ```bash
   V1_DATABASE_URL='<read-only v1 url>' DATABASE_URL='<v2 url>' npx tsx v2/scripts/migrate-from-v1.ts --export-dir ./v1-export          # dry run
   V1_DATABASE_URL=… DATABASE_URL=… npx tsx v2/scripts/migrate-from-v1.ts --apply --reset --export-dir ./v1-export                      # rehearsal write
   ```
   (URL-gulo shell-e boshano, chat-e pathano na. Output-er "VERIFIED" line + warnings amake pathate paro.)
8. Staging-e owner **full test**: login (purono password), product page, order dewa (COD + bKash), admin approve/orders, seller product add + photo upload, phone-e 360px.

### Phase C — Go-live window (kom traffic-er shomoy, ~30–60 min)
1. Owner announce: "ekhon thekey kichhukkhon order nebe na".
2. **Freeze v1**: Webuzo-te v1 app **Stop** (ba maintenance page). Eta shesh order-er por final snapshot nishchit kore.
3. **Final migration** (notun/empty v2 DB-te, ba rehearsal DB e `--reset`). `CONFIRM_RESET=yes` lagbe jodi production env-e.
4. "VERIFIED" na ashle **abort** → v1 Start, kichhu hoy ni.
5. Unpaid v1 payout-gulo v2-te import hoy (`unpaid`/`processing`) — cutover-er agey v1-e settle kore nao jeno double payment na hoy.
6. v2 app-er `NEXTAUTH_URL` live domain-e; domain `srizoni.com` v1 app theke **v2 app-e mapping** (Webuzo/cPanel domain/proxy setting). DNS change lagbe na jodi same server.
7. v2 **Start**. Smoke test (niche checklist).
8. Owner announce: "ready".

### Phase D — Rollback (je kono shomoy, ~5 min)
- Domain abar **v1 app-e**, v1 app **Start**. v1 DB untouched, tai kono data harabe na.
- **Shotorkota:** v2 te jodi nothun order ashe, rollback korle oi order v1-e thakbe na. Tai go-live-er pore prothom kichhu ghonta close monitor, ar rollback er decision taratari.

### Phase E — Cleanup (≥ 2 shoptaho pore)
v1 app/DB archive (delete na, backup nao). `main`-e v2 promote korar decision + CI/zip scripts v2-er jonno update (ekhon CI shudhu repo root = v1 build kore).

---

## 5. Go-live smoke checklist
- [ ] Home, product, search, cart load; CSS ok (unstyled na)
- [ ] Purono customer purono password diye login; admin login (role admin)
- [ ] Notun customer register + order (COD) + order success + `My orders`
- [ ] bKash/Nagad order + TrxID admin-e dekha jay
- [ ] Admin: seller approve, order status change, promo code, flash deal
- [ ] Seller: dashboard, product add with photo upload, uploaded photo public page-e dekha jay
- [ ] Purono product-er photo dekha jay (uploads-data copy)
- [ ] Mobile 360px: overflow nei
- [ ] Email (password reset) real inbox-e ashe
- [ ] Google/Facebook login (jodi key dewa thake)

## 6. Risks (shotti kotha)
- **Real production data diye migration ekhono chalano hoyni** — ami shudhu local test data-e test korechi. Real data-e unexpected (duplicate email case, onek boro image URL, null field) paote pare; tai Phase B rehearsal **mandatory**.
- Live-er v1 Android app v2-te kaj korbe na.
- Real SMTP, Google/Facebook login, real Steadfast/Pathao ekhono test hoyni.
- Order number format bodlay: purono SMS/email-er order number-er shathe mile na (id-map ache).
- `NEXTAUTH_SECRET` alada, tai v1-er session cookie v2-te cholbe na → shobai ekbar abar login korte hobe (password same thakbe).
