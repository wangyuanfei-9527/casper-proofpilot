import { SAMPLE_ASSET, assessAsset } from "../src/agent/riskEngine.mjs";
import { createPaymentQuote, mockPaymentProof } from "../src/agent/quoteEngine.mjs";
import { anchorReceipt, createReceipt } from "../src/casper/receiptLedger.mjs";

const quote = createPaymentQuote({ assetId: SAMPLE_ASSET.assetId });
const proof = mockPaymentProof(quote);
const assessment = assessAsset(SAMPLE_ASSET);
const receipt = createReceipt({ quote, proof, assessment });
const anchor = await anchorReceipt(receipt);

console.log(JSON.stringify({ quote, proof, assessment, receipt, anchor }, null, 2));
