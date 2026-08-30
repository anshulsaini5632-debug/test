"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Coins,
  Loader2,
  MousePointerClick,
  Plus,
  Terminal,
  Trophy,
  Wallet,
} from "lucide-react";
import { CATEGORIES, Category, Token } from "@/lib/types";
import { formatCount, formatUsd, shortAddress } from "@/lib/format";
import { PAYMENTS_LIVE } from "@/lib/payments";
import { connectWallet } from "@/lib/wallet";
import { TokenCard } from "./TokenCard";
import { BoostModal } from "./BoostModal";

function randomWallet() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789";
  let out = "";
  for (let i = 0; i < 44; i += 1)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function Leaderboard({ initialTokens }: { initialTokens: Token[] }) {
  const [tokens, setTokens] = useState<Token[]>(initialTokens);
  const [category, setCategory] = useState<Category>("All");
  const [loading, setLoading] = useState(false);
  const [wallet, setWallet] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [presetToken, setPresetToken] = useState<Token | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);

  const refresh = useCallback(async (next: Category) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/tokens?category=${encodeURIComponent(next)}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      setTokens(data.tokens as Token[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(category);
  }, [category, refresh]);

  const toggleWallet = async () => {
    setWalletError(null);
    if (wallet) {
      setWallet(null);
      return;
    }
    if (!PAYMENTS_LIVE) {
      setWallet(randomWallet());
      return;
    }
    try {
      setWallet(await connectWallet());
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : "Wallet connect failed");
    }
  };

  const openBoost = (token: Token | null) => {
    setPresetToken(token);
    setModalOpen(true);
  };

  const trackClick = async (token: Token) => {
    setTokens((prev) =>
      prev.map((t) =>
        t.id === token.id ? { ...t, outboundClicks: t.outboundClicks + 1 } : t,
      ),
    );
    await fetch(`/api/tokens/${token.id}/click`, { method: "POST" });
  };

  const totalPool = tokens.reduce((sum, t) => sum + t.totalBidUsd, 0);
  const totalClicks = tokens.reduce((sum, t) => sum + t.outboundClicks, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-emerald-500/50 bg-emerald-500/10 glow-green">
            <Terminal className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="font-numeric text-xl font-bold tracking-tight text-emerald-400">
              bidmoon<span className="text-amber-400">.</span>
              <span className="text-zinc-500">lol</span>
            </h1>
            <p className="text-xs text-zinc-500">
              Pay-to-rank leaderboard · highest bid pool takes rank #1
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleWallet()}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 transition hover:border-emerald-500/50"
          >
            <Wallet className="h-4 w-4 text-emerald-400" />
            <span className="font-numeric">
              {wallet ? shortAddress(wallet) : "Connect Wallet"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => openBoost(null)}
            className="inline-flex items-center gap-2 rounded-md border border-emerald-500/60 bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <Plus className="h-4 w-4" />
            Submit Token
          </button>
        </div>
      </header>

      {walletError && (
        <p className="mt-3 rounded-md border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {walletError}
        </p>
      )}

      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryStat
          icon={<Coins className="h-4 w-4 text-amber-400" />}
          label="Total bid pool"
          value={formatUsd(totalPool)}
        />
        <SummaryStat
          icon={<Trophy className="h-4 w-4 text-emerald-400" />}
          label="Tokens ranked"
          value={formatCount(tokens.length)}
        />
        <SummaryStat
          icon={<MousePointerClick className="h-4 w-4 text-emerald-400" />}
          label="Outbound clicks"
          value={formatCount(totalClicks)}
        />
      </section>

      <nav className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-md border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              category === c
                ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300"
                : "border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
            }`}
          >
            {c}
          </button>
        ))}
        {loading && (
          <span className="inline-flex items-center gap-1.5 px-2 text-xs text-zinc-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> syncing
          </span>
        )}
      </nav>

      <div className="mt-4 space-y-3">
        {tokens.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-800 p-10 text-center text-sm text-zinc-500">
            <Activity className="mx-auto mb-2 h-5 w-5" />
            No tokens ranked in this category yet — be the first to bid.
          </div>
        ) : (
          tokens.map((token, index) => (
            <TokenCard
              key={token.id}
              token={token}
              rank={index + 1}
              onBoost={openBoost}
              onOutboundClick={trackClick}
            />
          ))
        )}
      </div>

      <footer className="mt-10 border-t border-zinc-900 pt-4 text-center text-[11px] text-zinc-600">
        Prices and metadata via DexScreener.{" "}
        {PAYMENTS_LIVE
          ? "Bids are paid in USDC on Ethereum and verified on-chain before they count."
          : "Payments are simulated — no funds are transferred."}
      </footer>

      <BoostModal
        open={modalOpen}
        presetToken={presetToken}
        onClose={() => setModalOpen(false)}
        onSettled={() => void refresh(category)}
      />
    </div>
  );
}

function SummaryStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/70 px-4 py-3">
      {icon}
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
          {label}
        </p>
        <p className="font-numeric text-lg font-semibold text-zinc-100">
          {value}
        </p>
      </div>
    </div>
  );
}
