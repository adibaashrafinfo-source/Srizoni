import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PLATFORM_SETTING_KEYS, moneyOrEmpty, type PlatformSettingKey } from "@/lib/site-config";

/**
 * Shop settings edited on Admin > Settings (UI-15): the numbers customers pay to
 * and the free-delivery amount. Stored in the same SiteSetting table the storefront
 * reads (loadSiteContent), but saved on their own so they never travel with the
 * storefront copy.
 *
 * Mobile-wallet numbers are Bangladesh mobile numbers (bKash and Nagad both are).
 * An empty value hides that method's payment instructions on the customer's order page.
 */

const BD_MOBILE = /^(\+?88)?01[3-9]\d{8}$/;

const walletNumber = z
  .string()
  .trim()
  .refine((v) => v === "" || BD_MOBILE.test(v), "Enter a Bangladesh mobile number like 01712345678, or leave empty.")
  .transform((v) => v.replace(/^(\+?88)/, ""));

export const platformSettingsSchema = z
  .object({
    "pay.bkash.number": walletNumber,
    "pay.nagad.number": walletNumber,
    "delivery.freeOver": moneyOrEmpty,
  })
  .strict();

export type PlatformSettings = z.infer<typeof platformSettingsSchema>;

/** Callers must check admin and demo mode first. Saves only the platform keys, in one transaction. */
export async function savePlatformSettings(values: PlatformSettings) {
  await prisma.$transaction(
    PLATFORM_SETTING_KEYS.map((key: PlatformSettingKey) =>
      prisma.siteSetting.upsert({
        where: { key },
        create: { key, value: values[key] },
        update: { value: values[key] },
      }),
    ),
  );
}

/**
 * Whether each integration the server reads from its environment is configured.
 * Only ever true/false, plus the commission percentage, which is not a secret.
 * Values are never returned, so nothing sensitive can reach the page.
 */
export type EnvStatus = { name: string; purpose: string; set: boolean; used: boolean; required: boolean };

export function readEnvStatus(env: NodeJS.ProcessEnv = process.env): EnvStatus[] {
  const isSet = (name: string) => (env[name] ?? "").trim() !== "";
  return [
    { name: "DATABASE_URL", purpose: "The MySQL database. Without it the site runs as a read-only preview.", set: isSet("DATABASE_URL"), used: true, required: true },
    { name: "NEXTAUTH_SECRET", purpose: "Signs login sessions. Must be a long random string.", set: isSet("NEXTAUTH_SECRET"), used: true, required: true },
    { name: "NEXTAUTH_URL", purpose: "The public address of the site, for login redirects.", set: isSet("NEXTAUTH_URL"), used: true, required: true },
    { name: "DEFAULT_COMMISSION_PERCENT", purpose: "Commission for stores with no override of their own.", set: isSet("DEFAULT_COMMISSION_PERCENT"), used: true, required: false },
    { name: "BKASH_APP_KEY", purpose: "bKash merchant API. Payments are verified by hand until this is connected.", set: isSet("BKASH_APP_KEY"), used: false, required: false },
    { name: "BKASH_APP_SECRET", purpose: "bKash merchant API.", set: isSet("BKASH_APP_SECRET"), used: false, required: false },
    { name: "NAGAD_MERCHANT_ID", purpose: "Nagad merchant API. Payments are verified by hand until this is connected.", set: isSet("NAGAD_MERCHANT_ID"), used: false, required: false },
    { name: "SMTP_HOST", purpose: "Outgoing mail server (your cPanel mailbox). Without the four mail settings, password-reset emails are off.", set: isSet("SMTP_HOST"), used: true, required: false },
    { name: "SMTP_USER", purpose: "Mailbox login, e.g. no-reply@yourdomain.com.", set: isSet("SMTP_USER"), used: true, required: false },
    { name: "SMTP_PASS", purpose: "Mailbox password.", set: isSet("SMTP_PASS"), used: true, required: false },
    { name: "MAIL_FROM", purpose: "The From address on emails, e.g. Srizoni.com <no-reply@yourdomain.com>.", set: isSet("MAIL_FROM"), used: true, required: false },
    { name: "STEADFAST_API_KEY", purpose: "Steadfast courier. Without the two Steadfast keys the Book courier button on an order stays off.", set: isSet("STEADFAST_API_KEY"), used: true, required: false },
    { name: "STEADFAST_SECRET_KEY", purpose: "Steadfast courier.", set: isSet("STEADFAST_SECRET_KEY"), used: true, required: false },
  ];
}

/** The platform default commission as checkout reads it (env, else 10), and whether the env value is usable. */
export function readDefaultCommission(env: NodeJS.ProcessEnv = process.env): { pct: number; valid: boolean; fromEnv: boolean } {
  const raw = (env.DEFAULT_COMMISSION_PERCENT ?? "").trim();
  if (raw === "") return { pct: 10, valid: true, fromEnv: false };
  const n = Number(raw);
  const valid = Number.isFinite(n) && n >= 0 && n <= 100;
  return { pct: valid ? n : 10, valid, fromEnv: true };
}
