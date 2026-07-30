import type {
  AxisKey,
  Confidence,
  Impact,
  Severity,
  Tier,
} from "./schema.js";

export const PUBLIC_RUBRIC_VERSION = "public-demo-1.0.0";

/**
 * Illustrative public weights. They preserve the scoring structure used in
 * production work without disclosing any production calibration.
 */
export const AXIS_WEIGHTS: Readonly<Record<AxisKey, number>> = {
  offer_clarity: 0.18,
  answerability: 0.2,
  evidence_quality: 0.2,
  competitive_context: 0.14,
  implementation_readiness: 0.16,
  governance_readiness: 0.12,
};

export const PROFILE_TIER_WEIGHTS = {
  growth: {
    strategic: 1.25,
    operational: 1,
    tactical: 0.8,
  },
  operations: {
    strategic: 1,
    operational: 1.25,
    tactical: 0.9,
  },
  risk_managed: {
    strategic: 1.15,
    operational: 1.1,
    tactical: 0.85,
  },
} as const satisfies Record<string, Record<Tier, number>>;

export const SEVERITY_MULTIPLIER: Readonly<Record<Severity, number>> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const CONFIDENCE_MULTIPLIER: Readonly<Record<Confidence, number>> = {
  high: 1,
  medium: 0.8,
  low: 0.55,
};

export const IMPACT_MULTIPLIER: Readonly<Record<Impact, number>> = {
  high: 1.25,
  medium: 1,
  low: 0.75,
};

export const MAX_PRIORITY_RAW_SCORE =
  SEVERITY_MULTIPLIER.critical *
  IMPACT_MULTIPLIER.high *
  CONFIDENCE_MULTIPLIER.high *
  Math.max(
    ...Object.values(PROFILE_TIER_WEIGHTS).flatMap((profile) =>
      Object.values(profile),
    ),
  );
