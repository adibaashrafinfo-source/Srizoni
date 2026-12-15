#!/usr/bin/env bash
# Builds v2 from the COMMITTED code (no DB, no .env) and packs it for a Node app on cPanel/Webuzo.
#
#   bash v2/scripts/make-deploy-zip.sh
#
# Output in v2/deploy/ (git-ignored):
#   srizoni-v2-web-<stamp>.zip   extract into the NEW Node app folder (server.js at its root)
#   srizoni-v2-schema.sql        empty-database schema to import in phpMyAdmin (creates all v2 tables)
#
# Never contains .env or secrets. DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, UPLOAD_DIR and the
# optional Google/Facebook keys are set in the hosting panel.
set -euo pipefail

V2="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(git -C "$V2" rev-parse --show-toplevel)"
STAMP="$(date +%Y%m%d-%H%M)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
OUT="$V2/deploy"
mkdir -p "$OUT"

echo "==> Clean copy of the committed v2 code"
git -C "$REPO" archive HEAD v2 scripts/launcher.js | tar -x -C "$WORK"
cd "$WORK/v2"

echo "==> npm ci"
npm ci --no-audit --no-fund --ignore-scripts
npx prisma generate

echo "==> Build"
env -u DATABASE_URL -u NEXTAUTH_SECRET -u NEXTAUTH_URL NEXT_TELEMETRY_DISABLED=1 npm run build

echo "==> Assemble"
PKG="$WORK/pkg"
mkdir -p "$PKG/.next"
cp -r .next/standalone/. "$PKG/"
cp -r .next/static "$PKG/.next/static"
cp -r public "$PKG/public"
cp package.json "$PKG/package.json"
mkdir -p "$PKG/node_modules/.prisma/client"
cp node_modules/.prisma/client/libquery_engine-*.so.node "$PKG/node_modules/.prisma/client/"
cp node_modules/.prisma/client/schema.prisma "$PKG/node_modules/.prisma/client/" 2>/dev/null || true
rm -f "$PKG/.env" "$PKG/.env."*

# Same launcher as the v1 package: restarts the server by itself when a newer build is uploaded.
test -f "$PKG/server.js" || { echo "server.js missing: build did not produce a standalone server" >&2; exit 1; }
mv "$PKG/server.js" "$PKG/next-server.js"
cp "$WORK/scripts/launcher.js" "$PKG/server.js"
if find "$PKG" -name ".env*" | grep -q .; then echo "an .env file is in the package" >&2; exit 1; fi

# One-file copy of the v1 -> v2 data migration, runnable on the server with plain `node` (uses the package's own
# node_modules for the Prisma client; mysql2 is bundled). Dry run by default; see docs/V2_GOLIVE_STEPS_BN.md.
npx esbuild scripts/migrate-from-v1.ts --bundle --platform=node --target=node18 --external:@prisma/client --external:.prisma/client --log-level=warning --outfile="$PKG/migrate-from-v1.js"
test -s "$PKG/migrate-from-v1.js"

ZIP="$OUT/srizoni-v2-web-$STAMP.zip"
rm -f "$ZIP"
(cd "$PKG" && zip -qr -X "$ZIP" .)
echo "==> Schema SQL"
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > "$OUT/srizoni-v2-schema.sql"
echo "==> $ZIP ($(du -h "$ZIP" | cut -f1))"
echo "==> $OUT/srizoni-v2-schema.sql"
