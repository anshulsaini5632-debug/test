"use client";

import {
  CHAIN_ID_HEX,
  TREASURY_ADDRESS,
  USDC_ADDRESS,
  encodeTransferCalldata,
  toUsdcUnits,
} from "./payments";

type Eip1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export class WalletError extends Error {}

export function getProvider(): Eip1193Provider {
  const provider = typeof window !== "undefined" ? window.ethereum : undefined;
  if (!provider) {
    throw new WalletError(
      "No EVM wallet detected — install MetaMask to pay with USDC",
    );
  }
  return provider;
}

export async function connectWallet(): Promise<string> {
  const provider = getProvider();
  const accounts = (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];
  if (!accounts?.length) throw new WalletError("No account authorized");
  return accounts[0];
}

async function ensureChain(provider: Eip1193Provider): Promise<void> {
  const current = (await provider.request({ method: "eth_chainId" })) as string;
  if (current.toLowerCase() === CHAIN_ID_HEX.toLowerCase()) return;
  await provider.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: CHAIN_ID_HEX }],
  });
}

/** Sends USDC to the treasury and resolves with the transaction hash. */
export async function payUsdc(amountUsd: number): Promise<string> {
  const provider = getProvider();
  const from = await connectWallet();
  await ensureChain(provider);

  const txHash = (await provider.request({
    method: "eth_sendTransaction",
    params: [
      {
        from,
        to: USDC_ADDRESS,
        value: "0x0",
        data: encodeTransferCalldata(TREASURY_ADDRESS, toUsdcUnits(amountUsd)),
      },
    ],
  })) as string;

  return txHash;
}

export async function waitForReceipt(
  txHash: string,
  timeoutMs = 180_000,
): Promise<void> {
  const provider = getProvider();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const receipt = await provider.request({
      method: "eth_getTransactionReceipt",
      params: [txHash],
    });
    if (receipt) return;
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  throw new WalletError("Timed out waiting for the transaction to confirm");
}
