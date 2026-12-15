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
6. App **Restart** করুন।
7. যাচাই: `https://srizoni.com/` খোলে কিনা, `/login` দিয়ে admin ঢুকে দেখুন।

## নতুন সংস্করণ দিলে
1. নতুন migration থাকলে (`srizoni-db-migrations.zip`-এর নতুন ফোল্ডার) শুধু সেগুলো import করুন।
2. App **Stop** করে নতুন zip upload ও Extract (পুরনো ফাইল overwrite হবে)।
3. **`public/uploads` ফোল্ডার মুছবেন না।** Vendor-দের আপলোড করা ছবি ওখানে থাকে। Zip-এর ফাইল শুধু একই নামের ফাইল বদলায়, বাকিগুলো থাকে।
4. App **Restart**।

## সমস্যা হলে
- Upload সীমায় আটকালে zip FTP দিয়ে দিন, বা File Manager-এর সীমা বাড়াতে hosting support-কে বলুন।
- App চালু না হলে Application Manager-এর log দেখুন। `PrismaClientInitializationError` এলে log-এর লাইনটা (password বাদে) আমাকে দিন।
- আপনার server Debian/OpenSSL 3.0 ধরনের (schema-তে `debian-openssl-3.0.x` target ঠিক এই কারণে যোগ হয়েছে), তাই zip-এ সেই Prisma engine আছে। Server বদলালে `prisma/schema.prisma`-র `binaryTargets` মিলিয়ে নিয়ে zip আবার বানাতে হবে।
