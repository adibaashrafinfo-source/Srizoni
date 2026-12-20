/**
 * Design-preview mode: with no DATABASE_URL the app serves a read-only storefront (and sample dashboards) from
 * the seed catalogue in memory, so a design preview can run on Vercel without any database. Orders, sign-in
 * and every other write are switched off (src/middleware.ts). Real deployments always set DATABASE_URL.
 */
// SRIZONI_FORCE_DEMO=1 at BUILD time (inlined by next.config.js) keeps the mock catalogue even where the host
// still has a DATABASE_URL set, e.g. srizoni.com before the real MySQL is connected (owner decision 2026-12-20).
export const isDemo = process.env.SRIZONI_FORCE_DEMO === "1" || !process.env.DATABASE_URL;
