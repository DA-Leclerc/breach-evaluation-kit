import {
  AXIS_KEYS,
  evaluationInputSchema,
  type AxisKey,
  type EvaluationInput,
  type Finding,
} from "./schema.js";
import {
  AXIS_WEIGHTS,
  CONFIDENCE_MULTIPLIER,
  IMPACT_MULTIPLIER,
  MAX_PRIORITY_RAW_SCORE,
  PROFILE_TIER_WEIGHTS,
  PUBLIC_RUBRIC_VERSION,
  SEVERITY_MULTIPLIER,
} from "./rubric.js";

export type ReviewIssue = {
  code:
    | "rubric_version_mismatch"
    | "duplicate_source"
    | "duplicate_axis"
    | "missing_axis"
    | "unknown_evidence"
    | "weak_observed_evidence"
    | "critical_not_direct"
    | "critical_not_high_confidence"
    | "forecast_overstated"
    | "undersampled_probe";
  level: "error" | "warning";
  path: string;
  message: string;
};

export type RankedFinding = Finding & {
  priorityScore: number;
};

export type EvaluationResult = {
  rubricVersion: string;
  score: number | null;
  coverage: number;
  ship: boolean;
  issues: ReviewIssue[];
  rankedFindings: RankedFinding[];
};

function round(value: number, precision = 2): number {
  const factor = 10 ** precision;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function priorityScore(
  finding: Finding,
  profile: EvaluationInput["profile"],
): number {
  const raw =
    SEVERITY_MULTIPLIER[finding.severity] *
    IMPACT_MULTIPLIER[finding.impact] *
    CONFIDENCE_MULTIPLIER[finding.confidence] *
    PROFILE_TIER_WEIGHTS[profile][finding.tier];

  return Math.round((raw / MAX_PRIORITY_RAW_SCORE) * 100);
}

function validateStructure(input: EvaluationInput): ReviewIssue[] {
  const issues: ReviewIssue[] = [];
  const sourceIds = new Set<string>();

  input.sources.forEach((source, index) => {
    if (sourceIds.has(source.id)) {
      issues.push({
        code: "duplicate_source",
        level: "error",
        path: `sources[${index}].id`,
        message: `Evidence source "${source.id}" appears more than once.`,
      });
    }
    sourceIds.add(source.id);

    if (
      source.kind === "model_probe" &&
      (source.sampleCount ?? 0) < 3
    ) {
      issues.push({
        code: "undersampled_probe",
        level: "warning",
        path: `sources[${index}].sampleCount`,
        message:
          "Nondeterministic model-probe evidence should use at least three samples.",
      });
    }
  });

  const seenAxes = new Set<AxisKey>();
  input.signals.forEach((signal, index) => {
    if (seenAxes.has(signal.axis)) {
      issues.push({
        code: "duplicate_axis",
        level: "error",
        path: `signals[${index}].axis`,
        message: `Axis "${signal.axis}" appears more than once.`,
      });
    }
    seenAxes.add(signal.axis);

    signal.evidenceIds.forEach((evidenceId) => {
      if (!sourceIds.has(evidenceId)) {
        issues.push({
          code: "unknown_evidence",
          level: "error",
          path: `signals[${index}].evidenceIds`,
          message: `Axis "${signal.axis}" references unknown evidence "${evidenceId}".`,
        });
      }
    });
  });

  AXIS_KEYS.forEach((axis) => {
    if (!seenAxes.has(axis)) {
      issues.push({
        code: "missing_axis",
        level: "error",
        path: "signals",
        message: `Required axis "${axis}" is missing.`,
      });
    }
  });

  input.findings.forEach((finding, index) => {
    const evidence = finding.evidenceIds
      .map((id) => input.sources.find((source) => source.id === id))
      .filter((source) => source !== undefined);

    finding.evidenceIds.forEach((evidenceId) => {
      if (!sourceIds.has(evidenceId)) {
        issues.push({
          code: "unknown_evidence",
          level: "error",
          path: `findings[${index}].evidenceIds`,
          message: `Finding "${finding.id}" references unknown evidence "${evidenceId}".`,
        });
      }
    });

    const hasDirectSource = evidence.some((source) =>
      ["first_party", "official", "independent"].includes(source.kind),
    );

    if (
      finding.evidenceKind === "observed" &&
      (!hasDirectSource || evidence.length === 0)
    ) {
      issues.push({
        code: "weak_observed_evidence",
        level: "error",
        path: `findings[${index}].evidenceIds`,
        message: `Observed finding "${finding.id}" requires direct evidence.`,
      });
    }

    if (
      finding.severity === "critical" &&
      !["observed", "corroborated"].includes(finding.evidenceKind)
    ) {
      issues.push({
        code: "critical_not_direct",
        level: "error",
        path: `findings[${index}].evidenceKind`,
        message: `Critical finding "${finding.id}" must be directly grounded.`,
      });
    }

    if (
      finding.severity === "critical" &&
      finding.confidence !== "high"
    ) {
      issues.push({
        code: "critical_not_high_confidence",
        level: "error",
        path: `findings[${index}].confidence`,
        message: `Critical finding "${finding.id}" requires high confidence.`,
      });
    }

    if (
      finding.evidenceKind === "forecast" &&
      ["critical", "high"].includes(finding.severity)
    ) {
      issues.push({
        code: "forecast_overstated",
        level: "error",
        path: `findings[${index}].severity`,
        message: `Forecast finding "${finding.id}" cannot ship above medium severity.`,
      });
    }
  });

  return issues;
}

function computeScore(input: EvaluationInput): {
  score: number | null;
  coverage: number;
} {
  let weightedPoints = 0;
  let availableWeight = 0;

  for (const signal of input.signals) {
    if (signal.score === null) continue;
    const weight = AXIS_WEIGHTS[signal.axis];
    weightedPoints += (signal.score / 5) * weight;
    availableWeight += weight;
  }

  if (availableWeight === 0) {
    return { score: null, coverage: 0 };
  }

  return {
    score: round((weightedPoints / availableWeight) * 100, 1),
    coverage: round(availableWeight * 100, 1),
  };
}

export function evaluate(
  rawInput: unknown,
  expectedRubricVersion = PUBLIC_RUBRIC_VERSION,
): EvaluationResult {
  const input = evaluationInputSchema.parse(rawInput);
  const issues = validateStructure(input);

  if (input.rubricVersion !== expectedRubricVersion) {
    issues.unshift({
      code: "rubric_version_mismatch",
      level: "error",
      path: "rubricVersion",
      message: `Expected rubric "${expectedRubricVersion}", received "${input.rubricVersion}".`,
    });
  }

  const { score, coverage } = computeScore(input);
  const rankedFindings = input.findings
    .map((finding) => ({
      ...finding,
      priorityScore: priorityScore(finding, input.profile),
    }))
    .sort(
      (a, b) =>
        b.priorityScore - a.priorityScore || a.id.localeCompare(b.id),
    );

  return {
    rubricVersion: input.rubricVersion,
    score,
    coverage,
    ship: !issues.some((issue) => issue.level === "error"),
    issues,
    rankedFindings,
  };
}
