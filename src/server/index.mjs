import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SAMPLE_ASSET, createFreeReport, createPremiumReport } from "../agent/riskEngine.mjs";
import { createPaymentQuote, mockPaymentProof, validatePaymentProof } from "../agent/quoteEngine.mjs";
import { anchorReceipt, createReceipt } from "../casper/receiptLedger.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const publicDir = path.join(root, "public");
const port = Number(process.env.PORT || 4177);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/api/sample") {
      return json(res, 200, {
        project: "ProofPilot",
        targetHackathon: "Casper Agentic Buildathon 2026 - Qualification Round",
        sampleAsset: SAMPLE_ASSET
      });
    }

    if (req.method === "POST" && url.pathname === "/api/quote") {
      const body = await readJson(req);
      const asset = body.asset || SAMPLE_ASSET;
      return json(res, 200, { quote: createPaymentQuote({ assetId: asset.assetId }) });
    }

    if (req.method === "POST" && url.pathname === "/api/free-report") {
      const body = await readJson(req);
      const asset = body.asset || SAMPLE_ASSET;
      return json(res, 200, { report: createFreeReport(asset) });
    }

    if (req.method === "POST" && ["/api/report", "/api/premium-report"].includes(url.pathname)) {
      const body = await readJson(req);
      const asset = body.asset || SAMPLE_ASSET;
      const quote = body.quote || createPaymentQuote({ assetId: asset.assetId });

      if (!body.paymentProof) {
        return json(res, 402, {
          error: "payment_required",
          message: "The premium dossier requires an x402-style payment proof before release.",
          quote
        });
      }

      const validation = validatePaymentProof(quote, body.paymentProof);
      if (!validation.ok) {
        return json(res, 400, { error: "invalid_payment_proof", reason: validation.reason });
      }

      const { assessment } = createPremiumReport(asset);
      const receipt = createReceipt({ quote, proof: body.paymentProof, assessment });
      const anchor = await anchorReceipt(receipt);
      return json(res, 200, { tier: "premium", assessment, receipt, anchor });
    }

    if (req.method === "POST" && url.pathname === "/api/mock-payment") {
      const body = await readJson(req);
      return json(res, 200, { paymentProof: mockPaymentProof(body.quote) });
    }

    return serveStatic(url.pathname, res);
  } catch (error) {
    return json(res, 500, { error: "server_error", message: error.message });
  }
});

server.listen(port, () => {
  console.log(`ProofPilot running at http://localhost:${port}`);
});

async function serveStatic(routePath, res) {
  const normalized = routePath === "/" ? "/index.html" : routePath;
  const filePath = path.join(publicDir, normalized);
  if (!filePath.startsWith(publicDir)) {
    return json(res, 403, { error: "forbidden" });
  }
  try {
    const file = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": contentType(filePath),
      "Cache-Control": "no-store, max-age=0"
    });
    res.end(file);
  } catch {
    json(res, 404, { error: "not_found" });
  }
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function json(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload, null, 2));
}

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}
