import { NextResponse, type NextRequest } from "next/server";

/** Design-preview mode only (no DATABASE_URL): every write to the API is refused with a plain message. */
export function middleware(req: NextRequest) {
  if (process.env.DATABASE_URL || req.method === "GET" || req.method === "HEAD") return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (pathname === "/api/orders") return NextResponse.next(); // answered with a sample order by the route itself
  if (pathname.startsWith("/api/auth/") && (pathname.endsWith("/signout") || pathname.endsWith("/_log"))) return NextResponse.next();
  return NextResponse.json({ error: "This is a design preview: sign-in, orders and saving are switched off." }, { status: 503 });
}

export const config = { matcher: "/api/:path*" };
