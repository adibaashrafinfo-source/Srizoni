import { NextResponse, type NextRequest } from "next/server";
import { DEMO_LOGINS } from "@/lib/demo/logins";

const PREVIEW_COOKIE = "srz_preview";

/**
 * Design-preview mode only (no DATABASE_URL):
 *  - GET /api/auth/session answers with the sample shopper, seller, hub staff or admin when the preview cookie names one,
 *    so the header, cart and checkout behave as if someone is signed in;
 *  - sign-out just clears that cookie;
 *  - every other write to the API is refused with a plain message.
 */
export function middleware(req: NextRequest) {
  if (process.env.DATABASE_URL && process.env.SRIZONI_FORCE_DEMO !== "1") return NextResponse.next();
  const { pathname } = req.nextUrl;

  if (pathname === "/api/auth/session" && req.method === "GET") {
    const demo = DEMO_LOGINS.find((d) => d.role === req.cookies.get(PREVIEW_COOKIE)?.value);
    if (!demo) return NextResponse.json({});
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    return NextResponse.json({ user: demo.user, expires });
  }
  if (pathname === "/api/auth/signout" && req.method === "POST") return NextResponse.json({ url: "/preview/as?role=shop&next=%2F" });

  if (req.method === "GET" || req.method === "HEAD") return NextResponse.next();
  if (pathname === "/api/spin") return NextResponse.next(); // the route shows a prize without saving it
  if (pathname === "/api/orders") return NextResponse.next(); // answered with a sample order by the route itself
  if (pathname.startsWith("/api/auth/") && pathname.endsWith("/_log")) return NextResponse.next();
  return NextResponse.json({ error: "This is a design preview: sign-in, orders and saving are switched off." }, { status: 503 });
}

export const config = { matcher: "/api/:path*" };
