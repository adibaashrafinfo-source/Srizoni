export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { paymentInfo } from "@/lib/payment";

export async function GET() {
  return NextResponse.json(paymentInfo());
}
