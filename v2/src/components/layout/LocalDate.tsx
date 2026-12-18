"use client";
import { useEffect, useState } from "react";
import { useLang } from "@/store/langStore";

type Style = "date" | "datetime" | "short";
const OPTS: Record<Style, Intl.DateTimeFormatOptions> = {
  date: { day: "numeric", month: "short", year: "numeric" },
  datetime: { dateStyle: "medium", timeStyle: "short" },
  short: { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
};

/** A date in the shopper's language (Bangla digits and month names when বাংলা is selected). Pass an ISO string or Date. */
export default function LocalDate({ value, style = "date" }: { value: string | Date; style?: Style }) {
  const lang = useLang((s) => s.lang);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const d = typeof value === "string" ? new Date(value) : value;
  const locale = mounted && lang === "bn" ? "bn-BD" : "en-GB";
  return <time dateTime={d.toISOString()} suppressHydrationWarning>{d.toLocaleString(locale, OPTS[style])}</time>;
}
