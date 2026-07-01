# High-Value DoraHacks Targets

Screening date: 2026-07-01.

Selection criteria:

- Prize size
- Probability of placing
- Organizer credibility
- Build complexity
- Ability to reuse ProofPilot components

## 1. Casper Agentic Buildathon 2026 - Qualification Round

Verdict: **Primary target**

- Prize: 150,000 USD headline pool
- Deadline: extended to July 7, 2026 on DoraHacks search result
- Fit: Agentic AI, DeFi, RWA, x402, MCP
- Organizer risk: low to medium; Casper Association and Casper Network have public official channels
- Complexity: medium; on-chain component is required, but a receipt-transfer proof is enough for qualification

Build: **ProofPilot**

ProofPilot is the first implementation. It creates paid RWA underwriting reports, x402-style quotes, MCP-ready tools, and Casper Testnet receipt anchors.

## 2. HashKey Chain Horizon Hackathon - Japan

Verdict: **Second target**

- Prize: 12,000 USDT
- Timeline: June 18 - July 14, 2026; registration deadline July 11
- Tracks: DeFi and AI
- Organizer risk: low; HashKey is an established, compliance-oriented crypto group
- Complexity: low to medium; HSK Chain is EVM-aligned, so ProofPilot can be ported quickly

Recommended project: **HSK Sentinel**

Reuse ProofPilot's underwriting/risk agent and adapt it into an AI DeFi risk copilot for HSK Chain:

- AI reads a lending/RWA vault proposal
- Scores collateral, liquidity, counterparty, and liquidation risk
- Stores risk attestations on HSK Chain
- Dashboard compares vaults and explains the recommendation

This is likely easier than Casper because EVM tooling is more familiar.

## 3. Tether Developers Cup

Verdict: **Third target**

- Prize: 8,000 USDt
- Deadline: July 14, 2026
- Tracks: Pears, QVAC, WDK
- Theme: football-themed product on Tether open-source stack
- Organizer risk: low; Tether ecosystem backing
- Complexity: low to medium if kept to a focused P2P app

Recommended project: **CupMesh**

A football-themed P2P match-prediction and prize-settlement app:

- Pears for serverless peer sync
- QVAC/local model mode for match summaries and fraud flags
- WDK-inspired wallet/payment flow for self-custody settlement
- No central server; judges can run two browser tabs as peers

This has lower prize upside but a high "finished, themed, understandable" probability.

## Rejected Or Deferred

- BNB Hack AI Trading Agent: strong organizers and 36,000 USD, but the listed deadline was June 21, 2026, so it is no longer enterable.
- The Turing Test Hackathon 2026: strong 100,000 USD pool, but DoraHacks results show submission period ended.
- Stellar Real-World ZK: reliable and interesting, but the July 3 extension leaves too little runway for a strong ZK build.
- CROO Agent Hackathon: good probability and simple agent-commerce theme, but organizer durability is less clear than Casper, HashKey, or Tether.
- Flare Summer Signal: reliable and has a longer runway, but the 12,000 USD pool is not materially better than HashKey while the Flare-specific implementation path is less reusable.
