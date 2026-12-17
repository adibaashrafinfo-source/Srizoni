"use client";
import { Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/store/langStore";

export default function LanguageSelector({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const value = mounted ? lang : "en";
  useEffect(() => { if (mounted) document.documentElement.lang = lang; }, [lang, mounted]);
  return (
    <label className={`inline-flex items-center gap-1 ${className}`}>
      <Globe size={14} aria-hidden />
      <span className="sr-only">Language</span>
      <select value={value} onChange={(e) => setLang(e.target.value as "en" | "bn")} className="cursor-pointer bg-transparent text-[12px] font-semibold outline-none [&>option]:text-srizoni-ink">
        <option value="en">English</option>
        <option value="bn">বাংলা</option>
      </select>
    </label>
  );
}
