import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { RULES, clientIp, consume, reset } from "@/lib/rate-limit";

const credentialsSchema = z.object({ identifier: z.string().min(3).max(190), password: z.string().min(1).max(200) });

/** Social providers are only registered when the host has their keys set (entered in the hosting panel, never in code). */
const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email or phone",
    credentials: { identifier: { label: "Email or phone", type: "text" }, password: { label: "Password", type: "password" } },
    async authorize(raw, req) {
      const parsed = credentialsSchema.safeParse(raw);
      if (!parsed.success) return null;
      const id = parsed.data.identifier.trim().toLowerCase();
      // Password-guessing limits: one address vs one account, one address vs many accounts, many addresses vs one account.
      // Every attempt counts up front (parallel guesses cannot slip through); a good login gives its attempt back.
      const ip = clientIp((req?.headers ?? {}) as Record<string, string | string[] | undefined>);
      const gates = [consume("loginPair", `${ip}|${id}`, RULES.loginPair), consume("loginIp", ip, RULES.loginIp), consume("loginEmail", id, RULES.loginEmail)];
      if (gates.some((g) => !g.ok)) return null;
      const user = await db.user.findFirst({ where: { OR: [{ email: id }, { phone: parsed.data.identifier.trim() }] } });
      if (!user || !user.passwordHash) return null;
      const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!ok) return null;
      reset("loginPair", `${ip}|${id}`);
      return { id: String(user.id), name: user.name, email: user.email, role: user.role };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(GoogleProvider({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }));
}
if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
  providers.push(FacebookProvider({ clientId: process.env.FACEBOOK_CLIENT_ID, clientSecret: process.env.FACEBOOK_CLIENT_SECRET }));
}

export const socialEnabled = {
  google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  facebook: Boolean(process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET),
};

export const authOptions: NextAuthOptions = {
  providers,
  // Preview mode has no real sign-ins; a fixed throwaway secret just keeps the session endpoint from erroring.
  ...(isDemo && !process.env.NEXTAUTH_SECRET ? { secret: "design-preview-only-not-a-secret" } : {}),
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/signin" },
  callbacks: {
    async signIn({ user, account }) {
      if (account && account.provider !== "credentials") {
        if (!user.email) return false;
        const email = user.email.toLowerCase();
        const existing = await db.user.findUnique({ where: { email } });
        if (existing) {
          if (!existing.avatarUrl && user.image) await db.user.update({ where: { id: existing.id }, data: { avatarUrl: user.image } });
        } else {
          await db.user.create({ data: { email, name: user.name ?? email.split("@")[0], avatarUrl: user.image ?? null, role: "customer" } });
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      // First sign-in: resolve our own user row so the token carries our integer id and role.
      const email = user?.email?.toLowerCase();
      if (email) {
        const row = await db.user.findUnique({ where: { email } });
        if (row) {
          token.uid = row.id;
          token.sv = row.sessionVersion;
        }
      }
      // Re-read the role on every token refresh so an approval/demotion takes effect without signing out and in again.
      if (token.uid) {
        const row = await db.user.findUnique({ where: { id: token.uid }, select: { role: true, sessionVersion: true } });
        // A password reset or account deletion bumps sessionVersion: older sign-ins stop working at once.
        if (row && row.sessionVersion === token.sv) token.role = row.role;
        else {
          delete token.uid;
          delete token.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      // A token that lost its id (password reset / account deletion elsewhere) is no longer a sign-in at all.
      if (!token.uid) {
        delete (session as { user?: unknown }).user;
        return session;
      }
      if (session.user) {
        session.user.id = token.uid as number | undefined;
        session.user.role = token.role as string | undefined;
      }
      return session;
    },
  },
};
