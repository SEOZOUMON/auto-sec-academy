export const secocVerdicts = {
  delivered: "Vérification et réception applicative confirmées",
  freshness: "Échec de gestion de la fraîcheur",
  authenticator: "Échec de la vérification de l’authentificateur",
  incomplete: "Vérification réussie, réception applicative non établie",
} as const;

export const secocCases = [
  {
    id: "A",
    title: "Réception confirmée",
    log: [
      "RX pdu=EtatBanc trace=01",
      "FRESHNESS trace=01 résultat=valeur_disponible",
      "SECOC trace=01 résultat=verification_reussie",
      "APPLICATION trace=01 événement=réception_confirmée",
    ].join("\n"),
    verdict: "delivered",
    explanation: "Le résultat SecOC et le journal applicatif portent la même référence 01. Les deux étapes attendues sont documentées.",
  },
  {
    id: "B",
    title: "Valeur de fraîcheur indisponible",
    log: [
      "RX pdu=EtatBanc trace=02",
      "FRESHNESS trace=02 résultat=erreur",
      "SECOC trace=02 décision=rejet motif=fraîcheur",
    ].join("\n"),
    verdict: "freshness",
    explanation: "Le gestionnaire a signalé une erreur avant la vérification de l’authentificateur. Demande l’état du gestionnaire pour cette réception.",
  },
  {
    id: "C",
    title: "Vérification refusée",
    log: [
      "RX pdu=EtatBanc trace=03",
      "FRESHNESS trace=03 résultat=valeur_disponible",
      "SECOC trace=03 résultat=verification_echouee",
      "SECOC trace=03 décision=rejet",
    ].join("\n"),
    verdict: "authenticator",
    explanation: "Une valeur était disponible, puis la vérification de l’authentificateur a échoué. Ce résultat ne suffit pas à déterminer la cause du désaccord.",
  },
  {
    id: "D",
    title: "Extrait sans preuve applicative",
    log: [
      "RX pdu=EtatBanc trace=04",
      "FRESHNESS trace=04 résultat=valeur_disponible",
      "SECOC trace=04 résultat=verification_reussie",
      "APPLICATION trace=05 événement=réception_confirmée",
    ].join("\n"),
    verdict: "incomplete",
    explanation: "La vérification porte sur la trace 04. La réception applicative porte sur la trace 05. Recherche la preuve applicative associée à 04.",
  },
] as const;

export const secocReviewWorksheet = [
  "# Lire un journal de réception SecOC",
  "",
  "Journaux synthétiques. Le champ trace corrèle les événements d’une réception. Les libellés appartiennent au banc fictif.",
  "",
  ...secocCases.flatMap(({ id, log }) => [
    `## Essai ${id}`,
    "",
    "```text",
    log,
    "```",
    "",
    "- Verdict et lignes de preuve",
    "- Informations manquantes pour établir la cause ou la réception",
    "",
  ]),
].join("\n");
