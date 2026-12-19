type Style = "date" | "datetime" | "short";
const OPTS: Record<Style, Intl.DateTimeFormatOptions> = {
  date: { day: "numeric", month: "short", year: "numeric" },
  datetime: { dateStyle: "medium", timeStyle: "short" },
  short: { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
};

/** A date such as "14 Dec 2026" (en-GB). Pass an ISO string or Date. */
export default function LocalDate({ value, style = "date" }: { value: string | Date; style?: Style }) {
  const d = typeof value === "string" ? new Date(value) : value;
  return <time dateTime={d.toISOString()} suppressHydrationWarning>{d.toLocaleString("en-GB", OPTS[style])}</time>;
}
