"use client";

import {
  ArrowUpRight,
  BarChart3,
  Coins,
  Flame,
  MousePointerClick,
  Plus,
  Users,
} from "lucide-react";
import { Token } from "@/lib/types";
import {
  formatCompactUsd,
  formatCount,
  formatPrice,
  formatUsd,
  timeAgo,
} from "@/lib/format";

const RANK_STYLES = [
  "border-amber-400/60 text-amber-300 glow-amber",
  "border-zinc-300/50 text-zinc-200",
  "border-orange-700/60 text-orange-400",
];

type Props = {
  token: Token;
  rank: number;
  onBoost: (token: Token) => void;
  onOutboundClick: (token: Token) => void;
};

export function TokenCard({ token, rank, onBoost, onOutboundClick }: Props) {
  const rankStyle = RANK_STYLES[rank - 1] ?? "border-zinc-700 text-zinc-400";
  const contributors = new Set(token.bids.map((bid) => bid.wallet)).size;
  const lastBid = token.bids[0];

  return (
    <article
      className={`scanlines relative overflow-hidden rounded-lg border bg-zinc-950/70 p-4 transition-colors hover:border-emerald-500/50 ${
        rank === 1 ? "border-amber-500/40" : "border-zinc-800"
      }`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md border bg-black/60 font-numeric text-lg font-bold ${rankStyle}`}
        >
          {rank}
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-3">
          {token.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={token.logoUrl}
              alt={`${token.symbol} logo`}
              className="h-11 w-11 rounded-full border border-zinc-800 bg-zinc-900 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 font-numeric text-sm text-emerald-400">
              {token.symbol.slice(0, 3).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-numeric text-base font-bold text-emerald-400">
                ${token.symbol}
              </span>
              <span className="truncate text-sm text-zinc-400">
                {token.name}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider text-zinc-500">
              <span className="rounded border border-zinc-800 px-1.5 py-0.5">
                {token.chainId}
              </span>
              <span className="rounded border border-emerald-900/70 px-1.5 py-0.5 text-emerald-500/80">
                {token.category}
              </span>
              <span className="font-numeric normal-case text-zinc-400">
                {formatPrice(token.priceUsd)}
              </span>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 md:grid-cols-4 md:gap-x-8">
          <Stat
            icon={<Coins className="h-3.5 w-3.5" />}
            label="Market Cap"
            value={formatCompactUsd(token.marketCapUsd)}
          />
          <Stat
            icon={<BarChart3 className="h-3.5 w-3.5" />}
            label="24h Volume"
            value={formatCompactUsd(token.volume24hUsd)}
          />
          <Stat
            icon={<Flame className="h-3.5 w-3.5 text-amber-400" />}
            label="Bid Pool"
            value={formatUsd(token.totalBidUsd)}
            highlight
          />
          <Stat
            icon={<MousePointerClick className="h-3.5 w-3.5" />}
            label="Clicks"
            value={formatCount(token.outboundClicks)}
          />
        </dl>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onBoost(token)}
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <Plus className="h-4 w-4" />
            Boost
          </button>
          <a
            href={token.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onOutboundClick(token)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            Buy / Chart
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-900 pt-3 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          <span className="font-numeric">{contributors}</span> contributor
          {contributors === 1 ? "" : "s"}
        </span>
        {lastBid ? (
          <span className="font-numeric">
            last bid {formatUsd(lastBid.amountUsd)} · {timeAgo(lastBid.createdAt)}
          </span>
        ) : (
          <span>no bids yet</span>
        )}
      </div>
    </article>
  );
}

function Stat({
  icon,
  label,
  value,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
        {icon}
        {label}
      </dt>
      <dd
        className={`font-numeric text-sm font-semibold ${
          highlight ? "text-amber-300" : "text-zinc-200"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
