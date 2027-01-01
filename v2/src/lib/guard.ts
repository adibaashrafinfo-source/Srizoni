import { isDemo } from "@/lib/demo/mode";
import { demoAdmin, demoCustomer } from "@/lib/demo/db";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function requireUser() {
  if (isDemo) return demoCustomer as { id: number; name?: string | null; email?: string | null; role?: string };
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/signin");
  return session.user as { id: number; name?: string | null; email?: string | null; role?: string };
}

export async function requireAdmin() {
  if (isDemo) return demoAdmin as Awaited<ReturnType<typeof requireUser>>;
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}

/** A seller area needs the role AND an approved shop; a pending or suspended shop is sent to the home page. */
export async function requireSeller() {
  if (isDemo) {
    const seller = await db.seller.findUnique({ where: { id: 1 } });
    return { user: { id: 2, name: "Rahim Uddin", email: "rahim@seller.preview", role: "seller" }, seller: seller! };
  }
  const user = await requireUser();
  const seller = await db.seller.findUnique({ where: { userId: user.id } });
  if (!seller || seller.status !== "approved" || user.role !== "seller") redirect("/");
  return { user, seller };
}

/** For API routes: returns null instead of redirecting. */
export async function apiSeller() {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id || session.user.role !== "seller") return null;
  const seller = await db.seller.findUnique({ where: { userId: id } });
  return seller && seller.status === "approved" ? seller : null;
}

export async function apiAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.id && session.user.role === "admin" ? session.user : null;
}

/** Hub staff: the role and the hub are read from the database, so removing someone works at once. */
async function hubStaff(userId: number) {
  const u = await db.user.findUnique({ where: { id: userId }, select: { name: true, email: true, role: true, hub: true } });
  return u && u.role === "hub_staff" && u.hub ? { user: { id: userId, name: u.name, email: u.email }, hub: u.hub } : null;
}

export async function requireHub() {
  if (isDemo) return { user: { id: 20, name: "Demo Hub Staff", email: "hub@preview.srizoni" }, hub: (await db.hub.findUnique({ where: { id: 1 } }))! };
  const user = await requireUser();
  const staff = await hubStaff(Number(user.id));
  if (!staff) redirect("/");
  return staff;
}

export async function apiHub() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ? hubStaff(Number(session.user.id)) : null;
}
