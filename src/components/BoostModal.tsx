"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Search,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  Category,
  MIN_BID_USD,
  Token,
  TokenPreview,
} from "@/lib/types";
import { formatCompactUsd, formatUsd, shortAddress } from "@/lib/format";
import { PAYMENTS_LIVE, TREASURY_ADDRESS } from "@/lib/payments";
import { payUsdc, waitForReceipt } from "@/lib/wallet";

const PRESET_AMOUNTS = [5, 25, 100, 500];

type Stage = "input" | "signing" | "broadcasting" | "verifying" | "confirmed";

type Props = {
  open: boolean;
  presetToken: Token | null;
  onClose: () => void;
  onSettled: () => void;
};

export function BoostModal({ open, presetToken, onClose, onSettled }: Props) {
  const [contractAddress, setContractAddress] = useState("");
  const [preview, setPreview] = useState<TokenPreview | null>(null);
  const [category, setCategory] = useState<Category>("Solana Memes");
  const [amount, setAmount] = useState<number>(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("input");
  const [txHash, setTxHash] = useState<string | null>(null);

  const reset = useCallback(() => {
    setContractAddress("");
    setPreview(null);
    setAmount(25);
    setError(null);
    setStage("input");
    setTxHash(null);
  }, []);

  const lookup = useCallback(async (ca: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tokens/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contractAddress: ca }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Lookup failed");
      setPreview(data as TokenPreview);
      setCategory((data as TokenPreview).suggestedCategory);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    reset();
    if (presetToken) {
      setContractAddress(presetToken.contractAddress);
      setCategory(presetToken.category);
      void lookup(presetToken.contractAddress);
    }
  }, [open, presetToken, reset, lookup]);

  if (!open) return null;

  const submit = async () => {
    if (!preview) return;
    setError(null);
    try {
      let paidTxHash: string | undefined;
      setStage("signing");
      if (PAYMENTS_LIVE) {
        paidTxHash = await payUsdc(amount);
        setStage("broadcasting");
        await waitForReceipt(paidTxHash);
        setStage("verifying");
      } else {
        await sleep(900);
        setStage("broadcasting");
      }

      const res = await fetch("/api/bids", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contractAddress: preview.contractAddress,
          amountUsd: amount,
          category,
          txHash: paidTxHash,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Transaction failed");
      if (!PAYMENTS_LIVE) await sleep(1100);
      setTxHash(data.bid.txHash as string);
      setStage("confirmed");
      onSettled();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction failed");
      setStage("input");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
      <div className="scanlines relative mt-10 w-full max-w-lg overflow-hidden rounded-lg border border-emerald-900/60 bg-zinc-950 p-5 glow-green">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-numeric text-lg font-bold text-emerald-400">
              {presetToken ? "BOOST BID" : "SUBMIT TOKEN"}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {PAYMENTS_LIVE
                ? `USDC on Ethereum to ${shortAddress(TREASURY_ADDRESS)}. Minimum $${MIN_BID_USD} per contribution.`
                : `Simulated settlement — no real funds move. Minimum $${MIN_BID_USD} per contribution.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-zinc-800 p-1 text-zinc-500 hover:text-zinc-200"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {stage === "confirmed" ? (
          <div className="mt-6 space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <p className="font-numeric text-base text-emerald-300">
              {formatUsd(amount)} added to ${preview?.symbol} bid pool
            </p>
            {PAYMENTS_LIVE ? (
              <a
                href={`https://etherscan.io/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block break-all font-numeric text-[11px] text-zinc-500 underline hover:text-emerald-400"
              >
                tx {txHash}
              </a>
            ) : (
              <p className="break-all font-numeric text-[11px] text-zinc-500">
                tx {txHash}
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full rounded-md border border-emerald-500/50 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              Back to leaderboard
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ca"
                className="text-[11px] uppercase tracking-wider text-zinc-500"
              >
                Contract Address
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="ca"
                  value={contractAddress}
                  onChange={(e) => setContractAddress(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && contractAddress.trim())
                      void lookup(contractAddress.trim());
                  }}
                  placeholder="0x… or Solana mint address"
                  className="w-full rounded-md border border-zinc-800 bg-black px-3 py-2 font-numeric text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-emerald-500/60"
                />
                <button
                  type="button"
                  disabled={!contractAddress.trim() || loading}
                  onClick={() => void lookup(contractAddress.trim())}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 disabled:opacity-40"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Fetch
                </button>
              </div>
              <p className="mt-1 text-[11px] text-zinc-600">
                Metadata auto-filled from DexScreener.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}

            {preview && (
              <div className="space-y-4 rounded-md border border-zinc-800 bg-black/50 p-3">
                <div className="flex items-center gap-3">
                  {preview.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview.logoUrl}
                      alt=""
                      className="h-10 w-10 rounded-full border border-zinc-800"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 font-numeric text-xs text-emerald-400">
                      {preview.symbol.slice(0, 3)}
                    </div>
                  )}
                  <div>
                    <p className="font-numeric text-sm font-bold text-emerald-400">
                      ${preview.symbol}
                    </p>
                    <p className="text-xs text-zinc-400">{preview.name}</p>
                  </div>
                  <div className="ml-auto text-right font-numeric text-xs text-zinc-400">
                    <p>MCap {formatCompactUsd(preview.marketCapUsd)}</p>
                    <p>Vol {formatCompactUsd(preview.volume24hUsd)}</p>
                  </div>
                </div>
                <p className="font-numeric text-[11px] text-zinc-600">
                  {shortAddress(preview.contractAddress)} · {preview.chainId}
                  {preview.existingTokenId
                    ? ` · already listed, pool ${formatUsd(preview.existingTotalBidUsd)}`
                    : " · new listing"}
                </p>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Category
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <button
                        key={c}
                        type="button"
                        disabled={Boolean(preview.existingTokenId)}
                        onClick={() => setCategory(c)}
                        className={`rounded border px-2 py-1 text-xs transition disabled:opacity-40 ${
                          category === c
                            ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300"
                            : "border-zinc-800 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Contribution (USDC)
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {PRESET_AMOUNTS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setAmount(value)}
                        className={`rounded border px-2.5 py-1 font-numeric text-xs transition ${
                          amount === value
                            ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
                            : "border-zinc-800 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        ${value}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={MIN_BID_USD}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="w-24 rounded border border-zinc-800 bg-black px-2 py-1 font-numeric text-xs text-zinc-100 outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!preview || amount < MIN_BID_USD || stage !== "input"}
              onClick={() => void submit()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-emerald-500/60 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {stage === "input" ? (
                <>
                  <Wallet className="h-4 w-4" />
                  Sign &amp; pay {formatUsd(amount || 0)}
                </>
              ) : (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {stage === "signing"
                    ? "Awaiting wallet signature…"
                    : stage === "broadcasting"
                      ? "Waiting for on-chain confirmation…"
                      : "Verifying payment…"}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
