"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useUi } from "@/store/uiStore";

export default function SignInPage() {
  const open = useUi((s) => s.openSignIn);
  useEffect(() => open(), [open]);
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-10 text-center">
      <h1 className="text-[22px] font-extrabold text-srizoni-navy">Sign in</h1>
      <button onClick={open} className="mt-4 rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark">Open sign in</button>
      <p className="mt-4 text-[13px] text-srizoni-muted">New here? <Link href="/register" className="font-semibold">Create an account</Link></p>
    </div>
  );
}
