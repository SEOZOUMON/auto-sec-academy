import profiles from "../linuxLabProfiles.json";
import type { EvidenceFile, LabInvestigation } from "./types";

function capture(id: "2" | "3"): EvidenceFile {
  const profile = profiles[id];
  return { name: "mesures.csv", description: profile.description, columns: profile.columns, rows: profile.rows.map((row) => row.map(String)) };
}

export const missions02to03: LabInvestigation[] = [
  {
    labId: 2,
    title: "Qualifier une divergence de vitesse",
    brief: "À la fin d’un essai sur banc, l’équipe de validation signale une vitesse affichée incohérente. Le fichier rapproche huit mesures de l’afficheur et de l’instrument de référence, à une seconde d’intervalle. Pour cet essai, un écart absolu d’au moins 10 km/h est hors tolérance. Deux mesures consécutives hors tolérance suffisent à ouvrir un écart de validation.",
    steps: ["Ouvre mesures.csv dans l’atelier Ubuntu ou examine le tableau de données.", "Calcule l’écart absolu à chaque ligne en Python, puis compte les mesures hors tolérance.", "Décide s’il faut ouvrir un écart et conserve les références des lignes qui motivent la décision."],
    deliverable: "Note courte pour l’équipe de validation avec le premier écart, le maximum et la proportion hors tolérance. Précise que ces mesures établissent la divergence d’affichage et qu’une analyse des journaux est encore nécessaire pour déterminer sa cause.",
    evidence: [capture("2")],
    checks: [
      { id: "first", prompt: "Quelle est la référence de la première mesure hors tolérance ?", hint: "Suis l’ordre de temps après avoir calculé la valeur absolue de chaque différence.", explanation: "V04 affiche 69 km/h pour une référence de 38 km/h, soit un écart de 31 km/h.", answer: "V04" },
      { id: "max", prompt: "Quel est l’écart absolu maximal ? Associe la ligne de preuve.", hint: "Compare les différences après avoir retiré leur signe.", explanation: "La différence maximale est de 31 km/h sur V04.", answer: 31, unit: "km/h", proof: { file: "mesures.csv", row: "V04" } },
      { id: "share", prompt: "Quel pourcentage des huit mesures est hors tolérance ?", hint: "Divise le nombre de mesures hors tolérance par le nombre total, puis multiplie par 100.", explanation: "Les deux mesures V04 et V05 représentent 25 % des huit points.", answer: 25, unit: "%" },
      { id: "decision", prompt: "Choisis la décision du banc en saisissant « ouvrir » ou « accepter ».", hint: "Vérifie si les points hors tolérance sont consécutifs.", explanation: "V04 et V05 sont successives. Le critère du banc impose d’ouvrir un écart.", answer: "ouvrir" },
    ],
  },
  {
    labId: 3,
    title: "Évaluer un incident de disponibilité CAN",
    brief: "Le banc reçoit encore ses mesures, avec des retards différents selon la fenêtre. Le budget interne est de 40 ms, inclus. Pour ce scénario, deux fenêtres consécutives au-delà du budget déclenchent un incident de disponibilité. La cause doit être examinée dans une investigation séparée.",
    steps: ["Lis la série des retards depuis le tableau ou le fichier mesures.csv d’Ubuntu.", "Sépare en Python les lignes au-delà du budget et les lignes conformes, puis isole la période de dépassement.", "Repère le retour à une livraison conforme et transmets la décision à l’équipe de validation."],
    deliverable: "Chronologie de l’incident avec la fenêtre maximale, la référence de reprise et la proportion des mesures dépassant le budget.",
    evidence: [capture("3")],
    checks: [
      { id: "first", prompt: "Quelle est la référence de la première mesure qui dépasse le budget ?", hint: "Une mesure exactement égale au budget reste conforme.", explanation: "D03 est conforme à 40 ms. D04 est le premier dépassement avec 58 ms.", answer: "D04" },
      { id: "max", prompt: "Quel retard maximal est observé ? Associe sa ligne de preuve.", hint: "Cherche la valeur la plus grande dans la colonne retard_ms.", explanation: "D05 est le point de retard maximal à 81 ms.", answer: 81, unit: "ms", proof: { file: "mesures.csv", row: "D05" } },
      { id: "duration", prompt: "Combien de mesures consécutives dépassent le budget dans cet incident ?", hint: "Compte la série de points hors budget jusqu’au premier point conforme.", explanation: "D04 et D05 dépassent le budget. D06 à 39 ms met fin à la série.", answer: 2, unit: "mesures" },
      { id: "return", prompt: "Quelle est la référence de la première mesure conforme après l’incident ?", hint: "Reprends la lecture juste après le retard maximal.", explanation: "D06 est la première fenêtre conforme après l’incident avec 39 ms.", answer: "D06" },
    ],
  },
];
