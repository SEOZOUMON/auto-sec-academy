export type GatewayMode = "Normal" | "Maintenance";
type Segment = "Atelier" | "Commande" | "Supervision";
type FlowName = "Lecture d’état" | "Télémétrie";

type Flow = {
  source: Segment;
  destination: Segment;
  service: FlowName;
  mode: GatewayMode;
};
type Decision = "allow" | "deny";

export const gatewayRules = [
  { source: "Atelier", destination: "Commande", service: "Lecture d’état", mode: "Maintenance" },
  { source: "Commande", destination: "Supervision", service: "Télémétrie", mode: "Normal" },
] as const satisfies readonly Flow[];

export function gatewayDecision(flow: Flow): Decision {
  const { source, destination, service, mode } = flow;
  return gatewayRules.some((rule) => rule.source === source && rule.destination === destination
    && rule.service === service && rule.mode === mode) ? "allow" : "deny";
}

export const gatewayRecords = [
  { id: "A", ms: 5, source: "Atelier", destination: "Commande", service: "Lecture d’état", mode: "Maintenance", logged: "allow", seenOnExit: true },
  { id: "B", ms: 15, source: "Atelier", destination: "Commande", service: "Lecture d’état", mode: "Normal", logged: "deny", seenOnExit: false },
  { id: "C", ms: 30, source: "Commande", destination: "Supervision", service: "Télémétrie", mode: "Normal", logged: "allow", seenOnExit: false },
  { id: "D", ms: 45, source: "Supervision", destination: "Commande", service: "Lecture d’état", mode: "Normal", logged: "deny", seenOnExit: true },
] as const satisfies readonly (Flow & { id: string; ms: number; logged: Decision; seenOnExit: boolean })[];

export function gatewayEvidence(record: (typeof gatewayRecords)[number]) {
  const expected = gatewayDecision(record);
  if (record.logged !== expected || (expected === "deny" && record.seenOnExit)) return "inconsistent";
  if (expected === "allow" && !record.seenOnExit) return "unconfirmed";
  return "consistent";
}

export function gatewayDecisionLabel(decision: Decision) {
  return decision === "allow" ? "Autoriser" : "Refuser";
}

export const gatewayJournal = [
  "ID;TEMPS_MS;ENTREE;SORTIE;SERVICE;MODE;DECISION_JOURNAL;VU_SORTIE",
  ...gatewayRecords.map((record) => [
    record.id, record.ms, record.source, record.destination, record.service, record.mode,
    gatewayDecisionLabel(record.logged), record.seenOnExit ? "oui" : "non",
  ].join(";")),
].join("\n") + "\n";
