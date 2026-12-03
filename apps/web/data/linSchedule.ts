export const linCoordinator = "Calculateur de carrosserie";
export const linCycleMs = 30;

export const linSchedule = [
  { offsetMs: 0, id: 0x12, pid: 0x92, label: "Consigne d’éclairage", publisher: linCoordinator, data: "12 34", checksum: "27" },
  { offsetMs: 8, id: 0x15, pid: 0x55, label: "Mesure de luminosité", publisher: "Capteur de luminosité", data: "A4 08", checksum: "FD" },
  { offsetMs: 20, id: 0x27, pid: 0xe7, label: "État de l’éclairage", publisher: "Module d’éclairage", data: "02", checksum: "16" },
] as const;

type Observation = "complete" | "header_only" | "not_observed";

export const linPractice = linSchedule.map((slot): { slot: typeof slot; ms: number; observed: Observation } => ({
  slot,
  ms: linCycleMs + slot.offsetMs,
  observed: slot.id === 0x15 ? "header_only" : slot.id === 0x27 ? "not_observed" : "complete",
}));

export function linHex(value: number) {
  return value.toString(16).toUpperCase().padStart(2, "0");
}

export const linPracticeCsv = [
  "temps_attendu_ms,id_attendu,pid_observe,donnees_observees,somme_observee",
  ...linPractice.map(({ slot, ms, observed }) => [
    ms,
    linHex(slot.id),
    observed === "not_observed" ? "" : linHex(slot.pid),
    observed === "complete" ? slot.data : "",
    observed === "complete" ? slot.checksum : "",
  ].join(",")),
].join("\n") + "\n";
