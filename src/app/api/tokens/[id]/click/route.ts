import { NextResponse } from "next/server";
import { registerClick } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const token = registerClick(params.id);
  if (!token) {
    return NextResponse.json({ error: "Token not found" }, { status: 404 });
  }
  return NextResponse.json({ outboundClicks: token.outboundClicks });
}
