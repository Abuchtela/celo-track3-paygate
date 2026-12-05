// Demo caller: acts as a *customer agent* calling the PayGate service.
//
// Once the customer agent has a Self Agent ID (registered via the Self app
// by its human), its SDK wraps fetch so every request is signed
// (x-self-agent-address / -signature / -timestamp headers). The x402 fetch
// wrapper handles the 402 -> sign -> retry payment flow automatically.
//
// Usage (after Self registration exists for the caller key):
//   CALLER_PRIVATE_KEY=0x... SERVICE_URL=http://localhost:4021 node scripts/demo-caller.js
//
// Without a registered Self Agent ID, run this against the service with
// SELF_VERIFICATION=on to capture the rejection side of the demo (401).

import { SelfAgent } from "@selfxyz/agent-sdk";
import { wrapFetchWithPayment } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";

const serviceUrl = process.env.SERVICE_URL || "http://localhost:4021";
const callerKey = process.env.CALLER_PRIVATE_KEY;
if (!callerKey) throw new Error("CALLER_PRIVATE_KEY missing");

const account = privateKeyToAccount(callerKey);

// SelfAgent wraps fetch with Self Agent ID request signing.
const agent = await SelfAgent.create({ privateKey: callerKey, network: process.env.SELF_NETWORK || "mainnet" });

// x402 wrapper pays the 402 challenge automatically (USDt on Celo).
const payingFetch = wrapFetchWithPayment(agent.fetch.bind(agent), {
  schemes: [new ExactEvmScheme(account)],
});

const res = await payingFetch(`${serviceUrl}/api/market-brief`);
console.log("status:", res.status);
console.log("body:", await res.text());
