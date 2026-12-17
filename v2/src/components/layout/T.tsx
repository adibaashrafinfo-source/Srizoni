"use client";
import { useT } from "./useT";

/** Translated text for server components. */
export default function T({ k }: { k: string }) {
  const t = useT();
  return <>{t(k)}</>;
}
