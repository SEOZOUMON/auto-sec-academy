export const idsThresholds = ["A", "B"] as const;

export const idsWindows = [
  { id: "W01", anomaly: false, A: null, B: null },
  { id: "W02", anomaly: true, A: 25, B: 25 },
  { id: "W03", anomaly: false, A: 20, B: null },
  { id: "W04", anomaly: true, A: 30, B: 35 },
  { id: "W05", anomaly: false, A: null, B: null },
  { id: "W06", anomaly: false, A: 20, B: 50 },
  { id: "W07", anomaly: true, A: 40, B: 55 },
  { id: "W08", anomaly: false, A: null, B: null },
  { id: "W09", anomaly: false, A: 35, B: null },
  { id: "W10", anomaly: true, A: 45, B: null },
  { id: "W11", anomaly: false, A: null, B: null },
  { id: "W12", anomaly: false, A: null, B: null },
] as const;

export const idsCriteria = { minRecall: 75, maxFalseAlarms: 1, maxDelayMs: 60 } as const;

export function measureIdsThreshold(threshold: (typeof idsThresholds)[number]) {
  const positives = idsWindows.filter(({ anomaly }) => anomaly);
  const negatives = idsWindows.filter(({ anomaly }) => !anomaly);
  const detectionDelays = positives.map((row) => row[threshold]).filter((delay) => delay !== null);
  const falseAlarms = negatives.filter((row) => row[threshold] !== null).length;
  const recall = 100 * detectionDelays.length / positives.length;
  const maxDelayMs = detectionDelays.length ? Math.max(...detectionDelays) : null;

  return {
    detected: detectionDelays.length,
    missed: positives.length - detectionDelays.length,
    falseAlarms,
    recall,
    maxDelayMs,
    passes: recall >= idsCriteria.minRecall && falseAlarms <= idsCriteria.maxFalseAlarms
      && maxDelayMs !== null && maxDelayMs <= idsCriteria.maxDelayMs,
  };
}

export const idsReviewCsv = [
  "fenetre,anomalie_reference,delai_alerte_A_ms,delai_alerte_B_ms",
  ...idsWindows.map(({ id, anomaly, A, B }) => [id, anomaly ? "oui" : "non", A ?? "", B ?? ""].join(",")),
].join("\n") + "\n";
