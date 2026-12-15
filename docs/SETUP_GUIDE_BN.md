# Srizoni: Web + Android সেটআপ গাইড (বাংলা)

এই গাইডে তিনটা জিনিস আছে:
1. **Web:** GitHub-এ `main`-এ push করলে `srizoni.com` নিজে আপডেট হবে।
2. **Android app:** একই website-কে ভেতরে নিয়ে একটা app বানানো হবে। Web পরিবর্তন করলে app-এও সাথে সাথে দেখাবে।
3. **Google Play:** Organization account খুলে app publish করা।

```
GitHub push (main)
   ├─► GitHub Actions build → cPanel-এ FTP upload → srizoni.com আপডেট
   └─► Android app (Capacitor) → srizoni.com লোড করে → web আপডেট হলে app-এও আপডেট
```

---

## ১. Google Play Organization account

### খরচ ও সময়
- একবারের registration ফি: **$25**।
- Organization account-এর জন্য **D-U-N-S number** লাগে। এটা বিনামূল্যে পাওয়া যায়, তবে কয়েক দিন থেকে কয়েক সপ্তাহ লাগতে পারে। আগে এটা শুরু করুন।

### কী কী লাগবে
Google-এর তালিকা অনুযায়ী (বিস্তারিত: support.google.com/googleplay/android-developer/answer/15633622):
- **Organization তথ্য:** আইনি নাম, ঠিকানা, ফোন নম্বর, website, যোগাযোগকারী ব্যক্তির নাম।
- **D-U-N-S number।**
- **Organization-এর সরকারি কাগজ:** যেমন certificate of incorporation (RJSC), trade licence, বা VAT/TIN registration। Bangladesh-এর জন্য কোনটা গ্রহণযোগ্য, তা Google-এর "Required documents by country" পেজে মিলিয়ে নিন।
- **মালিক/প্রতিনিধির পরিচয়পত্র:** জাতীয় পরিচয়পত্র (NID) বা passport।
- **Payment profile:** bank তথ্য বা debit/credit card। এখানে নামটা কাগজের সাথে হুবহু মিলতে হবে।

**সতর্কতা:** ভুল বা ঝাপসা কাগজ দিলে verification ব্যর্থ হয়। সব নাম ও ঠিকানা কাগজের সাথে হুবহু এক রাখুন।

---

## ২. GitHub Secrets (web auto-deploy-এর জন্য)

Repo-র **Settings → Secrets and variables → Actions** এ এগুলো যোগ করুন। মান আপনি নিজে বসাবেন:

| Secret নাম | মান কী হবে |
|---|---|
| `FTP_SERVER` | cPanel-এর FTP host (যেমন `srv1.dhviews.com`) |
| `FTP_USERNAME` | FTP username (cPanel-এর ইউজার, বা নতুন FTP account) |
| `FTP_PASSWORD` | FTP password |
| `FTP_SERVER_DIR` | Node app-এর folder, যেমন `/home/zamanspe/srizoni/` (শেষে `/` দিন) |

> FTP সংযোগ না হলে `deploy-web.yml`-এ `protocol: ftps` বদলে `ftp` করে দেখুন।

---

## ৩. Database সেটআপ (একবার)

Server-এ `npm install` ও `prisma` CLI চালানো আটকে যেতে পারে, তাই migration সহজভাবে করুন:
1. cPanel → **phpMyAdmin** → `zamanspe_srizoni` database নির্বাচন করুন।
2. `prisma/migrations/` ফোল্ডারের SQL ফাইলগুলো **নামের ক্রম অনুযায়ী** একটার পর একটা import করুন:
   - `20261210170928_init/migration.sql`
   - `20261210174134_add_cart_and_coupon/migration.sql`
   - `20261214075927_site_content/migration.sql`
   - `20261214120000_product_details/migration.sql`
   - `20261214130000_product_variants/migration.sql`
   - `20261214140000_home_slides/migration.sql`
   - `20261214150000_order_payment_reference/migration.sql`
   - `20261214160000_review_moderation/migration.sql`
   - `20261215090000_courier_booking/migration.sql`
   - `20261215120000_password_reset/migration.sql`
   - `20261216090000_session_version/migration.sql`
   - `20261217090000_contact_message/migration.sql`
   - **পরে নতুন release-এ নতুন migration ফোল্ডার এলে** শুধু সেই নতুনগুলো (আগের import করা হয়ে থাকলে) একই নিয়মে import করুন। না করলে সংশ্লিষ্ট ফিচার (যেমন Contact form → `ContactMessage` table, সেভড অ্যাড্রেস → `Address` table) কাজ করবে না।
