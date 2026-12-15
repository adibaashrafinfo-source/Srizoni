import { z } from "zod";
import { BD_MOBILE_MESSAGE, normaliseBdMobile } from "@/lib/phone";

/**
 * Input rules for the public Contact form.
 *  - `website` is a hidden field real people never fill in. A bot that does gets a normal
 *    "sent" answer and nothing is saved (see /api/contact).
 *  - Phone is optional; when given it must be a Bangladesh mobile number (stored 01XXXXXXXXX).
 */
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 2000;

export const contactSchema = z
  .object({
    // Line breaks and runs of spaces become one space: the name ends up in an email and an inbox row.
    name: z
      .string()
      .trim()
      .min(2, "Enter your name.")
      .max(80, "Keep the name under 80 characters.")
      .transform((v) => v.replace(/\s+/g, " ")),
    email: z.string().trim().toLowerCase().email("Enter a valid email.").max(191),
    phone: z
      .string()
      .trim()
      .max(30, BD_MOBILE_MESSAGE)
      .optional()
      .transform((v) => (v ? v : undefined))
      .refine((v) => v === undefined || normaliseBdMobile(v) !== null, BD_MOBILE_MESSAGE)
      .transform((v) => (v === undefined ? undefined : (normaliseBdMobile(v) as string))),
    message: z.string().trim().min(MESSAGE_MIN, `Write at least ${MESSAGE_MIN} characters.`).max(MESSAGE_MAX, `Keep the message under ${MESSAGE_MAX} characters.`),
    website: z.string().max(200).optional(),
  })
  .strict();

/** Most messages the form accepts across all visitors in one hour; stops a flood from many addresses filling the database. */
export const CONTACT_HOURLY_CAP = 200;
