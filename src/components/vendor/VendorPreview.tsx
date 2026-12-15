import Link from "next/link";
import VendorShell from "@/components/vendor/VendorShell";
import MetricCard from "@/components/vendor/MetricCard";
import DashHero from "@/components/portal/DashHero";
import StatusPill from "@/components/portal/StatusPill";
import { humanStatus } from "@/components/vendor/table";
import { demoProducts } from "@/lib/demo";
import { demoVendorItems, demoVendorPayouts, demoVendorStore } from "@/lib/demo-portal";
import { formatTaka, formatTakaGrouped } from "@/lib/money";

/**
 * The vendor portal as a read-only design preview: one sample store, invented
 * orders and payouts. Used only when there is no DATABASE_URL (see isDemoMode),
 * so nothing here reads or writes data.
 */
export type VendorPreviewSection = "overview" | "orders" | "payouts" | "products" | "settings" | "new-product";

const date = (d: Date) => d.toISOString().slice(0, 10);

function OrdersTable({ rows }: { rows: typeof demoVendorItems }) {
  return (
    <div className="data-table__scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col" className="data-table__th">Order</th>
            <th scope="col" className="data-table__th">Product</th>
            <th scope="col" className="data-table__th is-numeric">Qty</th>
            <th scope="col" className="data-table__th is-numeric">Line total</th>
            <th scope="col" className="data-table__th is-numeric">Your payable</th>
            <th scope="col" className="data-table__th">Order status</th>
            <th scope="col" className="data-table__th">Payout</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.ref}>
              <td>
                <code className="order-ref">{r.ref}</code>
                <span className="muted-block">{date(r.createdAt)}</span>
              </td>
              <td>{r.product}</td>
              <td className="is-numeric">{r.qty}</td>
              <td className="is-numeric">{formatTaka(r.lineMinor)}</td>
              <td className="is-numeric">
                {formatTaka(r.payableMinor)}
                <span className="muted-inline"> ({demoVendorStore.commissionPct}%)</span>
              </td>
              <td><StatusPill status={r.status} label={humanStatus(r.status)} /></td>
              <td>{r.paidOut ? "Paid out" : "Pending"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function VendorPreview({ section }: { section: VendorPreviewSection }) {
  const name = demoVendorStore.name;
  const live = demoVendorItems.filter((i) => i.status !== "CANCELLED");
  const todayMinor = demoVendorItems.slice(0, 2).reduce((s, i) => s + i.lineMinor, 0);
  const dueMinor = demoVendorItems.filter((i) => i.status === "DELIVERED" && !i.paidOut).reduce((s, i) => s + i.payableMinor, 0);
  const pending = demoVendorItems.filter((i) => ["PENDING_PAYMENT", "PAID", "PROCESSING"].includes(i.status)).length;

  if (section === "overview") {
    return (
      <VendorShell storeName={name} active="overview" title="Overview">
        <DashHero eyebrow="Seller centre" title={name} text="Your sales, orders and payouts at a glance.">
          <Link className="btn btn--accent" href="/vendor/products/new">
            Add a product
          </Link>
          <Link className="btn btn--glass" href="/vendor/orders">
            Orders
          </Link>
        </DashHero>
        <section className="metric-grid" aria-label="Store metrics">
          <MetricCard label="Sales today" icon="chart" value={formatTakaGrouped(todayMinor)} hint="Your line totals on orders placed today" tone="brand" />
          <MetricCard label="Pending orders" icon="box" value={String(pending)} hint="Paid or processing, not yet shipped" />
          <MetricCard label="Payout due" icon="wallet" value={formatTakaGrouped(dueMinor)} hint="Delivered items not yet in a payout batch" />
          <MetricCard label="Store rating" icon="star" value="4.4 / 5" hint="Average of 9 reviews across your products" />
        </section>
        <section className="portal-panel" aria-labelledby="recent-orders-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="recent-orders-heading">Recent orders</h2>
            <Link className="btn btn--text" href="/vendor/orders">All orders</Link>
          </div>
          <OrdersTable rows={live.slice(0, 5)} />
        </section>
      </VendorShell>
    );
  }

  if (section === "orders") {
    return (
      <VendorShell storeName={name} active="orders" title="Orders">
        <section className="portal-panel">
          <OrdersTable rows={demoVendorItems} />
        </section>
      </VendorShell>
    );
  }

  if (section === "payouts") {
    return (
      <VendorShell storeName={name} active="payouts" title="Payouts">
        <section className="portal-panel">
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Created</th>
                  <th scope="col" className="data-table__th is-numeric">Amount</th>
                  <th scope="col" className="data-table__th is-numeric">Items</th>
                  <th scope="col" className="data-table__th">Method</th>
                  <th scope="col" className="data-table__th">Status</th>
                  <th scope="col" className="data-table__th">Reference</th>
                  <th scope="col" className="data-table__th is-numeric">Paid</th>
                </tr>
              </thead>
              <tbody>
                {demoVendorPayouts.map((p) => (
                  <tr key={p.id}>
                    <td>{date(p.createdAt)}</td>
                    <td className="is-numeric">{formatTaka(p.amountMinor)}</td>
                    <td className="is-numeric">{p.items}</td>
                    <td>{p.method ?? "—"}</td>
                    <td><StatusPill status={p.status === "PAID" ? "APPROVED" : "PENDING"} label={humanStatus(p.status)} /></td>
                    <td>{p.reference ? <code className="order-ref">{p.reference}</code> : "—"}</td>
                    <td className="is-numeric">{p.paidAt ? date(p.paidAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </VendorShell>
    );
  }

  if (section === "products") {
    const mine = demoProducts.filter((p) => p.vendor.storeName === name);
    return (
      <VendorShell storeName={name} active="products" title="Products" actions={<Link className="btn btn--primary" href="/vendor/products/new">Add product</Link>}>
        <section className="portal-panel">
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Product</th>
                  <th scope="col" className="data-table__th">Category</th>
                  <th scope="col" className="data-table__th is-numeric">Price</th>
                  <th scope="col" className="data-table__th is-numeric">Stock</th>
                  <th scope="col" className="data-table__th">Listing</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((p) => (
                  <tr key={p.id}>
                    <td><span className="data-table__strong">{p.title}</span></td>
                    <td>{p.category.name}</td>
                    <td className="is-numeric">{formatTaka(Math.round(p.price * 100))}</td>
                    <td className="is-numeric">{p.stock}</td>
                    <td><StatusPill status="APPROVED" label="Live" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </VendorShell>
    );
  }

  if (section === "new-product") {
    return (
      <VendorShell storeName={name} active="products" title="Add product">
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">Design preview: the product form saves to the database, so it switches on once the database is connected.</p>
        </div>
      </VendorShell>
    );
  }

  const rows: [string, string][] = [
    ["Store name", name],
    ["Store slug", demoVendorStore.slug],
    ["Status", "Approved"],
    ["Commission", `${demoVendorStore.commissionPct}%`],
    ["Contact phone", "01711000111"],
    ["Account email", "owner@dhaka-gadget.example.com"],
    ["Applied", "2026-11-14"],
    ["Approved", "2026-11-16"],
  ];
  return (
    <VendorShell storeName={name} active="settings" title="Store Settings">
      <section className="portal-panel">
        <dl className="settings-list">
          {rows.map(([label, value]) => (
            <div className="settings-list__row" key={label}>
              <dt className="settings-list__label">{label}</dt>
              <dd className="settings-list__value">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="portal-panel__note">These details are read-only here. To change your store name, URL or commission, contact an admin.</p>
      </section>
    </VendorShell>
  );
}
