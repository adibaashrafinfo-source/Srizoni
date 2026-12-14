/**
 * Where to send someone after signing in or registering. Only a path on this
 * site is ever used, never an absolute URL (or "//host") taken from the query string.
 */
export function safeCallbackPath(value: string | null | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}
