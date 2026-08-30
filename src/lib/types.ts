export const CATEGORIES = [
  "All",
  "Solana Memes",
  "Base Ecosystem",
  "AI Tokens",
  "Telegram Bots",
  "DeFi",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Bid = {
  id: string;
  amountUsd: number;
  wallet: string;
  txHash: string;
  createdAt: number;
};

export type Token = {
  id: string;
  contractAddress: string;
  chainId: string;
  symbol: string;
  name: string;
  logoUrl: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  category: Category;
  url: string;
  totalBidUsd: number;
  outboundClicks: number;
  bids: Bid[];
};

export type TokenPreview = {
  contractAddress: string;
  chainId: string;
  symbol: string;
  name: string;
  logoUrl: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  url: string;
  suggestedCategory: Category;
  existingTokenId: string | null;
  existingTotalBidUsd: number;
};

export const MIN_BID_USD = 5;
