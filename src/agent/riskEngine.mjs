import crypto from "node:crypto";

export const SAMPLE_ASSET = {
  assetId: "invoice-GLD-2026-0714",
  assetType: "trade-invoice",
  issuer: "HarborGrid Energy Services",
  obligor: "Northline Municipal Utility",
  amountUsd: 42000,
  dueInDays: 38,
  jurisdiction: "EU",
  currency: "USD",
  counterpartyRating: "B+",
  paymentHistoryDaysLate: 9,
  documents: ["invoice", "delivery-note", "purchase-order", "utility-confirmation"],
  sanctionsHits: 0,
  disputeSignals: 1,
  liquidityScore: 0.67,
  marketVolatility: 0.31,
  historicalDefaultRate: 0.037,
  requestedAdvanceRate: 0.82
};

const ratingMap = {
  "A+": 92,
  A: 88,
  "A-": 84,
  "B+": 76,
  B: 70,
  "B-": 64,
  C: 48
};

export function stableHash(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function assessAsset(asset = SAMPLE_ASSET) {
  const docCoverage = Math.min(asset.documents.length / 4, 1);
  const ratingScore = ratingMap[asset.counterpartyRating] ?? 58;
  const latenessPenalty = Math.min(asset.paymentHistoryDaysLate * 1.2, 18);
  const disputePenalty = asset.disputeSignals * 9;
  const sanctionsPenalty = asset.sanctionsHits > 0 ? 55 : 0;
  const volatilityPenalty = Math.round(asset.marketVolatility * 16);
  const defaultPenalty = Math.round(asset.historicalDefaultRate * 220);
  const liquidityBonus = Math.round(asset.liquidityScore * 12);
  const coverageBonus = Math.round(docCoverage * 12);

  const rawScore =
    ratingScore +
    liquidityBonus +
    coverageBonus -
    latenessPenalty -
    disputePenalty -
    sanctionsPenalty -
    volatilityPenalty -
    defaultPenalty;

  const riskScore = Math.max(0, Math.min(100, Math.round(rawScore)));
  const lossGivenDefault = 0.42 + asset.marketVolatility * 0.18 - asset.liquidityScore * 0.08;
  const expectedLoss = asset.amountUsd * asset.historicalDefaultRate * lossGivenDefault;
  const maxAdvanceRate = Math.max(0.45, Math.min(0.86, 0.5 + riskScore / 250));
  const recommendedAdvanceUsd = Math.round(asset.amountUsd * maxAdvanceRate);
  const requestedAdvanceUsd = Math.round(asset.amountUsd * asset.requestedAdvanceRate);

  const signals = [
    {
      label: "Document coverage",
      value: `${asset.documents.length}/4 core documents`,
      impact: docCoverage >= 1 ? "positive" : "watch"
    },
    {
      label: "Counterparty quality",
      value: `${asset.counterpartyRating} internal proxy`,
      impact: ratingScore >= 75 ? "positive" : "watch"
    },
    {
      label: "Payment behavior",
      value: `${asset.paymentHistoryDaysLate} avg days late`,
      impact: asset.paymentHistoryDaysLate <= 7 ? "positive" : "watch"
    },
    {
      label: "Dispute scan",
      value: `${asset.disputeSignals} unresolved signal`,
      impact: asset.disputeSignals === 0 ? "positive" : "negative"
    },
    {
      label: "Sanctions check",
      value: `${asset.sanctionsHits} hits`,
      impact: asset.sanctionsHits === 0 ? "positive" : "negative"
    }
  ];

  const action =
    sanctionsPenalty > 0
      ? "REJECT"
      : requestedAdvanceUsd <= recommendedAdvanceUsd
        ? "APPROVE"
        : "APPROVE_WITH_HAIRCUT";

  const riskBand = riskScore >= 78 ? "low" : riskScore >= 62 ? "medium" : "high";
  const confidence = Math.max(0.52, Math.min(0.93, 0.58 + docCoverage * 0.18 + asset.liquidityScore * 0.17));

  return {
    asset,
    model: "proofpilot-rwa-risk-v0.1",
    riskScore,
    riskBand,
    confidence: Number(confidence.toFixed(2)),
    action,
    expectedLossUsd: Math.round(expectedLoss),
    requestedAdvanceUsd,
    recommendedAdvanceUsd,
    recommendedAdvanceRate: Number(maxAdvanceRate.toFixed(2)),
    signals,
    explanation: buildExplanation(asset, riskScore, action, recommendedAdvanceUsd),
    premiumDossier: buildPremiumDossier(asset, {
      riskScore,
      riskBand,
      confidence,
      expectedLoss,
      recommendedAdvanceUsd,
      requestedAdvanceUsd,
      maxAdvanceRate
    }),
    artifactHash: stableHash({ asset, riskScore, action, recommendedAdvanceUsd, signals })
  };
}

export function createFreeReport(asset = SAMPLE_ASSET) {
  const assessment = assessAsset(asset);
  return {
    tier: "free",
    assetId: assessment.asset.assetId,
    model: assessment.model,
    riskScore: assessment.riskScore,
    riskBand: assessment.riskBand,
    confidence: assessment.confidence,
    action: assessment.action,
    summary: assessment.explanation,
    visibleSignals: assessment.signals.slice(0, 4),
    upgradeReasons: [
      "Stress-case loss estimate",
      "Advance-rate policy rationale",
      "Casper-anchored audit receipt",
      "Exportable decision artifact"
    ]
  };
}

export function createPremiumReport(asset = SAMPLE_ASSET) {
  const assessment = assessAsset(asset);
  return {
    tier: "premium",
    assessment
  };
}

function buildExplanation(asset, riskScore, action, recommendedAdvanceUsd) {
  if (action === "REJECT") {
    return "The agent rejects this asset because sanctions screening found a blocking signal. No advance should be issued until the counterparty is cleared.";
  }

  const stance =
    action === "APPROVE"
      ? "The requested advance is inside the model's risk envelope."
      : "The requested advance is above the model's risk envelope, so the agent recommends a haircut.";

  return `${stance} ${asset.obligor} shows usable document coverage and moderate liquidity, but late payments and one dispute signal keep the risk score at ${riskScore}. Recommended maximum advance is ${recommendedAdvanceUsd} ${asset.currency}.`;
}

function buildPremiumDossier(asset, metrics) {
  const stressLoss = Math.round(metrics.expectedLoss * 1.65);
  const recoveryDelayDays = Math.round(18 + asset.paymentHistoryDaysLate * 1.6 + asset.disputeSignals * 12);
  const haircutUsd = Math.max(0, metrics.requestedAdvanceUsd - metrics.recommendedAdvanceUsd);

  return {
    paidDeliverable: "Premium underwriting dossier",
    policyRationale: [
      {
        label: "Advance ceiling",
        value: `${Math.round(metrics.maxAdvanceRate * 100)}%`,
        note: "Set by risk score, liquidity, and dispute pressure."
      },
      {
        label: "Recommended haircut",
        value: `$${haircutUsd.toLocaleString()}`,
        note: "Difference between requested and model-approved advance."
      },
      {
        label: "Expected loss",
        value: `$${Math.round(metrics.expectedLoss).toLocaleString()}`,
        note: "Base-case loss from default probability and liquidation recovery."
      }
    ],
    stressCases: [
      {
        scenario: "Obligor pays 30 days late",
        impact: `$${stressLoss.toLocaleString()} stressed loss`,
        severity: metrics.riskBand === "high" ? "high" : "medium"
      },
      {
        scenario: "Dispute escalates to collection",
        impact: `${recoveryDelayDays} day recovery delay`,
        severity: asset.disputeSignals > 0 ? "high" : "medium"
      },
      {
        scenario: "Secondary liquidity tightens",
        impact: `${Math.round((1 - asset.liquidityScore) * 22)}% exit discount`,
        severity: asset.liquidityScore > 0.7 ? "low" : "medium"
      }
    ],
    auditTrail: [
      "Input file normalized",
      "Counterparty proxy rating scored",
      "Document coverage checked",
      "Loss estimate and advance limit computed",
      "Receipt hash prepared for Casper anchoring"
    ],
    nextActions: [
      "Approve only up to the recommended advance ceiling.",
      "Ask issuer to resolve the open dispute before increasing exposure.",
      "Anchor the premium report receipt on Casper for audit review."
    ]
  };
}
