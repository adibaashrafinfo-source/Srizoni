import { fill, type Vars } from "@/lib/text";

/** Text with optional `{name}` placeholders, usable from server and client components. */
export default function T({ k, v }: { k: string; v?: Vars }) {
  return <>{fill(k, v)}</>;
}
