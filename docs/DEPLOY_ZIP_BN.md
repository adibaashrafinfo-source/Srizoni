# cPanel-এ zip আপলোড করে site live করা

> এই zip তৈরি হয় `bash scripts/make-deploy-zip.sh` চালিয়ে। এটা CI-এর মতোই পরিষ্কার কপি থেকে build করে। Zip-এ `.env`, password বা database URL থাকে না।

## কী কী তৈরি হয় (`deploy/` ফোল্ডারে)
- `srizoni-web-<তারিখ>.zip` : পুরো website (build করা, `node_modules` সহ)। Server-এ `npm install` লাগে না।
- `srizoni-db-migrations.zip` : phpMyAdmin-এ import করার SQL ফাইল।

## প্রথমবার live করা
1. **Database:** phpMyAdmin-এ `srizoni-db-migrations.zip` খুলে `prisma/migrations/*/migration.sql` ফাইলগুলো **নামের ক্রম অনুযায়ী** import করুন (গাইডের ৩ নম্বর ধাপ)।
2. **Admin account:** `node scripts/create-admin.mjs আপনার@ইমেইল.com আপনার-password` চালিয়ে যে SQL আসে সেটা phpMyAdmin-এ চালান। Password chat-এ দেবেন না।
3. **Node app:** Webuzo/cPanel Application Manager-এ app তৈরি করুন (Node ১৮ বা তার বেশি)। Startup file: `server.js`।
4. **Environment variables** (শুধু ওই panel-এ বসান): `PORT`, `HOSTNAME=127.0.0.1`, `DATABASE_URL`, `NEXTAUTH_URL=https://srizoni.com`, `NEXTAUTH_SECRET` (লম্বা random), `DEFAULT_COMMISSION_PERCENT=10`। Email চাইলে `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`।
5. **Upload:** cPanel **File Manager** → app-এর root ফোল্ডার → **Upload** → `srizoni-web-….zip` → ফাইলটির ওপর right-click → **Extract**। `server.js` ফোল্ডারের একদম ওপরে থাকবে।
6. App **Restart** করুন। (`server.js` একটি launcher; পরে নতুন build আপলোড হলে সে নিজেই আসল server restart করে।)
7. যাচাই: `https://srizoni.com/` খোলে কিনা, `/login` দিয়ে admin ঢুকে দেখুন।

## নতুন সংস্করণ দিলে
1. নতুন migration থাকলে (`srizoni-db-migrations.zip`-এর নতুন ফোল্ডার) শুধু সেগুলো import করুন।
2. App **Stop** করে নতুন zip upload ও Extract (পুরনো ফাইল overwrite হবে)।
3. **`uploads-data` এবং `public/uploads` ফোল্ডার মুছবেন না।** Vendor ও admin-এর upload করা product ছবি `uploads-data`-তে (app root-এ, `server.js`-এর পাশে) জমা হয়। Zip-এ এই ফোল্ডার নেই, তাই extract করলে ছবি মোছে না। Zip-এর ফাইল শুধু একই নামের ফাইল বদলায়, বাকিগুলো থাকে।
4. App **Restart** (launcher থাকলে ১ মিনিটে নিজেই হয়ে যায়; না হলে হাতে দিন)।

## সমস্যা হলে
- Upload সীমায় আটকালে zip FTP দিয়ে দিন, বা File Manager-এর সীমা বাড়াতে hosting support-কে বলুন।
- App চালু না হলে Application Manager-এর log দেখুন। `PrismaClientInitializationError` এলে log-এর লাইনটা (password বাদে) আমাকে দিন।
- আপনার server Debian/OpenSSL 3.0 ধরনের (schema-তে `debian-openssl-3.0.x` target ঠিক এই কারণে যোগ হয়েছে), তাই zip-এ সেই Prisma engine আছে। Server বদলালে `prisma/schema.prisma`-র `binaryTargets` মিলিয়ে নিয়ে zip আবার বানাতে হবে।

## Product ছবি upload
- Vendor ও admin এখন product form থেকে সরাসরি ছবি upload করতে পারেন (JPEG, PNG বা WebP, প্রতিটি ৫ MB পর্যন্ত, সর্বোচ্চ ৮টি)। প্রথম ছবি প্রধান ছবি।
- ছবি জমা হয় app root-এর `uploads-data` ফোল্ডারে। অন্য জায়গা চাইলে Application Manager-এ `UPLOAD_DIR` environment variable দিন (পুরো path, যেমন `/home/আপনার-user/srizoni-uploads`)। ফোল্ডারে app-এর লেখার অনুমতি থাকতে হবে। এটা secret নয়।
- **এই ফোল্ডারের backup রাখুন** (cPanel Backup বা নিজে zip করে নামিয়ে)। মুছে গেলে সব ছবি হারাবে।
- Vendor ছবি সরিয়ে দিলে বা product মুছলে ফাইল ফোল্ডারে থেকে যায়। এটা এখন নিজে পরিষ্কার হয় না।
