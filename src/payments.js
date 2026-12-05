// x402 payment leg on Celo (seller side).
//
// Uses Celo's hosted facilitator (https://api.x402.celo.org) via the v2
// @x402 packages. Unpaid calls to a paid route get HTTP 402 with payment
// requirements; the buyer signs an EIP-3009 authorization and retries; the
// facilitator settles directly to our PayTo wallet (it never custodies).
//
// Enabled only when X402_API_KEY and SERVICE_WALLET_ADDRESS are both set.
// Get the API key at x402.celo.org (connect wallet + sign in with GitHub
// for mainnet free settlements). Price is in USD₮ on Celo mainnet
// (0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e, 6 decimals, EIP-3009).

import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { ExactEvmScheme } from "@x402/evm/exact/server";

const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://api.x402.celo.org";
const USDT_CELO = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
export const PRICE_USDT_BASE_UNITS = "10000"; // 0.01 USD₮ per call

export function buildPaymentMiddleware() {
  const apiKey = process.env.X402_API_KEY;
  const payTo = process.env.SERVICE_WALLET_ADDRESS;
  if (!apiKey || !payTo) return null;

  const facilitator = new HTTPFacilitatorClient({
    url: FACILITATOR_URL,
    createAuthHeaders: async () => ({
      verify: { "X-API-Key": apiKey },
      settle: { "X-API-Key": apiKey },
      supported: { "X-API-Key": apiKey },
    }),
  });

  const server = new x402ResourceServer(facilitator);
  server.register("eip155:*", new ExactEvmScheme());

  const routes = {
    "GET /api/market-brief": {
      accepts: {
        scheme: "exact",
        network: "eip155:42220",
        asset: USDT_CELO,
        amount: PRICE_USDT_BASE_UNITS,
        payTo,
      },
      description: "Market brief for verified agents (Track 3 demo service)",
    },
  };

  return paymentMiddleware(routes, server);
    }
