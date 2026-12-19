import { fill, type Vars } from "@/lib/text";

export type { Vars };

/** Copy helper: returns `t(text, vars?)`, which fills `{name}` placeholders. (The shop is English-only.) */
export function useT() {
  return (text: string, vars?: Vars) => fill(text, vars);
}
