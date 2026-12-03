import { gatewayDecisionLabel, gatewayRecords } from "./gatewayPolicy";
import { taraCase } from "./taraEvidence";

const gatewayPair = gatewayRecords.filter(({ id }) => id === "A" || id === "B");
const gatewayObservations = gatewayPair.map(({ id, mode, logged, seenOnExit }) =>
  `${id} en ${mode.toLowerCase()} : ${gatewayDecisionLabel(logged)}, ${seenOnExit ? "vu en sortie" : "aucune sortie observée"}`,
).join(" ; ");

export const uneceScopes = [
  { label: "R155 · CSMS", question: "Comment l’organisation gère-t-elle le risque ?", evidence: "Un processus identifié avec des responsabilités, des enregistrements et des preuves qu’il est mis en œuvre." },
  { label: "R155 · Type de véhicule", question: "Comment la mesure est-elle vérifiée sur le type étudié ?", evidence: "Une analyse de risque, une mesure identifiée et des résultats d’essai liés à la configuration concernée." },
  { label: "R156 · SUMS", question: "Comment la mise à jour et ses effets sont-ils maîtrisés ?", evidence: "Une version cible, un périmètre de véhicules ou de configurations, ainsi que des preuves d’analyse et de vérification associées à cette version." },
] as const;

export const uneceRecords = [
  { id: "A", scope: "R155 · Type de véhicule", claim: "La règle de lecture d’état est vérifiée dans les deux modes de l’exemple.", proof: gatewayObservations, verdict: "scoped", reason: "Les essais A et B couvrent la règle ciblée sur la route Atelier → Commande. Le constat est limité à cette règle et aux conditions testées." },
  { id: "B", scope: "R155 · CSMS", claim: "Le traitement des écarts de la passerelle est mis en œuvre.", proof: "Une procédure a été rédigée. Aucun enregistrement de traitement n’est fourni dans le dossier.", verdict: "missing", reason: "La procédure décrit le fonctionnement prévu. Demande une preuve du traitement d’un écart, avec responsable et décision." },
  { id: "C", scope: "R156 · Mise à jour", claim: "La compatibilité de la version 3.5 avec la configuration cible est vérifiée.", proof: "Le dossier désigne la version 3.5. Le relevé de compatibilité porte sur la version 3.4.", verdict: "mismatch", reason: "Le relevé ne couvre pas la version annoncée. Demande un essai sur la version cible ou une justification de réutilisation des preuves." },
  { id: "D", scope: "R156 · Mise à jour", claim: "La version 3.5 a été relevée après l’essai dans une configuration de référence.", proof: "L’identifiant de configuration correspond au plan d’essai. Le relevé porte la version 3.5 après l’opération.", verdict: "scoped", reason: "Le relevé soutient l’état logiciel observé après cet essai. Il ne suffit pas à étayer d’autres configurations ou la compatibilité de toute la flotte." },
] as const;

export const uneceEvidenceTemplate = [
  "# Revue de preuves — cas de passerelle fictive",
  "",
  "Exigence de référence : " + taraCase.requirement,
  "",
  "Éditions des textes et périmètre de revue : à compléter.",
  "",
  "| ID | Texte ou objectif | Affirmation | Version et périmètre | Preuve | Limite | Action |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  ...uneceRecords.map(({ id, scope, claim }) => `| ${id} | ${scope} | ${claim} | À renseigner | À renseigner | À renseigner | À renseigner |`),
  "",
  "Conclusion : indique ce que les pièces étayent et les compléments nécessaires.",
].join("\n") + "\n";
