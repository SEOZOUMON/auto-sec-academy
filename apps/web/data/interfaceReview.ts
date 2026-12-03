export const interfaceVerdicts = {
  conforming: "Preuve conforme au critère",
  mismatch: "Écart établi",
  missing: "Vérification incomplète",
} as const;

export const interfaceCases = [
  {
    id: "A",
    title: "UART en production",
    requirement: "La version candidate doit fournir les journaux prévus, avec réception des commandes désactivée.",
    evidence: "Sur la version candidate en état Production, le rapport V-101 confirme que les journaux sont visibles et que le test de réception des commandes est refusé.",
    verdict: "conforming",
    explanation: "Les deux comportements attendus sont vérifiés sur la version et dans l’état demandés.",
  },
  {
    id: "B",
    title: "SWD en production",
    requirement: "Le débogage doit être refusé en état Production, y compris après redémarrage.",
    evidence: "Sur la version candidate, le rapport V-102 indique un refus avant redémarrage. La vérification après redémarrage est absente.",
    verdict: "missing",
    explanation: "Le refus initial est documenté. Il faut mesurer à nouveau le comportement après redémarrage avant de conclure sur l’exigence entière.",
  },
  {
    id: "C",
    title: "JTAG en maintenance",
    requirement: "L’accès est réservé à une session approuvée, puis doit être refusé dès que la session est clôturée.",
    evidence: "Sur la version candidate en état Maintenance, le rapport V-103 confirme l’autorisation pendant la session. Après sa clôture, le contrôle d’accès reste autorisé.",
    verdict: "mismatch",
    explanation: "Le résultat observé après la clôture contredit directement le critère. La revue doit retenir cet écart.",
  },
  {
    id: "D",
    title: "SWD en développement",
    requirement: "L’accès est permis à l’équipe autorisée sur le prototype D2. La preuve doit identifier la révision matérielle examinée.",
    evidence: "Le rapport V-104 relève un accès autorisé sur un prototype, avec la bonne version logicielle. La révision matérielle est inconnue.",
    verdict: "missing",
    explanation: "Le résultat ne peut pas être rattaché au prototype D2. Il faut identifier la révision mesurée ou refaire la vérification sur un prototype identifié.",
  },
] as const;

export const interfaceReviewWorksheet = [
  "# Revue des interfaces d’un calculateur",
  "",
  "Scénario fictif. Pour chaque rapport, compare la preuve au critère et indique l’action de suivi.",
  "",
  ...interfaceCases.flatMap(({ id, title, requirement, evidence }) => [
    `## Dossier ${id} — ${title}`,
    "",
    `- Critère — ${requirement}`,
    `- Preuve — ${evidence}`,
    "- Verdict et justification",
    "- Action de suivi",
    "",
  ]),
].join("\n");
