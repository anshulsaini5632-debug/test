# bidmoon.lol

Pay-to-rank crypto leaderboard: tokens are ranked by their total USD bid pool,
metadata comes from DexScreener, and anyone can crowdfund an existing token's
pool ($5 minimum).

## Run

```bash
npm install
npm run dev
```

## Payment modes

`NEXT_PUBLIC_PAYMENTS_MODE` (see `.env.example`):

- `simulated` (default) — bids are credited immediately with a fake tx hash; no
  wallet or funds required.
- `live` — the browser sends USDC (Ethereum mainnet) to
  `NEXT_PUBLIC_TREASURY_ADDRESS` via the injected EVM wallet, and the server
  credits the bid only after `ETH_RPC_URL` confirms a mined, non-reverted
  transaction carrying a USDC `Transfer` of at least the claimed amount to the
  treasury. Each tx hash can only be credited once.

The public RPC default is rate-limited; use an Alchemy/Infura URL in production.

## State

Tokens, bids, and settled tx hashes live in an in-memory store that resets when
the server restarts — swap `src/lib/store.ts` for a database before going live.
