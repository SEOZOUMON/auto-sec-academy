export const canAnomalies = [
  {
    id: "A",
    title: "Intervalle entre messages",
    reference: "En régime stabilisé, l’intervalle attendu pour ce message est de 20 ± 2 ms.",
    observation: "Sur le même point de mesure, le message est enregistré à 0, 20, 60 et 80 ms.",
    options: [
      "L’intervalle de 40 ms dépasse la limite haute de 22 ms.",
      "La capture démontre une indisponibilité de la fonction pendant 40 ms.",
      "Tous les intervalles respectent la tolérance.",
    ],
    correct: 0,
    explanation: "Les intervalles sont de 20, 40 et 20 ms. Le relevé montre un intervalle hors tolérance entre 20 et 60 ms.",
    nextEvidence: "Contrôler la couverture et les pertes du collecteur, puis comparer avec un relevé indépendant sur la même fenêtre.",
  },
  {
    id: "B",
    title: "Enregistrements sur deux collecteurs",
    reference: "Les extraits proviennent de deux collecteurs. Leur base de temps commune reste à vérifier.",
    observation: "Le même identifiant et les mêmes données figurent à 100 ms sur C1 et à 108 ms sur C2.",
    options: [
      "Le bus porte exactement deux émissions espacées de 8 ms.",
      "Les deux enregistrements restent à corréler.",
      "Une émission unique est confirmée par les deux extraits.",
    ],
    correct: 1,
    explanation: "Les extraits établissent deux enregistrements. Pour déduire un délai ou compter les émissions, il faut connaître la relation entre les points de mesure et aligner leurs horloges.",
    nextEvidence: "Identifier le segment vu par chaque collecteur et vérifier l’origine des horodatages ainsi que la synchronisation.",
  },
  {
    id: "C",
    title: "Valeur physique décodée",
    reference: "Le scénario définit une plage attendue de −20 à +20° pour le signal d’angle en mode stationnaire.",
    observation: "Le décodeur affiche +35° pendant la fenêtre déclarée stationnaire.",
    options: [
      "Le relevé mesure directement la position mécanique.",
      "La valeur suffit à identifier l’ECU en cause.",
      "La valeur décodée dépasse de 15° la borne haute du scénario.",
    ],
    correct: 2,
    explanation: "35 − 20 = 15°. L’écart concerne la valeur affichée par le décodeur dans le mode déclaré.",
    nextEvidence: "Confirmer le mode et la version du DBC, puis comparer avec une mesure indépendante de l’angle.",
  },
] as const;

export const canAnomalyWorksheet = [
  "# Triage d’anomalies CAN",
  "",
  "Données et critères fictifs pour une analyse hors ligne.",
  "",
  ...canAnomalies.flatMap(({ id, title, reference, observation }) => [
    `## Dossier ${id} — ${title}`,
    "",
    `Critère ou contexte — ${reference}`,
    `Relevé — ${observation}`,
    "",
    "- Constat et calcul éventuel",
    "- Hypothèse à vérifier",
    "- Preuve à recueillir et résultat qui permettrait de trancher",
    "",
  ]),
].join("\n");
