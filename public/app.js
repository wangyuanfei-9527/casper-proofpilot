const state = {
  asset: null,
  quote: null,
  freeReport: null
};

const $ = (id) => document.getElementById(id);

boot();

$("run-free").addEventListener("click", runFreeScreening);
$("unlock-premium").addEventListener("click", unlockPremium);

async function boot() {
  const sample = await get("/api/sample");
  state.asset = sample.sampleAsset;
  renderAsset(state.asset);
  $("quote-box").textContent = "Premium dossier locked.";

  const params = new URLSearchParams(location.search);
  if (params.get("autorun") === "1") {
    await runFreeScreening();
    await unlockPremium();
  }
}

async function runFreeScreening() {
  setBusy("run-free", true, "Screening...");
  setActivity("Running free screen", "The agent is scoring the deal file and extracting the top visible signals.", "pending");
  $("free-status").textContent = "Running";
  $("free-status").className = "status pending";
  try {
    const result = await post("/api/free-report", { asset: state.asset });
    state.freeReport = result.report;
    renderFreeReport(result.report);
    flash("free-report");
    setActivity(
      "Free screening complete",
      `${result.report.riskScore}/100 ${result.report.riskBand} risk. ${formatAction(result.report.action)}.`,
      "ready"
    );
    scrollReportIntoView("free-report");
  } catch (error) {
    setActivity("Free screening failed", error.message, "error");
  } finally {
    setBusy("run-free", false, "Generate free screening");
  }
}

async function unlockPremium() {
  if (!state.freeReport) {
    await runFreeScreening();
  }

  setBusy("unlock-premium", true, "Unlocking...");
  setActivity("Preparing premium quote", "Creating an x402-style quote for the audit dossier.", "pending");
  $("premium-status").textContent = "Quoting";
  $("premium-status").className = "status pending";

  try {
    const quoteRes = await post("/api/quote", { asset: state.asset });
    state.quote = quoteRes.quote;
    $("quote-box").textContent = JSON.stringify(toQuotePreview(state.quote), null, 2);

    const payment = await post("/api/mock-payment", { quote: state.quote });
    $("premium-status").textContent = "Payment accepted";
    $("premium-status").className = "status paid";
    setActivity("Payment proof accepted", "Mock payment completed. Releasing premium stress cases and Casper receipt.", "paid");

    const report = await post("/api/premium-report", {
      asset: state.asset,
      quote: state.quote,
      paymentProof: payment.paymentProof
    });

    renderPremiumReport(report);
    flash("premium-report");
    setActivity(
      "Premium dossier unlocked",
      `Casper receipt ready: ${report.receipt.receiptHash.slice(0, 16)}...`,
      "paid"
    );
    scrollReportIntoView("premium-report");
  } catch (error) {
    setActivity("Premium unlock failed", error.message, "error");
  } finally {
    setBusy("unlock-premium", false, "Unlock premium dossier");
  }
}

function renderAsset(asset) {
  $("asset-title").textContent = asset.assetId;
  $("asset-obligor").textContent = asset.obligor;
  $("asset-amount").textContent = `$${asset.amountUsd.toLocaleString()}`;
  $("asset-due").textContent = `${asset.dueInDays} days`;
  $("asset-facts").innerHTML = [
    ["Issuer", asset.issuer],
    ["Obligor", asset.obligor],
    ["Jurisdiction", asset.jurisdiction],
    ["Counterparty rating", asset.counterpartyRating],
    ["Payment history", `${asset.paymentHistoryDaysLate} avg days late`],
    ["Documents", asset.documents.join(", ")],
    ["Requested advance", `${Math.round(asset.requestedAdvanceRate * 100)}%`],
    ["Liquidity score", asset.liquidityScore.toFixed(2)]
  ]
    .map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`)
    .join("");
}

function renderFreeReport(report) {
  $("free-status").textContent = "Ready";
  $("free-status").className = "status ready";
  $("decision").textContent = report.action;
  $("risk-band").textContent = `${report.riskBand} risk`;
  $("risk-band").className = `status ${report.riskBand}`;
  $("risk-score").textContent = report.riskScore;
  $("summary").textContent = report.summary;
  $("signals").innerHTML = report.visibleSignals
    .map(
      (signal) => `
        <div class="signal ${signal.impact}">
          <span>${signal.label}</span>
          <strong>${signal.value}</strong>
        </div>
      `
    )
    .join("");
}

function renderPremiumReport(report) {
  const { assessment, receipt, anchor } = report;
  const dossier = assessment.premiumDossier;

  $("premium-empty").classList.add("hidden");
  $("premium-content").classList.remove("hidden");
  $("receipt-status").textContent = anchor.mode;
  $("receipt-status").className = "status paid";

  $("policy-list").innerHTML = dossier.policyRationale
    .map(
      (item) => `
        <div class="rationale-item">
          <span>${item.label}</span>
          <strong>${item.value}</strong>
          <p>${item.note}</p>
        </div>
      `
    )
    .join("");

  $("stress-list").innerHTML = dossier.stressCases
    .map(
      (item) => `
        <div class="stress-item ${item.severity}">
          <span>${item.scenario}</span>
          <strong>${item.impact}</strong>
        </div>
      `
    )
    .join("");

  $("receipt-box").textContent = JSON.stringify(
    {
      receiptHash: receipt.receiptHash,
      transferId: receipt.casperTransferId,
      dryRunTransactionHash: anchor.dryRunTransactionHash,
      command: anchor.command
    },
    null,
    2
  );
}

function toQuotePreview(quote) {
  return {
    quoteId: quote.quoteId,
    tier: "premium-dossier",
    amount: quote.amount.display,
    network: quote.network,
    expiresAt: quote.expiresAt,
    challengeHash: quote.challengeHash
  };
}

function setBusy(id, busy, label) {
  const button = $(id);
  button.disabled = busy;
  button.classList.toggle("loading", busy);
  if (label) {
    const icon = id === "run-free" ? "◇" : "◆";
    button.innerHTML = `<span aria-hidden="true">${icon}</span>${label}`;
  }
}

function setActivity(title, copy, tone = "ready") {
  $("activity-title").textContent = title;
  $("activity-copy").textContent = copy;
  $("activity").className = `activity ${tone}`;
}

function flash(className) {
  const el = document.querySelector(`.${className}`);
  if (!el) return;
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

function scrollReportIntoView(className) {
  const el = document.querySelector(`.${className}`);
  if (el && window.innerWidth < 900) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function formatAction(action) {
  return action.toLowerCase().replaceAll("_", " ");
}

async function get(url) {
  const response = await fetch(url);
  return response.json();
}

async function post(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return response.json();
}
