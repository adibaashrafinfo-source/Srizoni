/**
 * Design-preview mode: with no DATABASE_URL the app serves a read-only storefront (and sample dashboards) from
 * the seed catalogue in memory, so a design preview can run on Vercel without any database. Orders, sign-in
 * and every other write are switched off (src/middleware.ts). Real deployments always set DATABASE_URL.
 */
export const isDemo = !process.env.DATABASE_URL;
