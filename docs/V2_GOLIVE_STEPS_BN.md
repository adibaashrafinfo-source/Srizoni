# V2 live kora — step by step (shudhu admin ID/password + category rakhe; baki purono data bad)

**Owner decision:** purono product/customer/order data lagbe na. Shudhu admin login (same email + same password) thakbe, UI notun. Tai migration-e `--admin-only` dite hobe. v1 DB-te kichhu bodlay na: oita backup hishebe thakbe.

Shob password/secret **tumi nijer hate** cPanel/Webuzo/GitHub e dibe. Chat-e kono password, DATABASE_URL pathabe na.
Order: Staging (v1 chalu thakbe) → rehearsal → go-live (kom traffic-e) → rollback ready.

## A. Staging (live v1 ke chhuye na)
1. **Notun DB**: cPanel → MySQL Databases → notun database (e.g. `USER_srizoni_v2`) + notun user (all privileges, shudhu ei DB-te).
2. phpMyAdmin → oi DB → Import → `srizoni-v2-schema.sql` (zip-er shathe pabe; 16 table).
3. **v1 DB-r jonno read-only user**: MySQL Databases → notun user → v1 DB-te shudhu **SELECT** privilege.
4. **Notun Node app** (Webuzo/cPanel Setup Node.js App): alada folder (e.g. `srizoni-v2`), alada subdomain (e.g. `v2.srizoni.com`), startup file `server.js`.
5. Panel-e env variables (v2 app): `DATABASE_URL` (v2 DB), `NEXTAUTH_SECRET` (notun lomba random), `NEXTAUTH_URL=https://v2.srizoni.com`, `UPLOAD_DIR=/home/USER/srizoni-uploads` (app folder-er baire), `SMTP_HOST/PORT/USER/PASS` + `MAIL_FROM`, `BKASH_NUMBER`, `NAGAD_NUMBER`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `CONTACT_NOTIFY_EMAIL`, `DEFAULT_COMMISSION_PERCENT`, (optional) Google/Facebook keys.
6. **Code upload**: (a) GitHub Secret `FTP_V2_SERVER_DIR` = v2 app folder → Actions → "Deploy v2 (manual only)" → Run workflow; ba (b) `bash v2/scripts/make-deploy-zip.sh` → zip File Manager-e extract.
7. Node app **Stop → Start** (Restart na). App log-e `[launcher] … starting server`.
8. (Purono product lagbe na, tai `uploads-data` copy korar dorkar nai.)
9. **Rehearsal migration** (cPanel Terminal, v2 app folder-e; URL gulo tumi bosabe):
   ```bash
   cd ~/srizoni-v2
   V1_DATABASE_URL='mysql://RO_USER:PASSWORD@localhost:3306/V1_DB' DATABASE_URL='mysql://V2_USER:PASSWORD@localhost:3306/V2_DB' node migrate-from-v1.js --admin-only --export-dir ./v1-export          # dry run (kichhu likhe na)
   V1_DATABASE_URL=… DATABASE_URL=… node migrate-from-v1.js --admin-only --apply --export-dir ./v1-export    # staging-e likhe (admin + category)
   ```
   (password-e special character thakle URL-encode, e.g. `@` → `%40`.) Shesh-e **VERIFIED** line ashbe. Oi line + Warnings amake pathao (password chhara).
10. Staging-e full test (niche checklist).

## B. Go-live (kom traffic-er shomoy, ~30–60 min)
1. Customer-der bolo kichhukkhon order nebe na.
2. **v1 Node app Stop**.
3. v2 DB-te final migration: `… node migrate-from-v1.js --admin-only --apply` (notun/khali v2 DB-te; abar chalate hole `--reset`, production-e `CONFIRM_RESET=yes`). **VERIFIED na hole abort → v1 Start.**
4. v2 `NEXTAUTH_URL=https://srizoni.com` (asol domain) set kore v2 app **Stop → Start**.
5. Domain `srizoni.com` ke v1 app theke **v2 app-e** mapping (Webuzo/cPanel domain ba proxy setting).
6. Smoke checklist chalao. Sob thik hole customer-der janao.

## C. Rollback (~5 min)
Domain abar v1 app-e, v1 app **Start**. v1 DB-te kichhu bodlay ni. (Go-live-er pore v2-te asha notun order v1-e thakbe na.)

## Go-live smoke checklist
- [ ] Home, product, search, cart; CSS thik (unstyled na)
- [ ] Purono customer purono password diye login; admin login
- [ ] Notun register + COD order + `My orders`
- [ ] bKash/Nagad order + TrxID admin-e dekha jay
- [ ] Admin: seller approve, order status, payouts, promo, flash deal, Messages
- [ ] Seller: product add + photo upload
- [ ] Purono product photo dekha jay
- [ ] Password reset email real inbox-e ashe
- [ ] Mobile 360px overflow nei

## Janar moto
- Sobai ekbar abar login korte hobe (NEXTAUTH_SECRET alada), password same.
- Android app v2-te kaj korbe na; courier booking v2-te nei.
- Unpaid v1 payout gulo v2-te unpaid hishebe ashbe: go-live-er agey v1-e settle koro jeno double payment na hoy.
- Real production data-te ekhono chalano hoyni: tai rehearsal (A-9) must.
