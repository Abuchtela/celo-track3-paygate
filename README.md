# celo-track3-paygate

**Celo "Agents Open for Business" hackathon — Track 3: Verified Agent Payments (Self Agent ID | Self)**

A paid API service that checks an agent's **Self Agent ID** before it serves,
pays, or raises limits for that agent — with per-call payments in stablecoin
on **Celo mainnet** via **x402**.

## Why

Agent services are getting Sybil'd and farmed by anonymous bots. This service
flips the default: anonymous callers get a tiny free tier, and only agents
with a verified Self Agent ID unlock real usage — and every paid call settles
on Celo with the agent's ERC-8004 attribution tag attached.

## How it works

1. Agent calls `GET /api/market-brief`.
2. The gate verifies the agent's Self Agent ID proof (`x-self-agent-proof` header).
   - No proof → anonymous tier, hard rate limit.
   - Bad proof → `403`, no service.
   - Verified → payment + service.
3. Verified agents pay per call in stablecoin on Celo via x402, then get served.

## Live status (Dec 2, 2026 — verified on-chain)

- **Loops enrollment done, Track 3 selected.** Attribution tag
  `celo_1fe2e5688c2c`, issued Dec 1, 2026.
- **Agent wallet:** `0x748f6614Ea6289664bC8BeB84835E2F24fE52482`
  (the builder's everyday wallet).
- **ERC-8004 registered on Celo mainnet: agent ID 10215**
  (registered twice — 10215 and 10216 — use 10215).
- **x402 payment leg live:** API key created Dec 2 with GitHub sign-in
  (100 free mainnet settlements), test-loaded, settling to the agent wallet.
- **Faucets confirmed on-chain:** 0.25 CELO and 0.10 USD₮ in the agent wallet.
- **Still to do before the Dec 7, 3:00 AM CT submission deadline:**
  one `setAgentURI` send to attach the registration file to agent 10215
  (also carries the attribution tag), the Self Agent ID scan in the Self app,
  a mainnet demo (unverified rejected → verified pays → served), and the
  Loops submission. The service endpoint in `agent-registration.json` is
  still a placeholder until the service is deployed — the demo will replace it.

## Run

```bash
cp .env.example .env   # fill in values
npm install
npm start
```

`.env` is gitignored and never committed — it holds the x402 API key.
