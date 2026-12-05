// celo-track3-paygate — a verification-gated paid service on Celo.
//
// Flow (Track 3 · Verified Agent Payments):
//   1. An agent calls the paid endpoint.
//   2. Self Agent ID gate: unverified agents are rejected (or, in dev mode,
//      limited to a tiny anonymous tier). Verified agents pass.
//   3. Verified agents pay per call in USD₮ on Celo via x402, then get served.
//
// Modes (env):
//   - Default (dev): no Self verification, no payment — for local work.
//   - SELF_VERIFICATION=on: the real Self verifier middleware gates the route.
//   - X402_API_KEY + SERVICE_WALLET_ADDRESS set: x402 payment is required.

import express from "express";
import { selfAgentGate } from "./verifySelfAgentId.js";
import { buildPaymentMiddleware } from "./payments.js";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 4021;
const VERIFICATION_ON = process.env.SELF_VERIFICATION === "on";

// Anonymous-tier rate limiting (the "limits" leg of Track 3): without a
// verified Self Agent ID, a caller gets only a few free calls.
const callCounts = new Map();
const ANON_LIMIT = 3;

function anonLimiter(req, res, next) {
  if (VERIFICATION_ON) return next(); // verified path handled by the SDK gate
  const key = req.header("x-agent-id") || req.ip;
  const count = callCounts.get(key) || 0;
  if (count >= ANON_LIMIT) {
    return res.status(429).json({
      served: false,
      reason: `anonymous limit reached (${ANON_LIMIT}); present a verified Self Agent ID to continue`,
    });
  }
  callCounts.set(key, count + 1);
  next();
}

const payment = buildPaymentMiddleware();
if (payment) app.use(payment);

app.get("/health", (_req, res) =>
  res.json({
    ok: true,
    service: "celo-track3-paygate",
    selfVerification: VERIFICATION_ON ? "on" : "off (dev)",
    payments: payment ? "x402 on Celo mainnet (USD₮)" : "off (dev)",
  })
);

app.get("/api/market-brief", selfAgentGate, anonLimiter, async (req, res) => {
  res.json({
    served: true,
    tier: VERIFICATION_ON ? "verified" : "anonymous-dev",
    brief: "Demo payload: the caller passed the gate. Real data source plugs in here.",
  });
});

app.listen(PORT, () => {
  console.log(`celo-track3-paygate listening on :${PORT}`);
});
