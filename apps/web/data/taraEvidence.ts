export const taraCase = {
  scope: "Passerelle entre Atelier et Commande, dans le sens Atelier → Commande.",
  asset: "Confidentialité des états internes fournis par le service de lecture d’état.",
  damage: "Des états internes sont divulgués à un destinataire qui n’est pas autorisé à les recevoir.",
  threat: "Une lecture d’état est relayée d’Atelier vers Commande en mode Normal alors que cette lecture doit être réservée à la maintenance.",
  treatment: "Réduire le risque par un contrôle de contexte à la frontière.",
  requirement: "La passerelle doit refuser le relais Atelier → Commande du service de lecture d’état en mode Normal et conserver le relais prévu en Maintenance.",
  evidence: "Comparer les cas A et B. Dans chaque mode, consigner la décision et l’observation corrélée au point de sortie.",
  caveat: "Le cas D porte sur un autre segment d’origine et présente une divergence entre journal et capture. Il doit faire l’objet d’un constat séparé.",
} as const;

export const taraSteps = [
  { key: "scope", label: "Périmètre", question: "Quel échange analyse-t-on ?" },
  { key: "asset", label: "Actif", question: "Quelle propriété a de la valeur ?" },
  { key: "damage", label: "Dommage", question: "Quelle conséquence faut-il éviter ?" },
  { key: "threat", label: "Menace", question: "Quel événement peut provoquer ce dommage ?" },
  { key: "treatment", label: "Traitement", question: "Quelle décision prend-on face au risque ?" },
  { key: "requirement", label: "Exigence", question: "Quel comportement doit-on vérifier ?" },
  { key: "evidence", label: "Preuve", question: "Quelles observations soutiennent le verdict ?" },
] as const;

export const taraAssessment = [
  {
    id: "asset", prompt: "Quel actif correspond au périmètre de cette fiche ?",
    options: ["La disponibilité des journaux de la supervision", taraCase.asset, "L’intégrité des capteurs du réseau entier"], correct: 1,
    feedback: "La fiche porte sur la protection des états internes associés à la lecture d’état.",
  },
  {
    id: "damage", prompt: "Quel énoncé décrit la conséquence à éviter ?",
    options: ["La règle de maintenance est configurée", "Une lecture est relayée en mode Normal", taraCase.damage], correct: 2,
    feedback: "Le relais hors contexte est le scénario de menace. La divulgation est le dommage considéré.",
  },
  {
    id: "requirement", prompt: "Quelle exigence permet de vérifier le traitement retenu ?",
    options: [taraCase.requirement, "La passerelle doit être sécurisée", "La passerelle doit bloquer tous les échanges"], correct: 0,
    feedback: "L’exigence identifie un service, une direction, deux modes et des comportements observables.",
  },
  {
    id: "evidence", prompt: "Quels cas faut-il comparer pour vérifier cette exigence ?",
    options: ["C et D, puisqu’ils présentent une divergence", "A et B, qui concernent le même échange dans les deux modes", "B seul, car un refus démontre aussi le chemin autorisé"], correct: 1,
    feedback: "A vérifie le passage attendu en Maintenance. B vérifie le refus attendu en Normal sur le même périmètre.",
  },
  {
    id: "limit", prompt: "Que peux-tu conclure à propos du cas D ?",
    options: ["Il valide la politique sur toutes les routes", "Il confirme que l’exigence Atelier → Commande a échoué", taraCase.caveat], correct: 2,
    feedback: "Rapporte la divergence séparément et précise le segment et le point de mesure avant toute attribution.",
  },
] as const;

export const taraWorksheet = [
  "# Fiche TARA — passerelle fictive",
  "",
  "Périmètre à examiner : frontière Atelier → Commande, service de lecture d’état.",
  "Relevé associé : autosec-passerelle.csv. Les relevés et la politique sont synthétiques.",
  "",
  ...taraSteps.flatMap(({ label, question }) => [`## ${label}`, question, "", "À compléter.", ""]),
  "## Limites et risque résiduel",
  "Indique les modes, routes et points de mesure couverts. Donne au moins une vérification supplémentaire.",
].join("\n") + "\n";
