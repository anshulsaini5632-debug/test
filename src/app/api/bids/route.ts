import { NextRequest, NextResponse } from "next/server";
import { DexScreenerError, fetchTokenPreview } from "@/lib/dexscreener";
import { addBid, findByContract, isTxSettled, upsertToken } from "@/lib/store";
import { PAYMENTS_LIVE } from "@/lib/payments";
import { PaymentError, verifyUsdcPayment } from "@/lib/verifyPayment";
import { CATEGORIES, Category, MIN_BID_USD } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    contractAddress?: string;
    amountUsd?: number;
    category?: string;
    txHash?: string;
  };

  const contractAddress = body.contractAddress?.trim();
  const amountUsd = Number(body.amountUsd);
  const txHash = body.txHash?.trim();

  if (!contractAddress) {
    return NextResponse.json(
      { error: "Contract address is required" },
      { status: 400 },
    );
  }
  if (!Number.isFinite(amountUsd) || amountUsd < MIN_BID_USD) {
    return NextResponse.json(
      { error: `Minimum contribution is $${MIN_BID_USD}` },
      { status: 400 },
    );
  }

  let payment: { wallet: string; txHash: string } | undefined;
  if (PAYMENTS_LIVE) {
    if (!txHash) {
      return NextResponse.json(
        { error: "A USDC payment transaction hash is required" },
        { status: 400 },
      );
    }
    if (isTxSettled(txHash)) {
      return NextResponse.json(
        { error: "This transaction has already been credited" },
        { status: 409 },
      );
    }
    try {
      const verified = await verifyUsdcPayment(txHash, amountUsd);
      payment = { wallet: verified.payer, txHash };
    } catch (error) {
      const message =
        error instanceof PaymentError
          ? error.message
          : "Payment verification failed";
      return NextResponse.json({ error: message }, { status: 402 });
    }
  }

  let token = findByContract(contractAddress);

  if (!token) {
    try {
      const preview = await fetchTokenPreview(contractAddress);
      const requested = body.category as Category | undefined;
      token = upsertToken({
        contractAddress: preview.contractAddress,
        chainId: preview.chainId,
        symbol: preview.symbol,
        name: preview.name,
        logoUrl: preview.logoUrl,
        priceUsd: preview.priceUsd,
        marketCapUsd: preview.marketCapUsd,
        volume24hUsd: preview.volume24hUsd,
        url: preview.url,
        category:
          requested && CATEGORIES.includes(requested)
            ? requested
            : preview.suggestedCategory,
      });
    } catch (error) {
      const message =
        error instanceof DexScreenerError
          ? error.message
          : "Failed to reach DexScreener";
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }

  const bid = addBid(token, Math.round(amountUsd * 100) / 100, payment);

  return NextResponse.json({ token, bid });
}
