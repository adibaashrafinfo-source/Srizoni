import { z } from "zod";
import { BD_MOBILE_MESSAGE, normaliseBdMobile } from "@/lib/phone";
import { COURIER_ADDRESS_MAX, courierAddress } from "@/lib/courier";

/**
 * Saved delivery addresses. The rules are the same ones checkout applies to the address it is
 * given, so a saved address can always be used to place an order: a name, a Bangladesh mobile
 * (stored 01XXXXXXXXX) and an address the courier will accept.
 */
export const MAX_ADDRESSES = 5;

const label = z
  .string()
  .trim()
  .max(30, "Keep the label under 30 characters.")
  .transform((v) => (v === "" ? null : v.replace(/\s+/g, " ")));

const fields = {
  label: label.optional(),
  name: z.string().trim().min(2, "Enter the full name.").max(80, "Keep the name under 80 characters.").transform((v) => v.replace(/\s+/g, " ")),
  phone: z
    .string()
    .trim()
    .max(30, BD_MOBILE_MESSAGE)
    .refine((v) => normaliseBdMobile(v) !== null, BD_MOBILE_MESSAGE)
    .transform((v) => normaliseBdMobile(v) as string),
  address: z
    .string()
    .trim()
    .min(5, "Enter the full address.")
    .refine((v) => courierAddress(v).ok, `Keep the address under ${COURIER_ADDRESS_MAX} characters.`),
  isDefault: z.boolean().optional(),
};

export const addressCreateSchema = z.object(fields).strict();

/** Any subset of the fields, at least one. */
export const addressUpdateSchema = z
  .object({
    label: fields.label,
    name: fields.name.optional(),
    phone: fields.phone.optional(),
    address: fields.address.optional(),
    isDefault: fields.isDefault,
  })
  .strict()
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: "Nothing to change." });
