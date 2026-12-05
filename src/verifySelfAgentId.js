// Self Agent ID verification gate (Track 3 core), wired to the real SDK.
//
// How it works (docs.self.xyz / docs.celo.org/build/agents/self-agent-id):
// an agent signs every request with its key; `agent.fetch()` on the caller
// side adds x-self-agent-address / -signature / -timestamp headers. The
// SelfAgentVerifier middleware checks the signature, looks the agent up in
// the SelfAgentRegistry on Celo, confirms the human-proof provider is
// Self's own provider (requireSelfProvider — this is the anti-fake check),
// enforces age/OFAC flags and proof freshness, and rejects failures before
// the handler runs.
//
// Enabled only when SELF_VERIFICATION=on, so local development can run
// without a registered agent. When enabled but misconfigured, it fails
// closed (every gated request is rejected) rather than letting anyone in.

import { SelfAgentVerifier } from "@selfxyz/agent-sdk";

let verifier = null;
let verifierError = null;

if (process.env.SELF_VERIFICATION === "on") {
  try {
    verifier = SelfAgentVerifier.create()
      .network(process.env.SELF_NETWORK || "mainnet")
      .requireAge(18)
      .requireOFAC()
      .requireSelfProvider()
      .build();
  } catch (err) {
    verifierError = err;
    console.error("[self-verify] failed to build verifier:", err.message);
  }
}

// Express middleware for gated routes.
export function selfAgentGate(req, res, next) {
  if (process.env.SELF_VERIFICATION !== "on") return next(); // dev mode
  if (!verifier) {
    return res
      .status(503)
      .json({ served: false, reason: "Self Agent ID verification unavailable (misconfigured); failing closed" });
  }
  // The SDK middleware performs the full verification pipeline and rejects
  // unverified agents itself (401) before our handler runs.
  const mw = typeof verifier.expressMiddleware === "function" ? verifier.expressMiddleware() : verifier.auth();
  return mw(req, res, next);
}
