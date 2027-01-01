export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin, apiHub } from "@/lib/guard";
import { readyCouriers, redxAreas } from "@/lib/courier";

export async function GET(req: Request) {
  if (!(await apiAdmin()) && !(await apiHub())) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  if (!readyCouriers().some((c) => c.id === "redx")) return NextResponse.json({ error: "RedX is not set up yet." }, { status: 400 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  try {
    const all = await redxAreas();
    return NextResponse.json({ areas: all.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 50) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "RedX did not answer." }, { status: 502 });
  }
}
