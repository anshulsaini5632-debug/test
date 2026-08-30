import { randomUUID } from "crypto";
import { Bid, Category, Token } from "./types";

type Store = { tokens: Map<string, Token>; settledTxHashes: Set<string> };

const globalStore = globalThis as unknown as { __bidmoonStore?: Store };

function seedToken(
  partial: Omit<Token, "id" | "bids" | "totalBidUsd"> & { totalBidUsd: number },
): Token {
  const id = randomUUID();
  const bids: Bid[] = [
    {
      id: randomUUID(),
      amountUsd: partial.totalBidUsd,
      wallet: simulatedWallet(),
      txHash: simulatedTxHash(),
      createdAt: Date.now() - Math.floor(Math.random() * 86_400_000),
    },
  ];
  return { ...partial, id, bids };
}

export function simulatedWallet(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789";
  let out = "";
  for (let i = 0; i < 44; i += 1)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function simulatedTxHash(): string {
  const chars = "abcdef0123456789";
  let out = "0x";
  for (let i = 0; i < 64; i += 1)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function seed(): Store {
  const tokens: Token[] = [
    seedToken({
      contractAddress: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
      chainId: "solana",
      symbol: "BONK",
      name: "Bonk",
      logoUrl:
        "https://dd.dexscreener.com/ds-data/tokens/solana/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263.png",
      priceUsd: 0.0000212,
      marketCapUsd: 1_640_000_000,
      volume24hUsd: 92_400_000,
      category: "Solana Memes",
      url: "https://dexscreener.com/solana/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
      totalBidUsd: 4_820,
      outboundClicks: 18_402,
    }),
    seedToken({
      contractAddress: "0x532f27101965dd16442e59d40670faf5ebb142e4",
      chainId: "base",
      symbol: "BRETT",
      name: "Brett",
      logoUrl:
        "https://dd.dexscreener.com/ds-data/tokens/base/0x532f27101965dd16442e59d40670faf5ebb142e4.png",
      priceUsd: 0.0714,
      marketCapUsd: 708_000_000,
      volume24hUsd: 31_200_000,
      category: "Base Ecosystem",
      url: "https://dexscreener.com/base/0x532f27101965dd16442e59d40670faf5ebb142e4",
      totalBidUsd: 3_150,
      outboundClicks: 11_927,
    }),
    seedToken({
      contractAddress: "0x6982508145454ce325ddbe47a25d4ec3d2311933",
      chainId: "ethereum",
      symbol: "TAO-AI",
      name: "Neural Agent Protocol",
      logoUrl: null,
      priceUsd: 1.84,
      marketCapUsd: 214_000_000,
      volume24hUsd: 8_650_000,
      category: "AI Tokens",
      url: "https://dexscreener.com/ethereum/0x6982508145454ce325ddbe47a25d4ec3d2311933",
      totalBidUsd: 2_275,
      outboundClicks: 6_311,
    }),
    seedToken({
      contractAddress: "0x0f5d2fb29fb7d3cfee444a200298f468908cc942",
      chainId: "ethereum",
      symbol: "MAESTRO",
      name: "Maestro Sniper Bot",
      logoUrl: null,
      priceUsd: 0.412,
      marketCapUsd: 41_200_000,
      volume24hUsd: 1_940_000,
      category: "Telegram Bots",
      url: "https://dexscreener.com/ethereum/0x0f5d2fb29fb7d3cfee444a200298f468908cc942",
      totalBidUsd: 1_140,
      outboundClicks: 3_884,
    }),
    seedToken({
      contractAddress: "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984",
      chainId: "ethereum",
      symbol: "UNI",
      name: "Uniswap",
      logoUrl: null,
      priceUsd: 9.31,
      marketCapUsd: 5_580_000_000,
      volume24hUsd: 128_000_000,
      category: "DeFi",
      url: "https://dexscreener.com/ethereum/0x1f9840a85d5af5bf1d1762f925bdaddc4201f984",
      totalBidUsd: 640,
      outboundClicks: 2_205,
    }),
    seedToken({
      contractAddress: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
      chainId: "solana",
      symbol: "WIF",
      name: "dogwifhat",
      logoUrl:
        "https://dd.dexscreener.com/ds-data/tokens/solana/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm.png",
      priceUsd: 1.06,
      marketCapUsd: 1_060_000_000,
      volume24hUsd: 74_800_000,
      category: "Solana Memes",
      url: "https://dexscreener.com/solana/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
      totalBidUsd: 390,
      outboundClicks: 1_508,
    }),
  ];

  return {
    tokens: new Map(tokens.map((t) => [t.id, t])),
    settledTxHashes: new Set<string>(),
  };
}

function store(): Store {
  if (!globalStore.__bidmoonStore) globalStore.__bidmoonStore = seed();
  return globalStore.__bidmoonStore;
}

export function listTokens(category?: Category): Token[] {
  const all = Array.from(store().tokens.values());
  const filtered =
    !category || category === "All"
      ? all
      : all.filter((t) => t.category === category);
  return filtered.sort((a, b) => b.totalBidUsd - a.totalBidUsd);
}

export function findByContract(contractAddress: string): Token | undefined {
  const needle = contractAddress.toLowerCase();
  return Array.from(store().tokens.values()).find(
    (t) => t.contractAddress.toLowerCase() === needle,
  );
}

export function getToken(id: string): Token | undefined {
  return store().tokens.get(id);
}

export function isTxSettled(txHash: string): boolean {
  return store().settledTxHashes.has(txHash.toLowerCase());
}

export function addBid(
  token: Token,
  amountUsd: number,
  payment?: { wallet: string; txHash: string },
): Bid {
  const bid: Bid = {
    id: randomUUID(),
    amountUsd,
    wallet: payment?.wallet ?? simulatedWallet(),
    txHash: payment?.txHash ?? simulatedTxHash(),
    createdAt: Date.now(),
  };
  if (payment) store().settledTxHashes.add(payment.txHash.toLowerCase());
  token.bids.unshift(bid);
  token.totalBidUsd += amountUsd;
  return bid;
}

export function upsertToken(
  input: Omit<Token, "id" | "bids" | "totalBidUsd" | "outboundClicks">,
): Token {
  const existing = findByContract(input.contractAddress);
  if (existing) {
    Object.assign(existing, {
      symbol: input.symbol,
      name: input.name,
      logoUrl: input.logoUrl ?? existing.logoUrl,
      priceUsd: input.priceUsd,
      marketCapUsd: input.marketCapUsd,
      volume24hUsd: input.volume24hUsd,
      url: input.url,
    });
    return existing;
  }
  const token: Token = {
    ...input,
    id: randomUUID(),
    totalBidUsd: 0,
    outboundClicks: 0,
    bids: [],
  };
  store().tokens.set(token.id, token);
  return token;
}

export function registerClick(id: string): Token | undefined {
  const token = store().tokens.get(id);
  if (!token) return undefined;
  token.outboundClicks += 1;
  return token;
}
