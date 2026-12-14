import { z } from "zod";
import { passwordRule } from "@/lib/account-input";
import { BD_MOBILE_MESSAGE, normaliseBdMobile } from "@/lib/phone";

/**
 * Input rules for a store applying to sell (UI-23), kept next to the customer rules in
 * account-input.ts so both sign-ups behave alike:
 *
 *  - Email is trimmed and stored in lower case; the password follows the same 8 to 72 byte rule.
 *  - Phone must be a Bangladesh mobile number and is stored as 01XXXXXXXXX, on the user and on the store.
 *  - The store name is what shoppers see on every product and what is printed in emails, so
 *    it is one line of 2 to 60 characters with no control characters or line breaks and at least
 *    one letter or digit. Any script is fine (Bangla names are expected); runs of spaces become one.
 *  - The trade licence / NID reference is optional, at most 40 characters, no control characters.
 */

export const STORE_NAME_MAX = 60;
export const NID_MAX = 40;

// Control characters, line/paragraph separators, direction overrides and zero-width spaces are refused.
// The joiners U+200C and U+200D are allowed: Bangla conjunct letters are written with them.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/;

const person = z.string().trim().min(2, "Enter your name.").max(80, "Keep the name under 80 characters.").refine((v) => !CONTROL.test(v), "Use letters and numbers only.");

const storeName = z
  .string()
  .transform((v) => v.trim().replace(/ {2,}/g, " "))
  .pipe(
    z
      .string()
      .min(2, "Enter your store name (at least 2 characters).")
      .max(STORE_NAME_MAX, `Keep the store name under ${STORE_NAME_MAX} characters.`)
      .refine((v) => !CONTROL.test(v), "Store names are one line of plain text.")
      .refine((v) => /[\p{L}\p{N}]/u.test(v), "Include at least one letter or number."),
  );

const nid = z
  .string()
  .trim()
  .max(NID_MAX, `Keep this under ${NID_MAX} characters.`)
  .refine((v) => !CONTROL.test(v), "Use letters and numbers only.")
  .optional()
  .transform((v) => (v ? v : undefined));

export const vendorApplySchema = z
  .object({
    name: person,
    email: z.string().trim().toLowerCase().email("Enter a valid email.").max(191),
    password: passwordRule,
    phone: z
      .string()
      .trim()
      .max(30, BD_MOBILE_MESSAGE)
      .refine((v) => normaliseBdMobile(v) !== null, BD_MOBILE_MESSAGE)
      .transform((v) => normaliseBdMobile(v) as string),
    storeName,
    nid,
  })
  .strict();
