import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/** The signed-in account's id, or null. The id always comes from the session, never from a request body. */
export async function getSessionUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}
