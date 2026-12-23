"use client";
import { useState } from "react";

export default function CopyId({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* the id is on screen to copy by hand */ }
  }
  return <button type="button" onClick={copy} className="ml-2 rounded border border-[#ccc] px-1.5 text-[11px] font-semibold text-srizoni-muted hover:bg-srizoni-bg">{done ? "Copied" : "Copy"}</button>;
}
