"use client";
import { useEffect, useState } from "react";
import { translate } from "@/lib/i18n";
import { useLang } from "@/store/langStore";

export type Vars = Record<string, string | number>;

/** Returns t(key, vars?). `{name}` placeholders are filled from vars. Renders English until mounted so server and client markup match. */
export function useT() {
  const lang = useLang((s) => s.lang);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (key: string, vars?: Vars) => {
    const text = translate(mounted ? lang : "en", key);
    return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
  };
}
