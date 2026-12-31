import { z } from "zod";
import { DIVISIONS } from "@/lib/address";

export const hubSchema = z.object({
  name: z.string().trim().min(3, "Give the hub a name.").max(80),
  parentId: z.number().int().positive().nullable(),
  division: z.enum(DIVISIONS as [string, ...string[]], { message: "Choose a division." }),
  district: z.string().trim().min(2, "Enter the district or area.").max(60),
  address: z.string().trim().min(5, "Enter the address.").max(300),
  phone: z.string().trim().max(20).regex(/^[+\d\s-]*$/, "Enter a phone number.").nullable(),
  isActive: z.boolean(),
});