3. (Zip দিয়ে deploy করার ধাপ: `docs/DEPLOY_ZIP_BN.md`।) Migration শেষ হলে যাচাই করুন। phpMyAdmin-এর SQL ট্যাবে চালান:
   ```sql
   SHOW TABLES;
   ```
   এখানে `User`, `Vendor`, `Category`, `Product`, `ProductImage`, `Order`, `OrderItem`, `Payout`, `CourierBooking`, `Review`, `Cart`, `CartItem`, `Coupon`, `SiteSetting`, `SiteLink`, `HeroSlide`, `ProductSpec`, `ProductVariant`, `PasswordResetToken`, `ContactMessage`, `Address` — এই table গুলো দেখা উচিত।

4. **Admin account তৈরি (নিজের password দিয়ে):** আপনার নিজের কম্পিউটারে project folder-এ চালান:
   ```bash
   node scripts/create-admin.mjs আপনার@ইমেইল.com আপনার-password
   ```
   - Password কমপক্ষে ৮ অক্ষরের হতে হবে। এটা কোথাও লিখে রাখবেন না বা chat-এ পেস্ট করবেন না।
   - Script একটা SQL statement প্রিন্ট করবে। সেটা কপি করে phpMyAdmin-এ `zamanspe_srizoni` database-এ চালান।
   - একই ইমেইল আগে থেকে থাকলে সেই user-কে `ADMIN` বানানো হবে এবং password বদলে যাবে।
   - চালানোর পর `SELECT email, role FROM User WHERE role = 'ADMIN';` দিয়ে দেখুন admin যুক্ত হয়েছে কিনা।
   - Default `ChangeMe123!` আর ব্যবহার করবেন না।

---

## ৪. Node app (Webuzo)

Application Manager-এ `srizoni` app-এর জন্য:
- **Start command:** `node server.js`
- **Startup file:** `server.js`
- **Environment variables:**
  - `PORT=30015`
  - `HOSTNAME=127.0.0.1`
  - `DATABASE_URL=mysql://zamanspe_srizoni:PASSWORD@localhost:3306/zamanspe_srizoni`
  - `NEXTAUTH_URL=https://srizoni.com`
  - `NEXTAUTH_SECRET=` (লম্বা random string; আপনি generate করে বসাবেন)
  - `DEFAULT_COMMISSION_PERCENT=10`

`server.js` এখন একটি launcher (আসল Next server আছে `next-server.js`-এ)। নতুন build upload হলে launcher ১ মিনিটের মধ্যে নিজেই আসল server restart করে নেয়, তাই প্রতিবার Webuzo-তে Restart চাপতে হয় না।

> **একবার** হাতে Restart লাগবে: যে deploy-এ launcher প্রথম আসে (এই ফাইল বদলানোর deploy), সেটার পর Webuzo থেকে app Restart করুন। এরপর থেকে সব deploy নিজে থেকে সামলায়।
> Launcher ভুল করলে `SRIZONI_NO_LAUNCHER=1` environment variable বসিয়ে Restart দিলে সোজা আগের মতো চলবে।
> **লক্ষণ:** Restart ছাড়া পুরনো app চললে সাইট স্টাইল ছাড়া (সাদা পেজ, বিশাল আইকন) দেখায়। এই অবস্থায় শুধু app Restart করলেই ঠিক হয়।

---

## ৫. Android app

### কীভাবে কাজ করে
`android-app/` ফোল্ডারে Capacitor project আছে। App-এর `capacitor.config.json`-এ `server.url` হলো `https://srizoni.com`। তাই app-এর ভেতরে সবসময় live site দেখানো হয়। **Web পরিবর্তনে নতুন APK বা AAB লাগে না।**

শুধু native পরিবর্তন (icon, package নাম, permission, Capacitor version) হলে নতুন AAB বানাতে হবে।

### App-এ যা আছে
- Package: `com.srizoni.app`, নাম "Srizoni", Capacitor 8 (Android compile/target SDK 36)।
- Launcher icon (adaptive, navy `#032B68` ব্যাকগ্রাউন্ড) ও navy splash screen।
- Status bar ও navigation bar navy; ইন্টারনেট না থাকলে `www/offline.html` ("Try again" বোতামসহ) দেখায়।
- শুধু `srizoni.com` ও তার subdomain অ্যাপের ভেতরে খোলে; বাইরের লিংক ব্রাউজারে যায়।
- User-Agent-এ `SrizoniApp` যোগ হয়, চাইলে সাইট থেকে app ব্যবহারকারী চেনা যাবে।
- Permission শুধু `INTERNET`; `allowBackup` বন্ধ।
- `android/` ফোল্ডার repo-তে commit করা হয় না। Workflow প্রতিবার `npx cap add android` চালিয়ে `android-app/scripts/configure-android.mjs` দিয়ে icon, রং, version ও signing বসায়।
- Version code = GitHub Actions run নম্বর (প্রতি build-এ বাড়ে, Play-র জন্য দরকার)।
- Build-এর জন্য Node 22 ও JDK 21 লাগে (workflow নিজে সেট করে)।

