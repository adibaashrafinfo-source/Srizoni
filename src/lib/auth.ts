import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_AUTH_SECRET } from "@/lib/demo";
import { RULES, clientIp, consume, refund, reset } from "@/lib/rate-limit";

// What the last check of a sign-in decided. Kept beside the token, never inside it:
// the token is written back to the browser, and a passing database hiccup must not
// get stored there as if the person had been signed out.
const verdicts = new WeakMap<object, "ok" | "revoked" | "unknown">();

// Role-based auth: one login form, role decided by what's in the DB.
// Vendor accounts only work once Vendor.status === "APPROVED".
//
// A sign-in is a signed token in a cookie, so it cannot be taken back from the
// server. Instead each token remembers User.sessionVersion as it was at sign-in,
// and every use compares it with the account's current number. Changing or
// resetting the password raises that number, which ends every older sign-in.
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  // Preview mode has no users, so a fixed secret only keeps next-auth from
  // refusing to start; a real deployment must set NEXTAUTH_SECRET.
  secret: process.env.NEXTAUTH_SECRET ?? (isDemoMode ? DEMO_AUTH_SECRET : undefined),
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;
        if (isDemoMode) return null; // no accounts exist in preview mode

        // Password-guessing limits (see rate-limit.ts). Counted before the
        // password is checked, so a burst of parallel guesses is capped too.
        // Keyed on the lower-cased email so "A@x.com" and "a@x.com" share a counter.
        const ip = clientIp(req?.headers ?? {});
        const email = credentials.email.trim().toLowerCase().slice(0, 254);
        const pairKey = `${ip}|${email}`;
        const allowed =
          consume("login-pair", pairKey, RULES.loginPair).ok &&
          consume("login-ip", ip, RULES.loginIp).ok &&
          consume("login-email", email, RULES.loginEmail).ok;
        if (!allowed) throw new Error("TOO_MANY_ATTEMPTS");

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: { vendor: true },
        });
        if (!user) return null;

        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;

        // A correct password gives its attempt back, so people who sign in
        // normally (or share a network address) never run into the limits.
        reset("login-pair", pairKey);
        refund("login-ip", ip);
        refund("login-email", email);

        if (user.role === "VENDOR" && user.vendor?.status !== "APPROVED") {
          // Pending/rejected vendors can't log in to the dashboard yet.
          throw new Error("VENDOR_NOT_APPROVED");
        }

        return { id: user.id, name: user.name, email: user.email, role: user.role, sv: user.sessionVersion } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
        token.sv = (user as any).sv ?? 0;
        verdicts.set(token, "ok");
        return token;
      }
      if (isDemoMode) {
        verdicts.set(token, "ok");
        return token;
      }
      // Tokens issued before this check existed carry no number; they count as 0,
      // which is every account's starting value, so nobody is signed out by the upgrade.
      const issued = typeof token.sv === "number" ? token.sv : 0;
      try {
        const current = token.sub
          ? await prisma.user.findUnique({ where: { id: token.sub }, select: { sessionVersion: true, role: true } })
          : null;
        // A deleted account has no current number, so its sign-ins end too.
        const ok = !!current && current.sessionVersion === issued;
        // The role is read afresh too, so an admin who is demoted loses access at once
        // instead of keeping whatever the token said at sign-in.
        if (ok && current) token.role = current.role;
        verdicts.set(token, ok ? "ok" : "revoked");
      } catch (err) {
        // Cannot tell. Treat this one request as signed out (never trust an
        // unchecked token), but leave the cookie alone so the person is not
        // logged out for good by a short database outage.
        console.error("session check failed:", err instanceof Error ? err.message : "unknown error");
        verdicts.set(token, "unknown");
      }
      return token;
    },
    async session({ session, token }) {
      // An empty session is what getServerSession() and /api/auth/session turn into "not signed in".
      if (verdicts.get(token) !== "ok") return {} as any;
      if (session.user) {
        (session.user as any).role = token.role;
        // token.sub is the User.id set by authorize(). /api/checkout needs it
        // so the buyer comes from the session rather than the request body.
        (session.user as any).id = token.sub;
      }
      return session;
    },
  },
};
