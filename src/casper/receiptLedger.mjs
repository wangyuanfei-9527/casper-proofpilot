import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const receiptsDir = path.join(projectRoot, "data", "receipts");

export function createReceipt({ quote, proof, assessment }) {
  const issuedAt = new Date().toISOString();
  const payload = {
    schema: "proofpilot.casper.receipt.v1",
    issuedAt,
    quote,
    paymentProof: proof,
    assessment: {
      assetId: assessment.asset.assetId,
      model: assessment.model,
      riskScore: assessment.riskScore,
      riskBand: assessment.riskBand,
      action: assessment.action,
      artifactHash: assessment.artifactHash
    }
  };
  const receiptHash = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  return {
    ...payload,
    receiptHash,
    casperTransferId: hashToU64(receiptHash)
  };
}

export async function anchorReceipt(receipt) {
  await mkdir(receiptsDir, { recursive: true });
  const mode = process.env.CASPER_ENABLE_LIVE === "1" ? "live-command" : "dry-run";
  const filename = `${receipt.receiptHash.slice(0, 16)}.${mode === "dry-run" ? "local" : "command"}.json`;
  const command = buildCasperTransferCommand(receipt);
  const anchored = {
    mode,
    receiptHash: receipt.receiptHash,
    casperTransferId: receipt.casperTransferId,
    dryRunTransactionHash: `drycasper-${receipt.receiptHash.slice(0, 32)}`,
    explorerUrl: `https://testnet.cspr.live/deploy/${receipt.receiptHash}`,
    command,
    note:
      mode === "dry-run"
        ? "Dry-run only. Set CASPER_ENABLE_LIVE=1 and run the generated casper-client command with a funded testnet key to anchor on Casper."
        : "Live mode requested. Review and run the generated casper-client command from a secure terminal."
  };

  await writeFile(path.join(receiptsDir, filename), JSON.stringify({ receipt, anchored }, null, 2));
  return anchored;
}

export function buildCasperTransferCommand(receipt) {
  const nodeAddress = process.env.CASPER_NODE_ADDRESS || "https://node.testnet.casper.network";
  const chainName = process.env.CASPER_CHAIN_NAME || "casper-test";
  const amount = process.env.CASPER_RECEIPT_AMOUNT_MOTES || "2500000000";
  const paymentAmount = process.env.CASPER_PAYMENT_AMOUNT_MOTES || "100000000";
  const secretKeyPath = process.env.CASPER_SECRET_KEY_PATH || "/absolute/path/to/secret_key.pem";
  const target = process.env.CASPER_TARGET_ACCOUNT || "01your_testnet_public_key_here";

  return [
    "casper-client transfer -v",
    "--id 1",
    `--transfer-id ${receipt.casperTransferId}`,
    `--node-address ${nodeAddress}`,
    `--amount ${amount}`,
    `--secret-key ${secretKeyPath}`,
    `--chain-name ${chainName}`,
    `--target-account ${target}`,
    `--payment-amount ${paymentAmount}`
  ].join(" ");
}

function hashToU64(hash) {
  const slice = hash.slice(0, 15);
  return BigInt(`0x${slice}`).toString(10);
}
