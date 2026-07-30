import { z } from "zod";

export const AXIS_KEYS = [
  "offer_clarity",
  "answerability",
  "evidence_quality",
  "competitive_context",
  "implementation_readiness",
  "governance_readiness",
] as const;

export const axisKeySchema = z.enum(AXIS_KEYS);
export const severitySchema = z.enum(["critical", "high", "medium", "low"]);
export const confidenceSchema = z.enum(["high", "medium", "low"]);
export const tierSchema = z.enum(["strategic", "operational", "tactical"]);
export const impactSchema = z.enum(["high", "medium", "low"]);
export const evidenceKindSchema = z.enum([
  "observed",
  "corroborated",
  "inferred",
  "forecast",
]);
export const sourceKindSchema = z.enum([
  "first_party",
  "official",
  "independent",
  "model_probe",
]);

export const evidenceSourceSchema = z.object({
  id: z.string().min(1),
  kind: sourceKindSchema,
  label: z.string().min(1),
  url: z.string().url().optional(),
  observedAt: z.iso.date(),
  excerpt: z.string().min(1).max(500),
  sampleCount: z.number().int().positive().optional(),
});

export const axisSignalSchema = z.object({
  axis: axisKeySchema,
  score: z.number().min(0).max(5).nullable(),
  evidenceIds: z.array(z.string().min(1)),
  rationale: z.string().min(1).max(500),
});

export const findingSchema = z.object({
  id: z.string().min(1),
  axis: axisKeySchema,
  title: z.string().min(1).max(120),
  claim: z.string().min(1).max(500),
  evidenceIds: z.array(z.string().min(1)),
  evidenceKind: evidenceKindSchema,
  severity: severitySchema,
  confidence: confidenceSchema,
  tier: tierSchema,
  impact: impactSchema,
});

export const evaluationInputSchema = z.object({
  rubricVersion: z.string().min(1),
  profile: z.enum(["growth", "operations", "risk_managed"]),
  sources: z.array(evidenceSourceSchema),
  signals: z.array(axisSignalSchema),
  findings: z.array(findingSchema),
});

export type AxisKey = z.infer<typeof axisKeySchema>;
export type Severity = z.infer<typeof severitySchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type Tier = z.infer<typeof tierSchema>;
export type Impact = z.infer<typeof impactSchema>;
export type EvidenceKind = z.infer<typeof evidenceKindSchema>;
export type EvidenceSource = z.infer<typeof evidenceSourceSchema>;
export type AxisSignal = z.infer<typeof axisSignalSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type EvaluationInput = z.infer<typeof evaluationInputSchema>;
