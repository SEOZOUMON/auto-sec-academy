export const firmwareSample = "AutoSecAcademy|fixture-firmware|2.4.1\n";
export const firmwareSampleName = "autosec-ecu-2.4.1.bin";
export const firmwareDigest = "696870a87bf59271e1bf4578b05af3de9bba71f4f4e842fe225a7d42b1ab3a0b";

export const firmwareVerdicts = {
  conforming: "Critère vérifié",
  mismatch: "Écart établi",
  missing: "Preuve manquante",
} as const;

export const firmwareCases = [
  {
    id: "A",
    title: "Correspondance des octets",
    requirement: "Le fichier doit correspondre à la taille et au SHA-256 du manifeste de livraison.",
    evidence: `Le manifeste fourni indique 38 octets et le SHA-256 ${firmwareDigest}. Le rapport de calcul sur le fichier fourni relève 38 octets et le même SHA-256.`,
    verdict: "conforming",
    explanation: "Les octets correspondent aux deux valeurs déclarées. L’origine du manifeste doit être vérifiée séparément.",
  },
  {
    id: "B",
    title: "Compatibilité matérielle",
    requirement: "Le manifeste doit autoriser la révision matérielle R3 prévue pour le déploiement.",
    evidence: "Le manifeste de la version 2.4.1 n’autorise que la révision R2. Le registre du parc indique R3 pour la cible.",
    verdict: "mismatch",
    explanation: "La cible est hors du périmètre déclaré. Il faut une image explicitement approuvée pour R3 ou revoir la cible.",
  },
  {
    id: "C",
    title: "Authenticité du manifeste",
    requirement: "Le manifeste doit être validé avec une clé autorisée pour les livraisons de cet ECU.",
    evidence: "Une signature accompagne le manifeste. Le dossier ne comporte ni résultat de vérification cryptographique ni identification de la clé autorisée.",
    verdict: "missing",
    explanation: "Demande le résultat de validation et la référence de la clé de confiance. La présence d’une signature seule ne documente pas ce contrôle.",
  },
  {
    id: "D",
    title: "Inventaire logiciel",
    requirement: "Le dossier doit fournir une SBOM rattachée à l’image 2.4.1.",
    evidence: "La seule SBOM jointe se déclare comme l’inventaire de la version 2.4.0.",
    verdict: "missing",
    explanation: "L’inventaire de 2.4.0 ne couvre pas l’image examinée. Réclame celui de 2.4.1 et vérifie son rattachement à l’image.",
  },
] as const;

export const firmwareReviewWorksheet = [
  "# Revue d’une livraison de firmware ECU",
  "",
  "Dossier fictif pour la version 2.4.1. Le fichier associé contient uniquement du texte et sert à vérifier le calcul d’empreinte.",
  "",
  ...firmwareCases.flatMap(({ id, title, requirement, evidence }) => [
    `## Contrôle ${id} — ${title}`,
    "",
    `- Critère — ${requirement}`,
    `- Pièce disponible — ${evidence}`,
    "- Verdict et justification",
    "- Action ou preuve à demander",
    "",
  ]),
  "## Décision de livraison et motifs",
  "",
].join("\n");
