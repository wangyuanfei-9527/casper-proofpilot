import assert from "node:assert/strict";
import { SAMPLE_ASSET, assessAsset, createFreeReport, createPremiumReport } from "../src/agent/riskEngine.mjs";
import { createPaymentQuote, mockPaymentProof, validatePaymentProof } from "../src/agent/quoteEngine.mjs";
import { createReceipt } from "../src/casper/receiptLedger.mjs";

const quote = createPaymentQuote({ assetId: SAMPLE_ASSET.assetId });
assert.equal(quote.network, "casper-test");
assert.ok(quote.challengeHash.length === 64);

const proof = mockPaymentProof(quote);
assert.equal(validatePaymentProof(quote, proof).ok, true);

const assessment = assessAsset(SAMPLE_ASSET);
assert.ok(assessment.riskScore >= 0 && assessment.riskScore <= 100);
assert.ok(["APPROVE", "APPROVE_WITH_HAIRCUT", "REJECT"].includes(assessment.action));
assert.ok(assessment.premiumDossier.stressCases.length > 0);

const freeReport = createFreeReport(SAMPLE_ASSET);
assert.equal(freeReport.tier, "free");
assert.ok(!Object.hasOwn(freeReport, "premiumDossier"));

const premiumReport = createPremiumReport(SAMPLE_ASSET);
assert.equal(premiumReport.tier, "premium");
assert.ok(premiumReport.assessment.premiumDossier.auditTrail.length > 0);

const receipt = createReceipt({ quote, proof, assessment });
assert.ok(receipt.receiptHash.length === 64);
assert.ok(Number(receipt.casperTransferId) > 0);

console.log("Smoke tests passed.");
