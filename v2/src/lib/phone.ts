/**
 * Bangladesh mobile numbers, in one place so the sign-up form, the profile, checkout
 * and the courier booking all agree on what a valid number is.
 *
 * A valid number is 01 + one of 3-9 + 8 more digits (11 digits in all). People type it
 * as 01712345678, +8801712345678, 8801712345678 or with spaces and dashes; all of those
 * are accepted and stored as 01XXXXXXXXX. Anything else (a landline, a number with a
 * digit missing, letters) is refused, because the courier would refuse it later and by
 * then the customer is gone.
 */

/** 01XXXXXXXXX, or null if this is not a Bangladesh mobile number. Accepts +88 / 88 and spaces or dashes. */
export function normaliseBdMobile(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "").replace(/^\+/, "");
  const local = digits.startsWith("88") && digits.length === 13 ? digits.slice(2) : digits;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

export const BD_MOBILE_MESSAGE = "Enter a Bangladesh mobile number like 01712345678.";
