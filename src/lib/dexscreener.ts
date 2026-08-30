import { Category, TokenPreview } from "./types";

type DexPair = {
  chainId?: string;
  url?: string;
  baseToken?: { address?: string; name?: string; symbol?: string };
  priceUsd?: string;
  fdv?: number;
  marketCap?: number;
  volume?: { h24?: number };
  liquidity?: { usd?: number };
  info?: { imageUrl?: string };
};

const DEXSCREENER_TOKENS_URL = "https://api.dexscreener.com/latest/dex/tokens";

function suggestCategory(chainId: string | undefined, name: string): Category {
  const haystack = name.toLowerCase();
  if (/\bai\b|gpt|neural|agent/.test(haystack)) return "AI Tokens";
  if (/bot|tg |telegram/.test(haystack)) return "Telegram Bots";
  if (chainId === "solana") return "Solana Memes";
  if (chainId === "base") return "Base Ecosystem";
  return "DeFi";
}

export class DexScreenerError extends Error {}

export async function fetchTokenPreview(
  contractAddress: string,
): Promise<Omit<TokenPreview, "existingTokenId" | "existingTotalBidUsd">> {
  const res = await fetch(
    `${DEXSCREENER_TOKENS_URL}/${encodeURIComponent(contractAddress)}`,
    { cache: "no-store", headers: { accept: "application/json" } },
  );

  if (!res.ok) {
    throw new DexScreenerError(
      `DexScreener responded with status ${res.status}`,
    );
  }

  const data = (await res.json()) as { pairs?: DexPair[] | null };
  const pairs = data.pairs ?? [];
  if (pairs.length === 0) {
    throw new DexScreenerError("No trading pairs found for this contract");
  }

  // The deepest pool is the most representative one for price/volume.
  const pair = pairs.reduce((best, current) =>
    (current.liquidity?.usd ?? 0) > (best.liquidity?.usd ?? 0) ? current : best,
  );

  const name = pair.baseToken?.name ?? "Unknown Token";
  return {
    contractAddress: pair.baseToken?.address ?? contractAddress,
    chainId: pair.chainId ?? "unknown",
    symbol: pair.baseToken?.symbol ?? "???",
    name,
    logoUrl: pair.info?.imageUrl ?? null,
    priceUsd: pair.priceUsd ? Number(pair.priceUsd) : null,
    marketCapUsd: pair.marketCap ?? pair.fdv ?? null,
    volume24hUsd: pair.volume?.h24 ?? null,
    url: pair.url ?? `https://dexscreener.com/search?q=${contractAddress}`,
    suggestedCategory: suggestCategory(pair.chainId, name),
  };
}
