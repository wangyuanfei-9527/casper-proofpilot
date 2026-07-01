import crypto from "node:crypto";

export function createPaymentQuote({ assetId, reportType = "rwa-underwriting" }) {
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + 15 * 60 * 1000);
  const nonce = crypto.randomBytes(12).toString("hex");
  const quote = {
    quoteId: `quote-${nonce}`,
    protocol: "x402-style",
    network: "casper-test",
    assetId,
    reportType,
    amount: {
      token: "CSPR",
      motes: "2500000000",
      display: "2.5 CSPR"
    },
    recipient: process.env.CASPER_TARGET_ACCOUNT || "demo-casper-testnet-recipient",
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    memo: `ProofPilot paid report for ${assetId}`,
    requiredProofFields: ["quoteId", "payer", "receiptHash", "transactionHash"]
  };

  return {
    ...quote,
    challengeHash: hashQuote(quote)
  };
}

export function mockPaymentProof(quote) {
  return {
    quoteId: quote.quoteId,
    payer: "demo-agent-wallet",
    status: "mock-paid",
    transactionHash: `drypay-${hashQuote(quote).slice(0, 24)}`,
    paidAt: new Date().toISOString()
  };
}

export function validatePaymentProof(quote, proof) {
  if (!proof || typeof proof !== "object") {
    return { ok: false, reason: "missing payment proof" };
  }
  if (proof.quoteId !== quote.quoteId) {
    return { ok: false, reason: "payment proof quoteId does not match quote" };
  }
  if (!["mock-paid", "paid"].includes(proof.status)) {
    return { ok: false, reason: "payment proof is not paid" };
  }
  if (!proof.transactionHash) {
    return { ok: false, reason: "payment proof lacks transactionHash" };
  }
  if (new Date(quote.expiresAt).getTime() < Date.now()) {
    return { ok: false, reason: "quote expired" };
  }
  return { ok: true };
}

export function hashQuote(quote) {
  return crypto.createHash("sha256").update(JSON.stringify(quote)).digest("hex");
}
