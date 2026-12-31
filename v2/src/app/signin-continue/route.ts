export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { roleHome } from "@/lib/role-home";

/**
 * Landing point after Google/Facebook sign-in (their callbackUrl): sends each role to its own dashboard,
 * the same way the email/password form does. Relative Location keeps the browser on the host it came from.
 */
export async function GET(req: Request) {
  const next = new URL(req.url).searchParams.get("next");
  let role: string | undefined;
  try {
    const session = await getServerSession(authOptions);
    role = (session?.user as { role?: string } | undefined)?.role;
  } catch {
    role = undefined;
  }
  return new NextResponse(null, { status: 303, headers: { Location: roleHome(role, next ?? "/") } });
}
