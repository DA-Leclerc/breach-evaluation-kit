import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { evaluate, PUBLIC_RUBRIC_VERSION } from "../dist/index.js";

const fixture = JSON.parse(
  readFileSync(
    new URL("../examples/synthetic-evaluation.json", import.meta.url),
    "utf8",
  ),
);

function cloneFixture() {
  return structuredClone(fixture);
}

test("scores a complete synthetic evaluation deterministically", () => {
  const first = evaluate(fixture);
  const second = evaluate(fixture);

  assert.deepEqual(first, second);
  assert.equal(first.ship, true);
  assert.ok(first.score > 0);
  assert.ok(first.coverage < 100);
});

test("ranks the strongest grounded finding first", () => {
  const result = evaluate(fixture);

  assert.equal(result.rankedFindings[0]?.id, "finding-offer");
  assert.ok(
    result.rankedFindings[0].priorityScore >
      result.rankedFindings[1].priorityScore,
  );
});

test("normalizes over available evidence instead of treating null as zero", () => {
  const withMissing = evaluate(fixture);
  const complete = cloneFixture();
  complete.signals.find(
    (signal) => signal.axis === "competitive_context",
  ).score = 0;

  const withZero = evaluate(complete);
  assert.ok(withMissing.score > withZero.score);
  assert.ok(withMissing.coverage < withZero.coverage);
});

test("blocks an unexpected rubric version", () => {
  const input = cloneFixture();
  input.rubricVersion = "public-demo-0.9.0";

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(
    result.issues.some((issue) => issue.code === "rubric_version_mismatch"),
  );
});

test("allows an explicitly selected historical rubric version", () => {
  const input = cloneFixture();
  input.rubricVersion = "public-demo-0.9.0";

  const result = evaluate(input, "public-demo-0.9.0");
  assert.ok(
    !result.issues.some((issue) => issue.code === "rubric_version_mismatch"),
  );
});

test("blocks a missing required axis", () => {
  const input = cloneFixture();
  input.signals = input.signals.filter(
    (signal) => signal.axis !== "answerability",
  );

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(result.issues.some((issue) => issue.code === "missing_axis"));
});

test("blocks duplicate axes", () => {
  const input = cloneFixture();
  input.signals.push(structuredClone(input.signals[0]));

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(result.issues.some((issue) => issue.code === "duplicate_axis"));
});

test("blocks unknown evidence references", () => {
  const input = cloneFixture();
  input.findings[0].evidenceIds = ["missing-source"];

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(result.issues.some((issue) => issue.code === "unknown_evidence"));
});

test("blocks observed claims grounded only in a model probe", () => {
  const input = cloneFixture();
  input.findings[0].evidenceKind = "observed";
  input.findings[0].evidenceIds = ["probe-answerability"];

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(
    result.issues.some((issue) => issue.code === "weak_observed_evidence"),
  );
});

test("blocks critical inferred findings", () => {
  const input = cloneFixture();
  input.findings[0].severity = "critical";
  input.findings[0].evidenceKind = "inferred";

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(result.issues.some((issue) => issue.code === "critical_not_direct"));
});

test("requires high confidence for critical findings", () => {
  const input = cloneFixture();
  input.findings[0].severity = "critical";
  input.findings[0].confidence = "medium";

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(
    result.issues.some(
      (issue) => issue.code === "critical_not_high_confidence",
    ),
  );
});

test("prevents forecasts from shipping as high severity", () => {
  const input = cloneFixture();
  input.findings[2].severity = "high";

  const result = evaluate(input);
  assert.equal(result.ship, false);
  assert.ok(result.issues.some((issue) => issue.code === "forecast_overstated"));
});

test("warns when a nondeterministic probe has fewer than three samples", () => {
  const input = cloneFixture();
  input.sources.find(
    (source) => source.kind === "model_probe",
  ).sampleCount = 2;

  const result = evaluate(input);
  assert.equal(result.ship, true);
  assert.ok(
    result.issues.some(
      (issue) =>
        issue.code === "undersampled_probe" && issue.level === "warning",
    ),
  );
});

test("exposes the current public rubric version", () => {
  assert.equal(PUBLIC_RUBRIC_VERSION, "public-demo-1.0.0");
});
