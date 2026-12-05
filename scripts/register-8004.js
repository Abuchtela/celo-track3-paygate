// Register the agent on the canonical ERC-8004 Identity Registry (Celo mainnet).
//
// RETIRED — DO NOT RUN. Registration already happened Dec 2, 2026 from
// Amber's own wallet (agent ID 10215, on Celo mainnet). This script signs
// with the retired project wallet in ../hidden_files/agent-wallet.json,
// so running it now would register a second, wrong agent. Kept for
// reference only — the guard below refuses to run.
//
// Original run conditions (already met, for the record):
//   1. Amber's Loops enrollment has issued the attribution tag (ATTRIBUTION_TAG in .env)
//      — the tag cannot be added retroactively, so it must ride on this transaction.
//   2. The agent wallet holds some CELO for gas (faucet claim).
//   3. agent-registration.json is hosted at a fetchable URL (AGENT_URI in .env),
//      or use a data: URI.

throw new Error(
  "register-8004.js is retired: agent 10215 is already registered on Celo mainnet " +
  "from Amber's wallet 0x748f6614Ea6289664bC8BeB84835E2F24fE52482. " +
  "Do not re-register from the project wallet."
);

import { createWalletClient, createPublicClient, http } from "viem";
import { celo } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { withAttribution } from "@celo/attribution-tags";
import { readFileSync } from "node:fs";

const IDENTITY_REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";

const REGISTER_ABI = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [{ name: "agentURI", type: "string" }],
    outputs: [{ name: "agentId", type: "uint256" }],
  },
];

const tag = process.env.ATTRIBUTION_TAG;
const agentURI = process.env.AGENT_URI;
if (!tag) throw new Error("ATTRIBUTION_TAG missing — enroll at Loops first; the tag cannot be added later.");
if (!agentURI) throw new Error("AGENT_URI missing — host agent-registration.json and put its URL in .env.");

const walletFile = JSON.parse(
  readFileSync(new URL("../../hidden_files/agent-wallet.json", import.meta.url), "utf8")
);
const account = privateKeyToAccount(walletFile.privateKey);

const publicClient = createPublicClient({ chain: celo, transport: http(process.env.CELO_RPC_URL || "https://forno.celo.org") });
const balance = await publicClient.getBalance({ address: account.address });
console.log("agent wallet:", account.address, "CELO balance:", balance.toString());
if (balance === 0n) throw new Error("Wallet has no CELO for gas — claim the faucet first.");

let walletClient = createWalletClient({ account, chain: celo, transport: http(process.env.CELO_RPC_URL || "https://forno.celo.org") });
walletClient = walletClient.extend(withAttribution(tag));

const hash = await walletClient.writeContract({
  address: IDENTITY_REGISTRY,
  abi: REGISTER_ABI,
  functionName: "register",
  args: [agentURI],
});
console.log("register tx:", hash);
const receipt = await publicClient.waitForTransactionReceipt({ hash });
console.log("confirmed in block", receipt.blockNumber.toString(), "— read the agentId from the Transfer log / 8004scan.io");
