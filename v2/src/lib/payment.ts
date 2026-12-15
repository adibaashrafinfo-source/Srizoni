import { z } from "zod";

/** The transaction id from the bKash / Nagad SMS and the number it was sent from. */
export const referenceRule = z
  .string()
  .trim()
  .min(6, "Enter the transaction ID from the bKash or Nagad message.")
  .max(40)
  .regex(/^[A-Za-z0-9]+$/, "The transaction ID has letters and digits only.")
  .transform((v) => v.toUpperCase());

export const senderRule = z
  .string()
  .trim()
  .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter the mobile number you paid from, like 01712345678.")
  .transform((v) => v.replace(/^\+?88/, ""));

export const WALLETS = ["bkash", "nagad"] as const;
export const isWallet = (m: string) => (WALLETS as readonly string[]).includes(m);

/** Merchant numbers customers send money to. Public, non-secret; set in the hosting panel. */
export function paymentInfo(env: NodeJS.ProcessEnv = process.env) {
  return { bkash: env.BKASH_NUMBER?.trim() || null, nagad: env.NAGAD_NUMBER?.trim() || null };
}
