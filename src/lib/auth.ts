import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_AUTH_SECRET } from "@/lib/demo";
import { RULES, clientIp, consume, refund, reset } from "@/lib/rate-limit";

// Role-based auth: one login form, role decided by what's in the DB.
// Vendor accounts only work once Vendor.status === "APPROVED".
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

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = (user as any).role;
      return token;
    },
    async session({ session, token }) {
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