### Signing key (একবার)
আপনার কম্পিউটারে চালান:
```bash
keytool -genkeypair -v -keystore srizoni-release.keystore -alias srizoni -keyalg RSA -keysize 2048 -validity 10000
```
- Keystore ফাইল ও password নিরাপদে রাখুন। হারালে app আপডেট করা যাবে না। কখনো chat বা repo-তে দেবেন না।
- GitHub → Settings → Secrets and variables → Actions-এ নিজে এই secrets বসান:
  - `ANDROID_KEYSTORE_BASE64` (keystore ফাইলের base64: `base64 -w0 srizoni-release.keystore`)
  - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`srizoni`), `ANDROID_KEY_PASSWORD`
- Secrets থাকলে workflow signed **AAB** (`srizoni-aab`, Play-র জন্য) ও signed **APK** (`srizoni-apk`, ফোনে টেস্টের জন্য) বানায়। না থাকলে শুধু debug APK (`srizoni-apk-debug`) বানায়।
- Actions ট্যাবে "Build Android app" → Run workflow দিয়ে হাতেও চালানো যায়।

### Digital Asset Links (শুধু TWA/app-link লাগলে)
এই Capacitor WebView app-এর জন্য এটা **দরকার নেই**। পরে কখনো TWA বা app link ব্যবহার করলে লাগবে।

Keystore থেকে SHA-256 fingerprint নিন:
```bash
keytool -list -v -keystore srizoni-release.keystore -alias srizoni
```
তারপর `public/.well-known/assetlinks.json` ফাইল বানান:
```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.srizoni.app",
    "sha256_cert_fingerprints": ["AA:BB:...আপনার fingerprint..."]
  }
}]
```

---

## ৬. Play Console-এ publish

প্রথমবার নিজে করুন:
1. **App তৈরি:** Create app → নাম "Srizoni", default language, App/Game, Free।
2. **Privacy policy URL:** একটা public পেজ লাগবে (যেমন `srizoni.com/privacy`)।
3. **Account deletion:** user account থাকায় ব্যবহারকারী কীভাবে account মুছবেন, তার পথ (URL বা in-app) দিতে হবে।
4. **Data safety** ও **Content rating** ফর্ম পূরণ।
5. **Store listing:** icon (512×512), feature graphic, screenshot।
6. **AAB আপলোড:** GitHub Actions-এর artifact `srizoni-aab` ডাউনলোড করে **Production** বা **Internal testing** track-এ দিন।
7. **Organization account হলেও:** verification শেষ হওয়ার পর publish করা যাবে।

---

## ৭. প্রতিদিনের কাজ (পরে)

| কী পরিবর্তন করলেন | কী হবে |
|---|---|
| Web code / UI / লেখা | `main`-এ push → web নিজে deploy → launcher ~১ মিনিটে নিজে restart → app-এও দেখাবে |
| Android config বা icon | `android-app/` পরিবর্তন → Build workflow → নতুন AAB → Play-তে upload |

---

## সীমাবদ্ধতা (জেনে রাখুন)
- Launcher বসানোর প্রথম deploy-এর পর একবার Webuzo-তে হাতে Restart করতে হয়; তারপর নিজে থেকে হয়। DB migration এখনও phpMyAdmin-এ হাতে import করতে হয়।
- Android app লোকালি build ও signing যাচাই হয়েছে, কিন্তু আসল ফোনে/emulator-এ চালিয়ে দেখা হয়নি। প্রথম APK ফোনে install করে লোড, status bar ও offline পেজ দেখে নিন।
- Workflow-র প্রথম আসল GitHub Actions run এখনো হয়নি; fail করলে log দেখে ঠিক করতে হবে।
- সাইটে এখনো `/privacy` পেজ ও account deletion-এর পথ নেই। Play Console-এ এ দুটো লাগবে। আইনি লেখা আপনার/আইনজীবীর দেওয়া উচিত।
- Play-র target SDK শর্ত বদলায়; publish-এর আগে Play Console-এ বর্তমান শর্ত মিলিয়ে নিন।
- Prisma-র binary download বাইরের network থেকে আসে, তাই GitHub Actions-এ build হবে কিন্তু sandbox-এ পুরো build যাচাই করা যায়নি। প্রথম CI run-এর log দেখে ঠিক করতে হবে।
