import { NextRequest, NextResponse } from "next/server";
import { listTokens } from "@/lib/store";
import { CATEGORIES, Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("category");
  const category = CATEGORIES.includes(raw as Category)
    ? (raw as Category)
    : "All";
  return NextResponse.json({ category, tokens: listTokens(category) });
}
