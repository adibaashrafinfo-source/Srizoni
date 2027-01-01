"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { useToast } from "@/store/toastStore";

type Staff = { id: number; name: string; email: string; phone: string | null };
const field = "mt-1 h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[14px] outline-none focus:border-dash-accent";
const lab = "block text-[13px] font-semibold text-dash-ink";
const EMPTY = { name: "", email: "", phone: "", password: "" };

/** Who can sign in to this hub's desk. */
export default function HubStaff({ hubId, staff }: { hubId: number; staff: Staff[] }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [edit, setEdit] = useState<number | null>(null);
  const [pw, setPw] = useState("");
  const [removing, setRemoving] = useState<number | null>(null);
  const text = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function call(url: string, method: string, body: unknown, done: string) {
    setBusy(true);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) { show(data?.error ?? "Could not save", "error"); return false; }
    show(done);
    router.refresh();
    return true;
  }

  return (
    <div className="space-y-3">
      {staff.length ? (
        <ul className="divide-y divide-dash-line">
          {staff.map((s) => (
            <li key={s.id} className="py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-bold">{s.name}</p><p className="truncate text-[12px] text-dash-muted">{s.email}{s.phone ? ` · ${s.phone}` : ""}</p></div>
                <button type="button" onClick={() => { setEdit(edit === s.id ? null : s.id); setPw(""); setRemoving(null); }} aria-expanded={edit === s.id} className={btn("secondary", "sm")}>New password</button>
                {removing === s.id ? (
                  <button type="button" disabled={busy} onClick={() => call(`/api/admin/staff/${s.id}`, "DELETE", null, "Access removed")} className={btn("danger", "sm")}>Yes, remove {s.name.split(" ")[0]}</button>
                ) : <button type="button" onClick={() => { setRemoving(s.id); setEdit(null); }} className={btn("danger", "sm")}>Remove access</button>}
              </div>
              {edit === s.id ? (
                <form onSubmit={async (e) => { e.preventDefault(); if (await call(`/api/admin/staff/${s.id}`, "PATCH", { password: pw }, "Password changed")) setEdit(null); }} className="mt-2 flex flex-wrap items-end gap-2">
                  <label className={`${lab} flex-1`}>New password<input className={field} type="password" autoComplete="new-password" minLength={8} maxLength={72} value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
                  <button type="submit" disabled={busy} className={btn("primary", "sm")}>Save password</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="text-[13px] text-dash-muted">Nobody can sign in for this hub yet.</p>}
      <form onSubmit={async (e) => { e.preventDefault(); if (await call(`/api/admin/hubs/${hubId}/staff`, "POST", { ...f, phone: f.phone || null }, "Sign-in created")) setF(EMPTY); }} className="grid gap-3 rounded-xl bg-dash-subtle p-3 sm:grid-cols-2" aria-label="Add hub staff">
        <label className={lab}>Name<input className={field} value={f.name} onChange={text("name")} required minLength={3} maxLength={100} /></label>
        <label className={lab}>Email (used to sign in)<input className={field} type="email" autoComplete="off" value={f.email} onChange={text("email")} required /></label>
        <label className={lab}>Mobile (optional)<input className={field} inputMode="tel" value={f.phone} onChange={text("phone")} pattern="01[0-9]{9}" title="11 digits, starting with 01" /></label>
        <label className={lab}>Password<input className={field} type="password" autoComplete="new-password" minLength={8} maxLength={72} value={f.password} onChange={text("password")} required /></label>
        <div className="sm:col-span-2"><button type="submit" disabled={busy} className={btn("accent", "sm")}>Create sign-in</button></div>
      </form>
    </div>
  );
}
