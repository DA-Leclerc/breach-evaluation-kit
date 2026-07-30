# Methodology and publication boundary

## What this repository demonstrates

The kit demonstrates five production-oriented evaluation decisions:

1. **Evidence has a type and date.** A direct observation is different from an
   inference, forecast, or model-probe result.
2. **Discrete judgments are computed.** Models may help gather or summarize
   evidence, but scoring and ranking are deterministic.
3. **Missing data stays visible.** Null signals reduce coverage instead of
   silently becoming zero.
4. **Rubrics are versioned.** A calibration change creates a new version rather
   than rewriting the meaning of historical scores.
5. **Delivery is gated.** Unsupported high-severity claims block shipment, while
   uncertain but honestly labelled findings can remain for human review.

## Synthetic by design

The package is a bounded public extraction, not a source dump. It excludes:

- production prompts and model routing;
- production axes and calibrated scoring values;
- customer inputs, outputs, names, and identifiers;
- provider credentials, infrastructure, queues, and billing;
- competitor-research queries and source-selection logic;
- production quality-control exceptions;
- report templates and commercial delivery workflows.

The example data describes a fictional organization. URLs use `example.com`.

## Sampling rule

Nondeterministic model probes should be sampled at least three times before
they influence a client-facing finding. The threshold in this public kit is a
demonstration of the control, not a claim that three samples are sufficient
for every evaluation problem.

## Human review

`ship: true` means the deterministic checks found no blocking issue. It does
not mean the report is objectively correct or ready for unattended delivery.
A human reviewer remains responsible for:

- checking the cited evidence in context;
- confirming that severity matches actual business impact;
- detecting omissions and misleading framing;
- adjusting language for the intended audience;
- approving the final deliverable.

## Extending the kit

A production implementation should add:

- domain-specific schemas and evidence rules;
- calibration datasets and regression fixtures;
- stability checks across repeated model probes;
- provenance hashes or immutable evidence snapshots;
- review overrides with actor, reason, and timestamp;
- observability for every gate and deterministic transform.
