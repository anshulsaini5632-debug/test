export const TREASURY_ADDRESS = (
  process.env.NEXT_PUBLIC_TREASURY_ADDRESS ??
  "0x901987e36Cd89be9c79D2dc5a588Ad37E66a4dba"
).toLowerCase();

/** Circle USDC on Ethereum mainnet (6 decimals). */
export const USDC_ADDRESS = (
  process.env.NEXT_PUBLIC_USDC_ADDRESS ??
  "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
).toLowerCase();

export const USDC_DECIMALS = 6;
export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 1);
export const CHAIN_ID_HEX = `0x${CHAIN_ID.toString(16)}`;

export const PAYMENTS_LIVE =
  (process.env.NEXT_PUBLIC_PAYMENTS_MODE ?? "simulated") === "live";

/** keccak256("Transfer(address,address,uint256)") */
export const TRANSFER_EVENT_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export function toUsdcUnits(amountUsd: number): bigint {
  return BigInt(Math.round(amountUsd * 10 ** USDC_DECIMALS));
}

export function fromUsdcUnits(units: bigint): number {
  return Number(units) / 10 ** USDC_DECIMALS;
}

/** ERC-20 `transfer(address,uint256)` calldata. */
export function encodeTransferCalldata(to: string, units: bigint): string {
  const selector = "a9059cbb";
  const paddedTo = to.replace(/^0x/, "").toLowerCase().padStart(64, "0");
  const paddedAmount = units.toString(16).padStart(64, "0");
  return `0x${selector}${paddedTo}${paddedAmount}`;
}
