export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { BD_MOBILE_MESSAGE, normaliseBdMobile } from "@/lib/phone";
import { Changed, OpenOrders, eraseCustomer } from "@/lib/account-erase";

const userId = (raw: string) => (/^\d{1,9}$/.test(raw) ? Number(raw) : -1);
const editSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(255),
  phone: z.string().trim().max(20).optional(),
}).strict();

// PATCH /api/admin/users/[id]: name, email and mobile. The role is changed elsewhere (seller approval), never here.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const id = userId(params.id);
  const parsed = editSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  const phone = parsed.data.phone ? normaliseBdMobile(parsed.data.phone) : null;
  if (parsed.data.phone && !phone) return NextResponse.json({ error: BD_MOBILE_MESSAGE }, { status: 400 });
  const user = await db.user.findUnique({ where: { id }, select: { email: true } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.email.endsWith("@deleted.invalid")) return NextResponse.json({ error: "This account was deleted." }, { status: 409 });
  const taken = await db.user.findFirst({ where: { email: parsed.data.email, NOT: { id } }, select: { id: true } });
  if (taken) return NextResponse.json({ error: "Another account already uses that email." }, { status: 409 });
  await db.user.update({ where: { id }, data: { name: parsed.data.name, email: parsed.data.email, phone } });
  return NextResponse.json({ ok: true });
}

// DELETE: customers only, same rules as the customer's own "Delete account" (personal data removed, orders kept).
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const id = userId(params.id);
  if (id === Number(admin.id)) return NextResponse.json({ error: "You can't delete your own account." }, { status: 403 });
  const user = await db.user.findUnique({ where: { id }, select: { email: true, phone: true, passwordHash: true, role: true, seller: { select: { id: true } } } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.email.endsWith("@deleted.invalid")) return NextResponse.json({ error: "This account is already deleted." }, { status: 409 });
  if (user.role !== "customer" || user.seller) return NextResponse.json({ error: "Only customer accounts can be deleted. Suspend a seller from the Sellers page." }, { status: 403 });
  try {
    await eraseCustomer(id, user, await bcrypt.hash(randomBytes(32).toString("hex"), 10));
  } catch (e) {
    if (e instanceof OpenOrders) return NextResponse.json({ error: "This customer has an order in progress. Delete the account after it is delivered or cancelled." }, { status: 409 });
    if (e instanceof Changed) return NextResponse.json({ error: "This account just changed. Reload and try again." }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
