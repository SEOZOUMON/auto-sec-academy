import { gatewayDecisionLabel, gatewayRecords } from "./gatewayPolicy";

const gatewayEvent = gatewayRecords.find(({ id }) => id === "D");
if (!gatewayEvent) throw new Error("Le cas D de la passerelle est requis");

const exitClockOffset = 7;
export const incidentEvents = [
  { id: "E1", source: "Journal de passerelle", rawMs: gatewayEvent.ms, offsetMs: 0, detail: `Cas D · décision enregistrée ${gatewayDecisionLabel(gatewayEvent.logged)}.` },
  { id: "E2", source: "Mesure de sortie", rawMs: gatewayEvent.ms + exitClockOffset, offsetMs: exitClockOffset, detail: "Cas D · événement corrélé observé en sortie." },
  { id: "E3", source: "Suivi de validation", rawMs: 67, offsetMs: 0, detail: "L’écart est signalé pour triage sur le banc." },
] as const;

export function alignedIncidentTime({ rawMs, offsetMs }: { rawMs: number; offsetMs: number }) {
  return rawMs - offsetMs;
}

export const incidentStages = [
  { name: "Observer", question: "Qu’est-ce qui est établi ?", content: "Le journal consigne un refus et un événement corrélé est visible en sortie. L’écart est un constat de mesure. La cause reste à déterminer." },
  { name: "Préserver", question: "De quelles pièces a-t-on besoin ?", content: "Conserve les relevés d’origine, les versions, le périmètre de capture et le décalage d’horloge. Utilise des copies pour l’analyse." },
  { name: "Contenir", question: "Comment limiter les effets ?", content: "Fais approuver une mesure temporaire ciblée par le responsable du banc. Prévois un retour arrière et vérifie les échanges de fonctionnement légitimes." },
  { name: "Reprendre", question: "Quels critères autorisent un retour au service ?", content: "Rejoue les essais d’autorisation et de refus dans les modes couverts, confirme les observations en sortie et fais consigner la décision de reprise ainsi que le suivi." },
] as const;

export const incidentAssessment = [
  { id: "chronologie", prompt: "Quel constat soutient la chronologie après correction de l’horloge ?", options: [
    "E2 est observé 7 ms après E1 sur la référence commune.",
    `E1 et E2 sont alignés à ${alignedIncidentTime(incidentEvents[0])} ms sur la référence du banc. Leur ordre exact reste indéterminé à cette résolution.`,
    "E2 a causé la décision de la passerelle.",
  ], correct: 1, feedback: "Soustrais le décalage de la sonde à l’horodatage brut. Un alignement temporel aide à corréler les observations." },
  { id: "triage", prompt: "Que peux-tu conclure au triage ?", options: [
    "Une attaque est confirmée.",
    "La passerelle a nécessairement fait passer le flux.",
    "Il existe un écart entre le journal et l’observation de sortie. La cause reste à vérifier.",
  ], correct: 2, feedback: "Le journal et la sortie sont des sources différentes. Consigne l’écart avant d’attribuer une cause." },
  { id: "preuve", prompt: "Quelles pièces faut-il préserver ?", options: [
    "Les relevés d’origine avec les informations de capture, d’horloge et de configuration.",
    "Une transcription des verdicts corrigés seulement.",
    "Le relevé le plus récent uniquement.",
  ], correct: 0, feedback: "Conserve les données brutes et les métadonnées. Documente les traitements effectués sur les copies." },
  { id: "reprise", prompt: "Quel critère de reprise est justifié pour ce banc ?", options: [
    "La disparition de l’alerte pendant un essai.",
    "Des essais de refus et d’autorisation concluants, avec observations corrélées et une décision de reprise consignée.",
    "Le redémarrage de la passerelle.",
  ], correct: 1, feedback: "Teste la mesure et ses effets sur les échanges légitimes. Rattache la décision aux résultats et au périmètre couvert." },
] as const;

export const incidentWorksheet = [
  "# Compte rendu de réponse à un incident — scénario de passerelle",
  "",
  "| ID | Source | Temps brut (ms) | Décalage (ms) | Temps aligné (ms) | Observation |",
  "| --- | --- | --- | --- | --- | --- |",
  ...incidentEvents.map((event) => `| ${event.id} | ${event.source} | ${event.rawMs} | ${event.offsetMs} | À calculer | ${event.detail} |`),
  "",
  "## Triage et périmètre",
  "Sépare les faits, les hypothèses et les informations manquantes.",
  "",
  "## Préservation et réponse",
  "Référence les pièces d’origine, la mesure temporaire, son approbation et son retour arrière.",
  "",
  "## Critères de reprise et décision",
  "Liste les essais, leur résultat dans les cas autorisés et refusés et la personne qui valide.",
  "",
  "## Suivi CSMS",
  "Consigne l’action, son responsable, les preuves de clôture et les vérifications ultérieures.",
].join("\n") + "\n";
