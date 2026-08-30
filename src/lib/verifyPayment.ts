import {
  TRANSFER_EVENT_TOPIC,
  TREASURY_ADDRESS,
  USDC_ADDRESS,
  fromUsdcUnits,
  toUsdcUnits,
} from "./payments";

const RPC_URL = process.env.ETH_RPC_URL ?? "https://ethereum-rpc.publicnode.com";
const REQUIRED_CONFIRMATIONS = Number(
  process.env.REQUIRED_CONFIRMATIONS ?? 1,
);

export class PaymentError extends Error {}

type RpcLog = { address: string; topics: string[]; data: string };
type RpcReceipt = {
  status: string;
  blockNumber: string;
  from: string;
  logs: RpcLog[];
} | null;

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
  });
  if (!res.ok) throw new PaymentError(`RPC error ${res.status}`);
  const body = (await res.json()) as { result?: T; error?: { message: string } };
  if (body.error) throw new PaymentError(body.error.message);
  return body.result as T;
}

function topicToAddress(topic: string): string {
  return `0x${topic.slice(-40)}`.toLowerCase();
}

export type VerifiedPayment = { payer: string; amountUsd: number };

/**
 * Confirms that `txHash` is a mined USDC transfer of at least `expectedUsd`
 * into the treasury before any bid is credited.
 */
export async function verifyUsdcPayment(
  txHash: string,
  expectedUsd: number,
): Promise<VerifiedPayment> {
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
    throw new PaymentError("Invalid transaction hash");
  }

  const receipt = await rpc<RpcReceipt>("eth_getTransactionReceipt", [txHash]);
  if (!receipt) {
    throw new PaymentError("Transaction not mined yet — retry in a moment");
  }
  if (receipt.status !== "0x1") {
    throw new PaymentError("Transaction reverted on-chain");
  }

  const head = await rpc<string>("eth_blockNumber", []);
  const confirmations =
    Number(BigInt(head) - BigInt(receipt.blockNumber)) + 1;
  if (confirmations < REQUIRED_CONFIRMATIONS) {
    throw new PaymentError(
      `Only ${confirmations} confirmation(s), need ${REQUIRED_CONFIRMATIONS}`,
    );
  }

  const expectedUnits = toUsdcUnits(expectedUsd);
  const transferred = receipt.logs
    .filter(
      (log) =>
        log.address.toLowerCase() === USDC_ADDRESS &&
        log.topics[0]?.toLowerCase() === TRANSFER_EVENT_TOPIC &&
        topicToAddress(log.topics[2] ?? "") === TREASURY_ADDRESS,
    )
    .reduce((sum, log) => sum + BigInt(log.data), BigInt(0));

  if (transferred < expectedUnits) {
    throw new PaymentError(
      `Transaction sent ${fromUsdcUnits(transferred)} USDC to the treasury, expected ${expectedUsd}`,
    );
  }

  return { payer: receipt.from.toLowerCase(), amountUsd: expectedUsd };
}
