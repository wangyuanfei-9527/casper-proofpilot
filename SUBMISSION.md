# DoraHacks Submission Draft

## Project

**ProofPilot: freemium agentic RWA underwriting with Casper receipts**

## One-liner

ProofPilot gives users an immediate free RWA risk screen, then sells a premium underwriting dossier with x402-style payment proof and a Casper Testnet receipt.

## Track Fit

Casper Agentic Buildathon 2026 - Qualification Round.

Primary category: Agentic AI + RWA.

## What It Does

- Generates a free screening report without payment.
- Issues a payment quote before releasing the premium dossier.
- Runs an explainable agent over invoice, counterparty, dispute, liquidity, and default-risk signals.
- Produces an approve / haircut / reject decision with a confidence score.
- Adds premium stress cases, advance-rate rationale, and expected-loss detail.
- Creates a deterministic receipt hash from the premium report.
- Generates a Casper Testnet transfer command using the receipt hash as the audit anchor.
- Exposes an MCP-ready manifest for external agents.

## Why It Should Win

- It is tightly aligned with Casper's agent economy narrative: autonomous services, freemium x402-style payment flow, MCP-callable tools, and on-chain receipts.
- The business model is realistic: free screening builds trust, premium auditability creates the paid value.
- The product is demoable without secret keys and can be moved to live Casper Testnet with a funded account.
- It focuses on a useful, judge-readable RWA workflow instead of a generic chatbot.

## Required Links

- GitHub: TODO
- Demo video: TODO
- Live demo: TODO
- Casper Testnet deploy / transfer hash: TODO after funded testnet key is available

## Build Notes

Run:

```bash
npm install
npm test
npm start
```

Open:

```text
http://localhost:4177
```

## Known Gaps Before Final Submission

- Replace dry-run receipt with a real Casper Testnet transfer hash.
- Record a 90-120 second walkthrough.
- Publish the repository and add screenshots.
