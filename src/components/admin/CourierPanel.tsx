"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * One row per store parcel on an admin order: what the rider collects, the
 * courier's status, the tracking link, and Book / Refresh / Release. All of it
 * goes through POST /api/admin/orders/[id]/courier, which re-checks the rules.
 */

export type CourierRow = {
  vendorId: string;
  storeName: string;
  items: string;
  /** Cash the rider collects, already formatted. */
  collect: string;
  booking: {
    status: "pending" | "failed" | "booked" | "delivered" | "returned" | "cancelled";
    courierStatus: string | null;
    trackingCode: string | null;
    trackingUrl: string | null;
    lastError: string | null;
    syncedAt: string | null;
  } | null;
};

type Action = "book" | "refresh" | "release";

export default function CourierPanel({
  orderId,
  rows,
  configured,
  blockedReason,
  customerPhone,
}: {
  orderId: string;
  rows: CourierRow[];
  configured: boolean;
  /** Why booking is off for this order (wrong status, unpaid), or null. */
  blockedReason: string | null;
  customerPhone: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [needsPhone, setNeedsPhone] = useState<Record<string, boolean>>({});

  async function send(row: CourierRow, action: Action) {
    if (action === "release" && !window.confirm("Only release this parcel after you cancelled it with the courier. Then it can be booked again. Continue?")) return;
    setBusy(`${row.vendorId}:${action}`);
    setErrors((e) => ({ ...e, [row.vendorId]: "" }));
    try {
      const phone = (phones[row.vendorId] ?? "").trim();
      const res = await fetch(`/api/admin/orders/${orderId}/courier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, vendorId: row.vendorId, ...(action === "book" && phone ? { phone } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors((e) => ({ ...e, [row.vendorId]: typeof data.error === "string" ? data.error : "That did not work. Try again." }));
        if (data.field === "phone") setNeedsPhone((n) => ({ ...n, [row.vendorId]: true }));
        router.refresh(); // a failed attempt is recorded on the parcel
        return;
      }
      router.refresh();
    } catch {
      setErrors((e) => ({ ...e, [row.vendorId]: "Network error. Try again." }));
    } finally {
      setBusy(null);
    }
  }

  const stateLabel = (b: CourierRow["booking"]) => {
    if (!b) return "Not booked";
    if (b.status === "pending") return "Booking…";
    if (b.status === "failed") return "Failed";
    if (b.status === "cancelled") return "Cancelled";
    return b.courierStatus ? b.courierStatus.replace(/_/g, " ") : b.status;
  };

  return (
    <>
      {!configured ? (
        <p className="portal-form__hint is-error" role="status">
          The courier is not set up yet. Add STEADFAST_API_KEY and STEADFAST_SECRET_KEY on the server and these buttons turn on.
        </p>
      ) : blockedReason ? (
        <p className="portal-form__hint" role="status">
          {blockedReason}
        </p>
      ) : null}

      <ul className="courier-parcels">
        {rows.map((row) => {
          const b = row.booking;
          const canBook = configured && !blockedReason && (!b || b.status === "failed" || b.status === "cancelled" || b.status === "pending");
          const canRefresh = configured && !!b && b.status === "booked";
          const canRelease = !!b && (b.status === "booked" || b.status === "failed" || b.status === "pending");
          // A failed booking keeps its reason on the parcel, so do not show it twice.
          const err = b?.status === "failed" && b.lastError ? "" : errors[row.vendorId];
          return (
            <li className="courier-parcel" key={row.vendorId}>
              <h3 className="courier-parcel__store">{row.storeName}</h3>
              <p className="courier-parcel__items">{row.items}</p>
              <dl className="order-facts">
                <dt>Rider collects</dt>
                <dd>{row.collect}</dd>
                <dt>Courier</dt>
                <dd>
                  <span className={b && b.status === "failed" ? "status-pill is-warn" : "status-pill"}>{stateLabel(b)}</span>
                </dd>
                {b?.trackingCode ? (
                  <>
                    <dt>Tracking</dt>
                    <dd>
                      {b.trackingUrl ? (
                        <a className="data-table__link" href={b.trackingUrl} target="_blank" rel="noopener noreferrer">
                          {b.trackingCode}
                        </a>
                      ) : (
                        b.trackingCode
                      )}
                    </dd>
                  </>
                ) : null}
              </dl>
              {b?.status === "failed" && b.lastError ? (
                <p className="row-actions__error" role="status">
                  {b.lastError}
                </p>
              ) : null}
              <div className="row-actions">
                {canBook && needsPhone[row.vendorId] ? (
                  <>
                    <label className="sr-only" htmlFor={`phone-${row.vendorId}`}>
                      Customer mobile number
                    </label>
                    <input
                      id={`phone-${row.vendorId}`}
                      className="portal-form__input courier-parcel__input"
                      value={phones[row.vendorId] ?? ""}
                      onChange={(e) => setPhones((p) => ({ ...p, [row.vendorId]: e.target.value }))}
                      placeholder="Customer mobile 01XXXXXXXXX"
                      inputMode="tel"
                      autoComplete="off"
                      disabled={busy !== null}
                    />
                  </>
                ) : null}
                <div className="row-actions__buttons">
                  {canBook ? (
                    <button className="btn btn--primary btn--small" type="button" disabled={busy !== null} onClick={() => send(row, "book")}>
                      {busy === `${row.vendorId}:book` ? "Booking…" : b && b.status !== "cancelled" ? "Try again" : "Book courier"}
                    </button>
                  ) : null}
                  {canRefresh ? (
                    <button className="btn btn--outline btn--small" type="button" disabled={busy !== null} onClick={() => send(row, "refresh")}>
                      {busy === `${row.vendorId}:refresh` ? "Checking…" : "Refresh status"}
                    </button>
                  ) : null}
                  {canRelease ? (
                    <button className="btn btn--outline btn--small" type="button" disabled={busy !== null} onClick={() => send(row, "release")}>
                      Release parcel
                    </button>
                  ) : null}
                </div>
                {err ? (
                  <p className="row-actions__error" role="alert">
                    {err}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="portal-form__hint">
        Customer phone on the order: {customerPhone}. Moving the order to Shipped or Delivered is still done in Status above.
      </p>
    </>
  );
}
