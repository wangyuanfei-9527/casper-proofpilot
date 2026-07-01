# ProofPilot

ProofPilot is an agentic RWA underwriting prototype for the Casper Agentic Buildathon 2026 Qualification Round.

It demonstrates a freemium AI workflow:

1. A user generates a free screening report for a real-world asset.
2. The free report shows score, action, confidence, and top risk signals.
3. A premium dossier request returns an x402-style payment quote.
4. A payment proof unlocks stress cases, policy rationale, and the audit artifact.
5. The premium dossier receipt can be anchored to Casper Testnet with a transfer memo.

The app runs in dry-run mode by default so judges can evaluate it without private keys. When a funded Casper Testnet key is available, the generated `casper-client transfer` command anchors the receipt on-chain.

## Why this fits Casper

- **Agentic AI:** the underwriting agent makes an autonomous approve / haircut / reject decision.
- **RWA:** the sample asset is a trade invoice with counterparty, dispute, liquidity, and document signals.
- **Freemium x402-style payments:** basic screening is immediate; premium audit depth is released after payment proof.
- **MCP-ready surface:** `src/server/mcp-manifest.json` describes the tools an external agent can call.
- **Casper receipt:** each paid decision creates a deterministic hash and `transfer-id` for Casper Testnet anchoring.

## Quick Start

```bash
npm install
npm test
npm start
```

Open `http://localhost:4177`, generate a free screening, then unlock the premium dossier.

You can also run the full flow from the terminal:

```bash
npm run demo
```

## Live Casper Anchoring

Dry-run is enough for local review. To anchor a receipt on Casper Testnet:

1. Install `casper-client`.
2. Fund a Casper Testnet account.
3. Copy `.env.example` to `.env`.
4. Set:

```bash
CASPER_ENABLE_LIVE=1
CASPER_SECRET_KEY_PATH=/absolute/path/to/secret_key.pem
CASPER_TARGET_ACCOUNT=01your_testnet_public_key_here
```

5. Run `npm run demo` and execute the generated `casper-client transfer` command from a secure terminal.

The transfer amount and payment amount are configurable in `.env`.

## Submission Assets

- Product: `public/index.html`
- Logo: `public/proofpilot-logo.svg`
- MCP manifest: `src/server/mcp-manifest.json`
- Walkthrough video: `assets/video/proofpilot-walkthrough.webm`
- Demo script: `VIDEO_SCRIPT.md`
- Submission checklist: `SUBMISSION.md`

## Safety

This project is a hackathon prototype. It is not financial advice, credit advice, or a production underwriting system. Do not commit real keys or private customer documents.
