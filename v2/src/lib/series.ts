/** Daily buckets in Dhaka time for the dashboard charts: this period and the same-length period before it. */
const DAY = 86_400_000;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dhakaKey = (t: number) => new Date(t + 6 * 3_600_000).toISOString().slice(0, 10);

export function windows(days: number, now = Date.now()) {
  // Start of today in Dhaka, then back `days - 1` days, so the period includes today.
  const todayStart = Date.parse(`${dhakaKey(now)}T00:00:00+06:00`);
  const start = todayStart - (days - 1) * DAY;
  return { start: new Date(start), prevStart: new Date(start - days * DAY), now: new Date(now) };
}

export function daily<T>(rows: T[], at: (r: T) => Date, value: (r: T) => number, days: number, now = Date.now()) {
  const { start } = windows(days, now);
  const s = start.getTime();
  const cur = Array(days).fill(0) as number[], prev = Array(days).fill(0) as number[];
  const labels = Array.from({ length: days }, (_, i) => { const k = dhakaKey(s + i * DAY); return `${Number(k.slice(8))} ${MON[Number(k.slice(5, 7)) - 1]}`; });
  for (const r of rows) {
    const t = at(r).getTime();
    const i = Math.floor((Date.parse(`${dhakaKey(t)}T00:00:00+06:00`) - s) / DAY);
    if (i >= 0 && i < days) cur[i] += value(r);
    else if (i < 0 && i >= -days) prev[i + days] += value(r);
  }
  return { labels, cur, prev, sum: cur.reduce((a, b) => a + b, 0), prevSum: prev.reduce((a, b) => a + b, 0) };
}

/** "5 min ago", "3 h ago", "2 days ago", then the date. */
export function ago(d: Date, now = Date.now()) {
  const m = Math.round((now - d.getTime()) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const dd = Math.round(h / 24);
  if (dd < 7) return `${dd} day${dd === 1 ? "" : "s"} ago`;
  const k = dhakaKey(d.getTime());
  return `${Number(k.slice(8))} ${MON[Number(k.slice(5, 7)) - 1]}`;
}
