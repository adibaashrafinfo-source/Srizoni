import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { isDemoMode, DEMO_AUTH_SECRET } from "@/lib/demo";

// Route guard: /vendor/* needs role VENDOR, /admin/* needs role ADMIN.
// Wrong role -> bounced to home instead of 403ing silently.
export default withAuth(
  function middleware(req) {
    const role = (req.nextauth.token as any)?.role;
    const path = req.nextUrl.pathname;

    // Read-only design preview: with no database there are no accounts, so the
    // admin panel, vendor portal and customer dashboard open on sample data. Never
    // true once DATABASE_URL is set; the /api routes keep their own session checks.
    if (isDemoMode && (path.startsWith("/admin") || path.startsWith("/vendor") || path.startsWith("/account"))) {
      return NextResponse.next();
    }

    if (path.startsWith("/vendor") && role !== "VENDOR") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (path.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        if (isDemoMode && /^\/(admin|vendor|account)(\/|$)/.test(req.nextUrl.pathname)) return true;
        return !!token;
      },
    },
    // Same sign-in page as authOptions. Without this the guard sends logged-out
    // visitors to next-auth's generic page instead of our /login (which also
    // honours ?callbackUrl= so they land back where they were going).
    pages: { signIn: "/login" },
    // Same fallback as authOptions: preview mode has no accounts to sign in to.
    secret: process.env.NEXTAUTH_SECRET ?? (isDemoMode ? DEMO_AUTH_SECRET : undefined),
  }
);

export const config = {
  // /vendor/apply is the public self-signup page — it must stay reachable by
  // logged-out visitors and by customers, otherwise nobody can ever become a
  // vendor (the header "Sell on our platform" and footer "Become a Vendor"
  // links both point at it). Everything else under /vendor stays guarded.
  // /account needs any signed-in user; it has no role check.
  matcher: ["/vendor/((?!apply).*)", "/admin/:path*", "/account/:path*"],
};
