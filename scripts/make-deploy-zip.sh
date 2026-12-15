#!/usr/bin/env bash
# Builds the website exactly as CI does (clean copy of the committed code, `npm ci`,
# `npm run build`, no database, no .env) and packs it for cPanel File Manager.
#
#   bash scripts/make-deploy-zip.sh
#
# Output in deploy/ (git-ignored):
#   srizoni-web-<date>.zip       extract into the Node app folder (server.js ends up at its root)
#   srizoni-db-migrations.zip    SQL files to import in phpMyAdmin (see docs/SETUP_GUIDE_BN.md, section 3)
#
# The zip never contains .env, passwords or the database URL: those are set as
# environment variables in the hosting panel.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAMP="$(date +%Y%m%d-%H%M)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
OUT="$ROOT/deploy"
mkdir -p "$OUT"

echo "==> Clean copy of the committed code"
git -C "$ROOT" archive HEAD | tar -x -C "$WORK"
cd "$WORK"
rm -rf android-app docs   # not part of the website (design/ is needed: the layout imports the tokens)

echo "==> npm ci"
npm ci --no-audit --no-fund

echo "==> Build (no database URL, like CI)"
env -u DATABASE_URL -u NEXTAUTH_SECRET -u NEXTAUTH_URL NEXT_TELEMETRY_DISABLED=1 npm run build

echo "==> Assemble"
PKG="$WORK/pkg"
mkdir -p "$PKG/.next"
cp -r .next/standalone/. "$PKG/"
cp -r .next/static "$PKG/.next/static"
cp -r public "$PKG/public"
cp package.json "$PKG/package.json"
# Make sure every query engine (one per server type) and the Prisma runtime are shipped,
# whether or not Next's file tracing picked them up.
mkdir -p "$PKG/node_modules/.prisma/client" "$PKG/node_modules/@prisma/client"
cp node_modules/.prisma/client/libquery_engine-*.so.node "$PKG/node_modules/.prisma/client/"
cp node_modules/.prisma/client/schema.prisma "$PKG/node_modules/.prisma/client/" 2>/dev/null || true
rm -f "$PKG/.env" "$PKG/.env."*

# The generated server becomes next-server.js; server.js is our launcher, which restarts it
# by itself when a newer build is uploaded (see scripts/launcher.js for why).
test -f "$PKG/server.js" || { echo "server.js missing: build did not produce a standalone server" >&2; exit 1; }
mv "$PKG/server.js" "$PKG/next-server.js"
cp scripts/launcher.js "$PKG/server.js"
test -f "$PKG/server.js" || { echo "server.js missing: build did not produce a standalone server" >&2; exit 1; }
if find "$PKG" -name ".env*" | grep -q .; then echo "an .env file is in the package" >&2; exit 1; fi

ZIP="$OUT/srizoni-web-$STAMP.zip"
rm -f "$ZIP"
(cd "$PKG" && zip -qr -X "$ZIP" .)
(cd "$WORK" && zip -qr -X "$OUT/srizoni-db-migrations.zip" prisma/migrations)
echo "==> $ZIP ($(du -h "$ZIP" | cut -f1))"
echo "==> $OUT/srizoni-db-migrations.zip"
