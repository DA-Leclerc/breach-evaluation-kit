# Breach Evaluation Kit

A small, deterministic TypeScript package for turning evidence-backed signals
into scored, reviewable findings.

This repository demonstrates evaluation patterns used when AI-generated
analysis must survive human review:

- schema-constrained evidence, signals, and findings;
- explicit separation of observed, corroborated, inferred, and forecast claims;
- versioned scoring so historical results remain reproducible;
- weighted axis scoring with honest missing-data coverage;
- tier-, impact-, confidence-, and severity-aware prioritization;
- minimum sampling warnings for nondeterministic model probes;
- blocking review gates for overstated or unsupported findings;
- synthetic fixtures, tests, and CI.

The example rubric, axes, values, and fixtures are intentionally synthetic.
This is not the Breach or Breach Pro production repository, production schema,
prompt set, scoring calibration, orchestration, or customer data.

## Why this exists

LLMs are good at drafting narrative and weak at consistently making discrete,
auditable judgments. This kit uses a simple division of labour:

1. Collect evidence with dates and source types.
2. Convert evidence into structured signals.
3. Compute scores and priority deterministically.
4. Gate unsupported claims before delivery.
5. Leave final approval to a human reviewer.

That structure makes a score reproducible and makes disagreements inspectable.

## Quick start

Requires Node.js 22+ and pnpm.

```bash
pnpm install
pnpm check
pnpm demo
```

The demo evaluates `examples/synthetic-evaluation.json` and prints:

- a normalized score;
- evidence coverage;
- a delivery decision;
- review issues;
- deterministically ranked findings.

## API

```ts
import { evaluate } from "@nordparadigm/breach-evaluation-kit";

const result = evaluate(input);

if (!result.ship) {
  console.error(result.issues);
}
```

Input is validated by Zod at runtime. A portable JSON Schema is provided at
`schema/evaluation-input.schema.json`.

## Scoring

Axis inputs are scored from 0 to 5. Each axis has an illustrative weight.
Missing values are represented as `null`, excluded from the numerator and
denominator, and exposed through `coverage`. Missing evidence is therefore not
quietly converted into a failing score.

Finding priority is deterministic:

```text
severity × impact × confidence × profile tier weight
```

The public weights are illustrative. Production calibration is intentionally
not included.

## Review gates

Errors block delivery. Warnings require attention but do not block it.

Examples:

- an observed claim must reference direct evidence;
- a critical claim must be directly grounded and high confidence;
- a forecast cannot ship as high or critical severity;
- every referenced evidence ID must exist;
- every rubric axis must appear exactly once;
- model-probe evidence should include at least three samples.

## Design notes

- The rubric version is part of every input and output.
- Ranking ties are resolved by stable IDs, so repeated evaluation is identical.
- Review issues include machine-readable codes and paths.
- The evaluator performs no network or model calls.
- Human review remains the final delivery gate.

See `docs/methodology.md` for the design boundaries and trade-offs.

## License

MIT. See `LICENSE`.
