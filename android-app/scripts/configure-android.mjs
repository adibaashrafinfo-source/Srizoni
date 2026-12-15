#!/usr/bin/env node
/**
 * Brands and signs the Android project that `npx cap add android` generates.
 *
 * The native project is not committed (see .gitignore): CI creates it fresh on
 * every run, then this script applies everything that is ours:
 *   - version code / name from the environment
 *   - release signing, read from environment variables at build time
 *     (nothing secret is written into any file)
 *   - launcher icons (resources/), navy splash screen and status bar colour
 *   - no cloud backup of the app's cookies
 *
 * Plain Node, no packages. Run from android-app/ after `cap add android`.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const app = join(root, "android", "app");
const res = join(app, "src", "main", "res");

if (!existsSync(app)) {
  console.error("android/app not found: run `npx cap add android` first.");
  process.exit(1);
}

const NAVY = "#032B68"; // brand primary, from design/design-tokens.json
const versionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE ?? "1", 10);
const versionName = process.env.ANDROID_VERSION_NAME ?? "1.0.0";
if (!Number.isInteger(versionCode) || versionCode < 1) {
  console.error("ANDROID_VERSION_CODE must be a positive integer.");
  process.exit(1);
}

function edit(path, fn) {
  const before = readFileSync(path, "utf8");
  const after = fn(before);
  if (after === before) {
    console.error(`Nothing changed in ${path}: the generated template may have changed shape.`);
    process.exit(1);
  }
  writeFileSync(path, after);
}

// 1. build.gradle: version + signing -----------------------------------------
edit(join(app, "build.gradle"), (s) => {
  s = s.replace(/versionCode \d+/, `versionCode ${versionCode}`).replace(/versionName "[^"]*"/, `versionName "${versionName}"`);
  const signing = `    signingConfigs {
        release {
            // Filled from the environment by the build; the keystore itself is restored by CI.
            def ks = file("release.keystore")
            if (ks.exists()) {
                storeFile ks
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }
`;
  s = s.replace(/(\n    buildTypes \{)/, `\n${signing}$1`);
  s = s.replace(
    /(release \{\n)(\s+minifyEnabled false)/,
    `$1            if (file("release.keystore").exists()) { signingConfig signingConfigs.release }\n$2`,
  );
  return s;
});

// 2. launcher icons ----------------------------------------------------------
const iconsDir = join(root, "resources");
for (const dir of readdirSync(iconsDir)) {
  const from = join(iconsDir, dir);
  if (!statSync(from).isDirectory()) continue;
  const to = join(res, dir);
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) copyFileSync(join(from, file), join(to, file));
}
mkdirSync(join(res, "values"), { recursive: true });
writeFileSync(
  join(res, "values", "srizoni_colors.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="srizoni_navy">${NAVY}</color>\n</resources>\n`,
);
for (const name of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
  writeFileSync(
    join(res, "mipmap-anydpi-v26", name),
    `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/srizoni_navy"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n`,
  );
}

// Capacitor's placeholder launcher drawables are replaced by the mipmaps above.
rmSync(join(res, "drawable", "ic_launcher_background.xml"), { force: true });
rmSync(join(res, "drawable-v24", "ic_launcher_foreground.xml"), { force: true });

// 3. splash: navy with the cart mark, instead of the Capacitor logo ----------
for (const dir of readdirSync(res)) {
  if (!dir.startsWith("drawable")) continue;
  rmSync(join(res, dir, "splash.png"), { force: true });
}
writeFileSync(
  join(res, "drawable", "splash.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item android:drawable="@color/srizoni_navy"/>\n    <item android:gravity="center" android:width="160dp" android:height="160dp" android:drawable="@mipmap/ic_launcher_foreground"/>\n</layer-list>\n`,
);

// 4. theme: status and navigation bars match the brand ------------------------
edit(join(res, "values", "styles.xml"), (s) =>
  s
    .replace(
      /(<style name="AppTheme.NoActionBar"[^>]*>\n)/,
      `$1        <item name="android:statusBarColor">@color/srizoni_navy</item>\n        <item name="android:navigationBarColor">@color/srizoni_navy</item>\n`,
    )
    .replace(/(<style name="AppTheme.NoActionBarLaunch"[^>]*>\n)/, `$1        <item name="android:windowBackground">@color/srizoni_navy</item>\n`),
);

// 5. manifest: the app's sign-in cookies are not copied to cloud backups ------
edit(join(app, "src", "main", "AndroidManifest.xml"), (s) => s.replace('android:allowBackup="true"', 'android:allowBackup="false"'));

console.log(`Android project configured: versionCode ${versionCode}, versionName ${versionName}.`);
