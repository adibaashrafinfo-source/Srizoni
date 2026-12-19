export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { isDemo } from "@/lib/demo/mode";

/**
 * Design-preview mode only: "View as customer / shop" switch. Sets (or clears) a cookie that makes the browser
 * session look signed in as the sample shopper, so cart → checkout → account can be reviewed without a database.
 * No real account exists and nothing is stored; with a real DATABASE_URL this route does not exist.
 */
export function GET(req: Request) {
  if (!isDemo) return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  const next = url.searchParams.get("next") ?? "/";
  const safe = next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/";
  // A relative Location keeps the browser on the host it came from (behind a proxy, url.origin can be an internal address).
  const res = new NextResponse(null, { status: 303, headers: { Location: safe } });
  if (url.searchParams.get("role") === "customer") res.cookies.set("srz_preview", "customer", { path: "/", sameSite: "lax", httpOnly: true, maxAge: 60 * 60 * 24 });
  else res.cookies.delete("srz_preview");
  return res;
}
