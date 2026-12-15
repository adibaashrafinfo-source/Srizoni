"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Mark one Contact-form message handled (or open again), or delete it. Calls /api/admin/messages/[id]. */
export default function MessageActions({ messageId, handled }: { messageId: string; handled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(init: RequestInit) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/messages/${messageId}`, { headers: { "Content-Type": "application/json" }, ...init });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not change the message.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="listing-toggle">
      <button type="button" className="btn btn--outline" disabled={busy} onClick={() => run({ method: "PATCH", body: JSON.stringify({ handled: !handled }) })}>
        {busy ? "Saving…" : handled ? "Reopen" : "Mark handled"}
      </button>
      <button
        type="button"
        className="btn btn--outline"
        disabled={busy}
        onClick={() => {
          if (window.confirm("Delete this message for good?")) void run({ method: "DELETE" });
        }}
      >
        Delete
      </button>
      {error ? (
        <p className="portal-form__hint is-error" role="status">
          {error}
        </p>
      ) : null}
    </div>
  );
}
