/** Class names for dashboard buttons, so a <Link> and a <button> look the same. Sizes keep a 44px target on phones. */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
const V: Record<Variant, string> = {
  primary: "bg-dash-cta text-dash-on-fill hover:bg-dash-cta-dark hover:text-dash-on-fill",
  accent: "bg-dash-accent text-dash-on-fill hover:bg-dash-accent/90 hover:text-dash-on-fill",
  secondary: "border border-dash-line bg-dash-surface text-dash-ink hover:border-dash-accent/40 hover:bg-dash-subtle hover:text-dash-ink",
  ghost: "text-dash-ink hover:bg-dash-subtle hover:text-dash-ink",
  danger: "border border-dash-danger/30 bg-dash-surface text-dash-danger hover:bg-dash-danger-soft hover:text-dash-danger",
};
export function btn(variant: Variant = "primary", size: "sm" | "md" = "md") {
  const s = size === "sm" ? "h-9 px-3 text-[13px] max-sm:h-11" : "h-11 px-5 text-[14px] sm:h-10";
  return `inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${s} ${V[variant]}`;
}
export const card = "rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs";
