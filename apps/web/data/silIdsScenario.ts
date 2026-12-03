type ValidationScenario = {
  id: string;
  version: string;
  title: string;
  thresholds: readonly number[];
  criteria: { maxFalsePositives: number; maxFalseNegatives: number };
  samples: readonly { id: string; score: number; anomaly: boolean }[];
};

export const silIdsScenario = {
  id: "sil-ids-trace",
  version: "1.0.0",
  title: "Validation SIL d’un détecteur d’anomalies",
  thresholds: [4, 6, 8],
  criteria: { maxFalsePositives: 1, maxFalseNegatives: 0 },
  samples: [
    { id: "F01", score: 0, anomaly: false },
    { id: "F02", score: 8, anomaly: true },
    { id: "F03", score: 4, anomaly: false },
    { id: "F04", score: 2, anomaly: false },
    { id: "F05", score: 6, anomaly: true },
    { id: "F06", score: 3, anomaly: false },
    { id: "F07", score: 1, anomaly: false },
    { id: "F08", score: 5, anomaly: false },
    { id: "F09", score: 7, anomaly: true },
    { id: "F10", score: 6, anomaly: false },
  ],
} as const satisfies ValidationScenario;

export const matrixFields = {
  truePositive: "Vrais positifs",
  falsePositive: "Faux positifs",
  trueNegative: "Vrais négatifs",
  falseNegative: "Faux négatifs",
} as const;

export type MatrixField = keyof typeof matrixFields;
export type ConfusionMatrix = Record<MatrixField, number>;
export type SilIdsAnswer = ConfusionMatrix & { threshold: number };
type AssessmentField = keyof SilIdsAnswer;
export const assessmentFields = ["threshold", "truePositive", "falsePositive", "trueNegative", "falseNegative"] as const;

export function evaluateSilThreshold(threshold: number): ConfusionMatrix {
  const matrix: ConfusionMatrix = { truePositive: 0, falsePositive: 0, trueNegative: 0, falseNegative: 0 };
  for (const { score, anomaly } of silIdsScenario.samples) {
    const detected = score >= threshold;
    if (detected && anomaly) matrix.truePositive += 1;
    if (detected && !anomaly) matrix.falsePositive += 1;
    if (!detected && !anomaly) matrix.trueNegative += 1;
    if (!detected && anomaly) matrix.falseNegative += 1;
  }
  return matrix;
}

export function gradeSilIds(answer: SilIdsAnswer): Record<AssessmentField, boolean> {
  const matrix = evaluateSilThreshold(answer.threshold);
  const { maxFalsePositives, maxFalseNegatives } = silIdsScenario.criteria;
  return {
    threshold: silIdsScenario.thresholds.some((threshold) => threshold === answer.threshold)
      && matrix.falsePositive <= maxFalsePositives
      && matrix.falseNegative <= maxFalseNegatives,
    truePositive: answer.truePositive === matrix.truePositive,
    falsePositive: answer.falsePositive === matrix.falsePositive,
    trueNegative: answer.trueNegative === matrix.trueNegative,
    falseNegative: answer.falseNegative === matrix.falseNegative,
  };
}

export function isSilIdsAnswer(value: unknown): value is SilIdsAnswer {
  if (value === null || typeof value !== "object") return false;
  const answer = value as Record<string, unknown>;
  return assessmentFields.every((key) => {
    const field = answer[key];
    return typeof field === "number" && Number.isInteger(field)
      && field >= 0 && field <= silIdsScenario.samples.length;
  });
}
