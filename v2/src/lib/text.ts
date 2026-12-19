export type Vars = Record<string, string | number>;

/** Fills `{name}` placeholders in a piece of copy (`"Only {n} left"` + `{ n: 3 }`). */
export function fill(text: string, vars?: Vars): string {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}
