"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type SavedAddress = { id: string; label: string | null; name: string; phone: string; address: string; isDefault: boolean };

type FieldErrors = Record<string, string[] | undefined>;

/** Add or edit one address. Posts to /api/account/addresses (or PATCHes /[id] when editing). */
function AddressForm({ initial, onDone, onCancel, makeDefaultByDefault }: { initial?: SavedAddress; onDone: () => void; onCancel: () => void; makeDefaultByDefault: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const idp = initial ? `addr-${initial.id}` : "addr-new";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "");
    const body = { label: t("label"), name: t("name"), phone: t("phone"), address: t("address"), ...(f.get("isDefault") ? { isDefault: true } : {}) };
    try {
      const res = await fetch(initial ? `/api/account/addresses/${initial.id}` : "/api/account/addresses", {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save the address.");
        }
        return;
      }
      onDone();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }
  const err = (n: string) => (fieldErrors[n]?.[0] ? <p className="portal-form__hint is-error">{fieldErrors[n]?.[0]}</p> : null);

  return (
    <form className="portal-form address-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor={`${idp}-label`}>
            Label (optional)
          </label>
          <input className="portal-form__input" id={`${idp}-label`} name="label" maxLength={30} placeholder="Home, Office…" defaultValue={initial?.label ?? ""} />
          {err("label")}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor={`${idp}-name`}>
            Full name
          </label>
          <input className="portal-form__input" id={`${idp}-name`} name="name" maxLength={80} required defaultValue={initial?.name ?? ""} autoComplete="name" />
          {err("name")}
        </div>
      </div>
      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor={`${idp}-phone`}>
          Mobile number
        </label>
        <input className="portal-form__input" id={`${idp}-phone`} name="phone" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" required defaultValue={initial?.phone ?? ""} autoComplete="tel" />
        {err("phone")}
      </div>
      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor={`${idp}-address`}>
          Full address
        </label>
        <textarea className="portal-form__input" id={`${idp}-address`} name="address" rows={3} required placeholder="House, road, area, district" defaultValue={initial?.address ?? ""} />
        {err("address")}
      </div>
      {initial?.isDefault ? null : (
        <label className="address-form__check">
          <input type="checkbox" name="isDefault" defaultChecked={makeDefaultByDefault} /> Use as my default address
        </label>
      )}
      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Saving…" : initial ? "Save changes" : "Save address"}
        </button>
        <button type="button" className="btn btn--outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** The list of saved addresses with add, edit, make default and delete. Everything goes through /api/account/addresses. */
export default function AddressManager({ addresses, max }: { addresses: SavedAddress[]; max: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(id: string, init: RequestInit) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/account/addresses/${id}`, { headers: { "Content-Type": "application/json" }, ...init });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not change the address.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  const done = () => {
    setEditing(null);
    router.refresh();
  };

  return (
    <div className="address-list">
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}

      {addresses.length === 0 && editing !== "new" ? <p className="portal-panel__empty">You have no saved addresses yet. Add one and checkout will offer it.</p> : null}

      <ul className="address-list__items">
        {addresses.map((a) => (
          <li key={a.id} className={a.isDefault ? "address-card is-default" : "address-card"}>
            {editing === a.id ? (
              <AddressForm initial={a} onDone={done} onCancel={() => setEditing(null)} makeDefaultByDefault={false} />
            ) : (
              <>
                <div className="address-card__head">
                  <strong>{a.label || "Address"}</strong>
                  {a.isDefault ? <span className="address-card__badge">Default</span> : null}
                </div>
                <p className="address-card__who">
                  {a.name} · {a.phone}
                </p>
                <p className="address-card__text">{a.address}</p>
                <div className="address-card__actions">
                  <button type="button" className="btn btn--outline btn--small" onClick={() => setEditing(a.id)} disabled={busyId === a.id}>
                    Edit
                  </button>
                  {a.isDefault ? null : (
                    <button type="button" className="btn btn--outline btn--small" onClick={() => call(a.id, { method: "PATCH", body: JSON.stringify({ isDefault: true }) })} disabled={busyId === a.id}>
                      Make default
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--outline btn--small"
                    onClick={() => {
                      if (window.confirm("Delete this address? Orders you already placed are not affected.")) void call(a.id, { method: "DELETE" });
                    }}
                    disabled={busyId === a.id}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {editing === "new" ? (
        <div className="address-card">
          <AddressForm onDone={done} onCancel={() => setEditing(null)} makeDefaultByDefault={addresses.length === 0} />
        </div>
      ) : addresses.length < max ? (
        <button type="button" className="btn btn--primary" onClick={() => setEditing("new")}>
          Add an address
        </button>
      ) : (
        <p className="portal-form__hint">You have saved the most addresses allowed ({max}). Delete one to add another.</p>
      )}
    </div>
  );
}
