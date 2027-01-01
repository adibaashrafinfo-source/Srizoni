export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { isDemo } from "@/lib/demo/mode";
import { DEMO_LOGINS } from "@/lib/demo/logins";

/**
 * Design-preview mode only: the demo logins and the "View as customer / shop" switch. Sets (or clears) a cookie that
 * makes the browser session look signed in as the sample shopper, seller, hub staff or admin, without a database.
 * No real account exists and nothing is stored; with a real DATABASE_URL this route does not exist.
 */
export function GET(req: Request) {
  if (!isDemo) return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  const next = url.searchParams.get("next") ?? "/";
  const safe = next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/";
  // A relative Location keeps the browser on the host it came from (behind a proxy, url.origin can be an internal address).
  const res = new NextResponse(null, { status: 303, headers: { Location: safe } });
  const role = DEMO_LOGINS.find((d) => d.role === url.searchParams.get("role"))?.role;
  if (role) res.cookies.set("srz_preview", role, { path: "/", sameSite: "lax", httpOnly: true, maxAge: 60 * 60 * 24 });
  else res.cookies.delete("srz_preview");
  return res;
}
