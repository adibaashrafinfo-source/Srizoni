import { z } from "zod";

export const MAX_ADDRESSES = 5;
export const DIVISIONS = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Give this address a short name, like Home.").max(40),
  fullName: z.string().trim().min(2, "Enter the receiver's name.").max(100),
  phone: z.string().trim().regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladesh mobile number"),
  division: z.enum(DIVISIONS as [string, ...string[]], { message: "Choose a division." }),
  district: z.string().trim().min(2, "Enter your district or area.").max(60),
  address: z.string().trim().min(5, "Enter your full address.").max(300),
  isDefault: z.boolean().optional(),
});
export type AddressInput = z.infer<typeof addressSchema>;

export type SavedAddress = { id: number; label: string; fullName: string; phone: string; division: string; district: string; address: string; isDefault: boolean };
