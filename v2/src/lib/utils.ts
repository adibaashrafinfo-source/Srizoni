/** BDT with the taka sign and Indian digit grouping: ৳1,299  ৳25,999 */
export function formatPrice(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-IN")}`;
}

/** 18400 -> "18K+", 950 -> "950" */
export function formatSold(n: number): string {
  if (n >= 1000) return `${Math.floor(n / 1000)}K+`;
  return String(n);
}

export function discountPercent(price: number, original: number): number {
  if (!original || original <= price) return 0;
  return Math.round(((original - price) / original) * 100);
}

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
