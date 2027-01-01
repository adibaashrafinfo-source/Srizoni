/**
 * One sign-in for everyone: after signing in, each role lands on its own home.
 * admin -> /admin, seller -> /seller, hub staff -> /hub, customer -> stays where they were (or the page they asked for).
 */
export function roleHome(role: string | null | undefined, fallback = "/"): string {
  if (role === "admin") return "/admin";
  if (role === "seller") return "/seller";
  if (role === "hub_staff") return "/hub";
  return safeNext(fallback);
}

/** Only same-site paths, so a crafted ?next= can never send someone to another website. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/";
}
