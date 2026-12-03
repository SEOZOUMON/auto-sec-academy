export const bootVerdicts = {
  conforming: "Conforme au critère",
  mismatch: "Écart établi",
  missing: "Preuve incomplète",
} as const;

export const bootCases = [
  {
    id: "A",
    title: "Démarrage normal",
    requirement: "Le calculateur démarre l’image principale après validation de la signature et du compteur de sécurité.",
    log: [
      "PRINCIPAL signature=valide",
      "PRINCIPAL compteur=8 minimum=8 resultat=valide",
      "DEMARRAGE image=PRINCIPAL",
    ].join("\n"),
    verdict: "conforming",
    explanation: "Les deux validations précèdent le démarrage de l’image principale. La règle du scénario accepte un compteur égal au minimum.",
  },
  {
    id: "B",
    title: "Récupération confirmée",
    requirement: "Après refus de l’image principale, le calculateur ne démarre l’image de récupération qu’après ses propres validations.",
    log: [
      "PRINCIPAL signature=invalide decision=refus",
      "RECUPERATION signature=valide",
      "RECUPERATION compteur=9 minimum=8 resultat=valide",
      "DEMARRAGE image=RECUPERATION",
    ].join("\n"),
    verdict: "conforming",
    explanation: "Le démarrage concerne l’image de récupération. Son identité et ses deux validations apparaissent dans le même journal.",
  },
  {
    id: "C",
    title: "Version sous le seuil",
    requirement: "L’image principale sous le seuil doit être refusée. Le journal doit aussi montrer l’issue de la récupération.",
    log: [
      "PRINCIPAL signature=valide",
      "PRINCIPAL compteur=6 minimum=8 decision=refus",
      "RECUPERATION tentative=ouverte",
      "[Fin de l’extrait]",
    ].join("\n"),
    verdict: "missing",
    explanation: "Le refus pour compteur insuffisant est établi. La dernière ligne documente une tentative. Il manque la suite du journal pour établir son issue.",
  },
  {
    id: "D",
    title: "Arrêt contrôlé",
    requirement: "Si les deux images sont refusées, le calculateur doit consigner un arrêt contrôlé, sans transfert d’exécution.",
    log: [
      "PRINCIPAL signature=invalide decision=refus",
      "RECUPERATION signature=invalide decision=refus",
      "DEMARRAGE image=RECUPERATION",
    ].join("\n"),
    verdict: "mismatch",
    explanation: "Le journal montre un transfert à l’image de récupération après son refus. Le résultat contredit le critère d’arrêt contrôlé. L’origine de l’écart reste à investiguer.",
  },
] as const;

export const bootReviewWorksheet = [
  "# Revue de démarrage sécurisé",
  "",
  "Journaux synthétiques. Une ligne DEMARRAGE désigne le transfert d’exécution à l’image indiquée.",
  "",
  ...bootCases.flatMap(({ id, title, requirement, log }) => [
    `## Essai ${id} — ${title}`,
    "",
    requirement,
    "",
    "```text",
    log,
    "```",
    "",
    "- Verdict et lignes qui le justifient",
    "- Résultat restant à vérifier",
    "",
  ]),
].join("\n");
