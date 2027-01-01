import { z } from "zod";

export const staffPassword = z.string().min(8, "The password needs at least 8 characters.").max(72);
export const staffSchema = z.object({
  name: z.string().trim().min(3, "Enter the person's name.").max(100),
  email: z.string().trim().toLowerCase().email("Enter an email address.").max(190),
  phone: z.string().trim().regex(/^01\d{9}$/, "Enter an 11-digit mobile number, or leave it empty.").nullable(),
  password: staffPassword,
});
