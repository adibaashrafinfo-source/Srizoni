import { z } from "zod";

/**
 * Input rules for customer accounts (UI-14): sign-up, profile and password.
 *
 *  - Email is trimmed and stored in lower case.
 *  - Phone is optional; when given it must be a Bangladesh mobile number and is
 *    stored as 01XXXXXXXXX (no +88), the same as payment sender numbers.
 *  - Passwords are 8 to 72 bytes: bcrypt only reads the first 72 bytes, so a longer
 *    one would silently be cut short and a "different" long password could match.
 */

const BD_MOBILE = /^(\+?88)?01[3-9]\d{8}$/;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72;

export const passwordRule = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .refine((v) => new TextEncoder().encode(v).length <= PASSWORD_MAX_BYTES, `Use at most ${PASSWORD_MAX_BYTES} bytes (about 72 letters).`);

const name = z.string().trim().min(2, "Enter your name.").max(80, "Keep the name under 80 characters.");

const phone = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || BD_MOBILE.test(v), "Enter a Bangladesh mobile number like 01712345678.")
  .transform((v) => (v === undefined ? undefined : v.replace(/^(\+?88)/, "")));

export const registerSchema = z
  .object({
    name,
    email: z.string().trim().toLowerCase().email("Enter a valid email.").max(191),
    phone,
    password: passwordRule,
  })
  .strict();

export const profileSchema = z.object({ name, phone }).strict();

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(200),
    newPassword: passwordRule,
  })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, { path: ["newPassword"], message: "Choose a password different from the current one." });
