import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { passwordRule } from "@/lib/account-input";
import { mailConfig } from "@/lib/mailer";

/**
 * "Forgot password" by email (UI-18).
 *
 *  - The emailed token is 32 random bytes. Only its SHA-256 is stored, so a copy
 *    of the database cannot be used to reset anyone's password.
 *  - A link works once and for RESET_TTL_MINUTES.
 *  - The link is built from NEXTAUTH_URL, never from the request's Host header,
 *    so a forged Host cannot make us email a link to somebody else's site.
 */

import { RESET_TTL_MINUTES } from "@/lib/password-reset-ttl";

export { RESET_TTL_MINUTES };
export const RESET_TTL_MS = RESET_TTL_MINUTES * 60_000;

/** 43 URL-safe characters = 32 bytes. */
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function newResetToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email.").max(191) }).strict();

export const resetSchema = z
  .object({
    token: z.string().regex(TOKEN, "This reset link is not valid."),
    password: passwordRule,
  })
  .strict();

/** The site's own address from NEXTAUTH_URL, or null if it is missing or not https (http only for this machine). */
export function siteOrigin(env: NodeJS.ProcessEnv = process.env): string | null {
  try {
    const u = new URL((env.NEXTAUTH_URL ?? "").trim());
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol === "https:" || (u.protocol === "http:" && local)) return u.origin;
  } catch {
    /* not a URL */
  }
  return null;
}

export function resetLink(token: string, env: NodeJS.ProcessEnv = process.env): string | null {
  const origin = siteOrigin(env);
  return origin ? `${origin}/reset-password?token=${token}` : null;
}

/** Reset by email works only when mail is set up and the site address is known. */
export function resetEmailAvailable(env: NodeJS.ProcessEnv = process.env): boolean {
  return mailConfig(env) !== null && siteOrigin(env) !== null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function resetEmail(name: string, link: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const text = [
    `Hi ${first},`,
    "",
    "We received a request to reset the password for your Srizoni.com account.",
    `Open this link within ${RESET_TTL_MINUTES} minutes to choose a new password:`,
    "",
    link,
    "",
    "If you did not ask for this, you can ignore this email. Your password will not change.",
  ].join("\n");
  const html = [
    `<p>Hi ${esc(first)},</p>`,
    "<p>We received a request to reset the password for your Srizoni.com account.</p>",
    `<p>Open this link within ${RESET_TTL_MINUTES} minutes to choose a new password:</p>`,
    `<p><a href="${esc(link)}">${esc(link)}</a></p>`,
    "<p>If you did not ask for this, you can ignore this email. Your password will not change.</p>",
  ].join("\n");
  return { subject: "Reset your Srizoni.com password", text, html };
}

export function passwordChangedEmail(name: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const text = [
    `Hi ${first},`,
    "",
    "The password for your Srizoni.com account was just changed.",
    "If this was you, there is nothing more to do. If it was not, reset your password again right away and contact us.",
  ].join("\n");
  const html = [
    `<p>Hi ${esc(first)},</p>`,
    "<p>The password for your Srizoni.com account was just changed.</p>",
    "<p>If this was you, there is nothing more to do. If it was not, reset your password again right away and contact us.</p>",
  ].join("\n");
  return { subject: "Your Srizoni.com password was changed", text, html };
}
