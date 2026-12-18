"use client";
import { useT, type Vars } from "./useT";

/** Translated text for server components. Optional `v` fills `{name}` placeholders. */
export default function T({ k, v }: { k: string; v?: Vars }) {
  const t = useT();
  return <>{t(k, v)}</>;
}
