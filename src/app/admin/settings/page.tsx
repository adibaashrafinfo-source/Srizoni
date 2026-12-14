import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import PlatformSettingsForm from "@/components/admin/PlatformSettingsForm";
import { isDemoMode } from "@/lib/demo";
import { loadSiteContent } from "@/lib/site";
import { readDefaultCommission, readEnvStatus } from "@/lib/platform-settings";

/**
 * Admin settings (UI-15): the numbers customers pay to, the free-delivery amount,
 * the default commission (read-only, set on the server) and whether the server's
 * configuration is complete. Env values are never shown, only whether they are set.
 * Guarded by src/middleware.ts (role ADMIN); PUT /api/admin/settings re-checks it.
 */
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const site = await loadSiteContent();
  const commission = readDefaultCommission();
  const env = readEnvStatus();
  const missing = env.filter((e) => e.required && !e.set);

  return (
    <AdminShell active="settings" title="Settings">
      {isDemoMode && (
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">Preview mode: there is no database, so settings cannot be saved. The defaults are shown.</p>
        </div>
      )}

      <section className="portal-panel" aria-labelledby="shop-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="shop-heading">
            Payments and delivery
          </h2>
        </div>
        <PlatformSettingsForm
          readOnly={isDemoMode}
          initial={{
            bkash: site.settings["pay.bkash.number"],
            nagad: site.settings["pay.nagad.number"],
            freeOver: site.settings["delivery.freeOver"],
          }}
        />
      </section>

      <section className="portal-panel" aria-labelledby="commission-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="commission-heading">
            Commission
          </h2>
          <Link className="btn btn--text" href="/admin/vendors">
            Set a store&apos;s own rate
          </Link>
        </div>
        <p className="muted-note">
          Stores with no rate of their own pay <strong>{commission.pct}%</strong>
          {commission.fromEnv ? " (DEFAULT_COMMISSION_PERCENT)" : " (the built-in default, because DEFAULT_COMMISSION_PERCENT is not set)"}. The rate is
          copied onto each order line when it is placed, so changing it never alters past orders. To change the default, edit
          DEFAULT_COMMISSION_PERCENT where the site is hosted and restart it.
        </p>
        {!commission.valid ? (
          <p className="portal-form__error" role="alert">
            DEFAULT_COMMISSION_PERCENT is not a number between 0 and 100, so checkout is using 10%. Correct it on the server.
          </p>
        ) : null}
      </section>

      <section className="portal-panel" aria-labelledby="env-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="env-heading">
            Server configuration
          </h2>
        </div>
        {missing.length > 0 ? (
          <p className="portal-form__error" role="alert">
            Missing on the server: {missing.map((m) => m.name).join(", ")}. The site will not work properly until they are set.
          </p>
        ) : (
          <p className="muted-note">Everything the site needs to run is set. Values are never shown here.</p>
        )}
        <div className="data-table__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col" className="data-table__th">Name</th>
                <th scope="col" className="data-table__th">What it is for</th>
                <th scope="col" className="data-table__th">Status</th>
              </tr>
            </thead>
            <tbody>
              {env.map((e) => (
                <tr key={e.name}>
                  <td>
                    <code className="order-ref">{e.name}</code>
                  </td>
                  <td>{e.purpose}</td>
                  <td>
                    <span className={e.set ? "status-pill is-live" : e.required ? "status-pill is-warn" : "status-pill"}>{e.set ? "Set" : "Not set"}</span>
                    {!e.used ? <span className="muted-inline"> · not used yet</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="muted-note">
        Headline, footer, links and homepage banners are in <Link href="/admin/content">Content</Link>.
      </p>
    </AdminShell>
  );
}
