import { bdDayEnd, bdDayStart, toBdDay } from "@/lib/coupon-input";

/**
 * Date ranges for Admin > Reports (UI-13). Days are Bangladesh calendar days
 * (UTC+6), the same as coupon dates, so "today" and the daily chart match what
 * the shop's owner sees on a clock in Dhaka whatever timezone the server runs in.
 *
 * Pure functions only: the page and the CSV download both call them, and they
 * are unit-tested without a database.
 */

export const REPORT_RANGES = [
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
  { key: "month", label: "This month" },
  { key: "lastmonth", label: "Last month" },
] as const;

export type ReportRangeKey = (typeof REPORT_RANGES)[number]["key"];
export const DEFAULT_RANGE: ReportRangeKey = "30d";

export type ReportRange = {
  key: ReportRangeKey;
  label: string;
  /** First instant included. */
  from: Date;
  /** Last instant included. */
  to: Date;
  /** Every Bangladesh day in the range, "YYYY-MM-DD", oldest first. */
  days: string[];
};

export function parseRangeKey(value: unknown): ReportRangeKey {
  return REPORT_RANGES.some((r) => r.key === value) ? (value as ReportRangeKey) : DEFAULT_RANGE;
}

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(first: string, last: string): string[] {
  const out: string[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) out.push(d);
  return out;
}

export function resolveRange(key: ReportRangeKey, now: Date = new Date()): ReportRange {
  const today = toBdDay(now);
  const label = REPORT_RANGES.find((r) => r.key === key)!.label;
  let first: string;
  let last = today;
  let to: Date = now;

  if (key === "7d") first = addDays(today, -6);
  else if (key === "30d") first = addDays(today, -29);
  else if (key === "90d") first = addDays(today, -89);
  else if (key === "month") first = `${today.slice(0, 8)}01`;
  else {
    // The whole previous month: from its 1st to the day before this month's 1st.
    const thisMonthFirst = `${today.slice(0, 8)}01`;
    last = addDays(thisMonthFirst, -1);
    first = `${last.slice(0, 8)}01`;
    to = bdDayEnd(last);
  }
  return { key, label, from: bdDayStart(first), to, days: daysBetween(first, last) };
}

/** Groups money (integer minor units) by Bangladesh day; days with no sales are 0. */
export function bucketByDay(rows: { createdAt: Date; minor: number }[], days: string[]): { day: string; minor: number }[] {
  const sums = new Map<string, number>(days.map((d) => [d, 0]));
  for (const r of rows) {
    const key = toBdDay(r.createdAt);
    if (sums.has(key)) sums.set(key, (sums.get(key) ?? 0) + r.minor);
  }
  return days.map((day) => ({ day, minor: sums.get(day) ?? 0 }));
}

/**
 * Makes a value safe for a spreadsheet CSV: quotes it when needed and defuses
 * cells that start with = + - @ (or tab/CR), which Excel would run as formulas.
 */
export function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Numbers we wrote ourselves are never formulas; only text can be.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
