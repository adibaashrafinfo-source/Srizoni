"use client";
import { useEffect, useState } from "react";
import { translate } from "@/lib/i18n";
import { useLang } from "@/store/langStore";

/** Returns t(). Renders English until mounted so server and client markup match. */
export function useT() {
  const lang = useLang((s) => s.lang);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (key: string) => translate(mounted ? lang : "en", key);
}
