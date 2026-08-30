import { NextRequest, NextResponse } from "next/server";
import { DexScreenerError, fetchTokenPreview } from "@/lib/dexscreener";
import { findByContract } from "@/lib/store";
import { TokenPreview } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    contractAddress?: string;
  };
  const contractAddress = body.contractAddress?.trim();
  if (!contractAddress) {
    return NextResponse.json(
      { error: "Contract address is required" },
      { status: 400 },
    );
  }

  try {
    const preview = await fetchTokenPreview(contractAddress);
    const existing = findByContract(preview.contractAddress);
    const payload: TokenPreview = {
      ...preview,
      existingTokenId: existing?.id ?? null,
      existingTotalBidUsd: existing?.totalBidUsd ?? 0,
    };
    return NextResponse.json(payload);
  } catch (error) {
    const message =
      error instanceof DexScreenerError
        ? error.message
        : "Failed to reach DexScreener";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
