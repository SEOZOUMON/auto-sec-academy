import type { LabInvestigation } from "./types";

export const missions04to15: LabInvestigation[] = [
  {
    labId: 4,
    title: "Recette d’une session de diagnostic",
    brief: "L’équipe de recette doit valider le passage en session étendue avant la livraison du calculateur de banc. Son contrat fixe P2 à 50 ms pour le premier retour. Si ce retour indique « en attente », la réponse définitive doit arriver dans les 500 ms qui suivent. Les deux bornes sont inclusives. Un passage est validé seulement si le résultat final est positif, les délais sont respectés et l’état final étendu est observé.",
    steps: [
      "Vérifie le premier retour de chaque essai puis repère ceux qui demandent un second calcul de délai.",
      "Recoupe le résultat final et l’état du calculateur. Classe les captures partielles à part.",
      "Rédige la décision de recette avec une référence pour chaque écart constaté.",
    ],
    deliverable: "Compte rendu de recette indiquant les essais validés, l’écart de délai et la capture à compléter.",
    evidence: [{
      name: "recette-sessions.csv",
      description: "Observations passives du banc. Les temps sont mesurés depuis le début de chaque demande.",
      columns: ["Référence", "Premier retour", "Premier retour (ms)", "Retour final (ms)", "Résultat final", "État final observé"],
      rows: [
        ["DS-01", "Positif", "36", "36", "Positif", "Étendue"],
        ["DS-02", "En attente", "49", "220", "Positif", "Étendue"],
        ["DS-03", "Positif", "61", "61", "Positif", "Étendue"],
        ["DS-04", "Négatif", "21", "21", "Refus", "Standard"],
        ["DS-05", "En attente", "17", "—", "Capture arrêtée à 200 ms", "Inconnu"],
      ],
    }],
    checks: [
      { id: "passages-valides", prompt: "Combien d’essais valident le passage en session étendue ?", hint: "Teste les trois conditions du contrat et sépare un résultat inconnu d’un résultat positif.", answer: 2, explanation: "DS-01 et DS-02 sont positifs, dans les délais et observés en session étendue." },
      { id: "depassement-p2", prompt: "De combien le premier retour le plus tardif dépasse-t-il P2 ?", hint: "Retranche la borne du contrat au délai du premier retour dans la ligne concernée.", answer: 11, unit: "ms", proof: { file: "recette-sessions.csv", row: "DS-03" }, explanation: "DS-03 arrive à 61 ms. Le dépassement est de 61 − 50 = 11 ms." },
      { id: "attente-finalisation", prompt: "Quel délai sépare le retour « en attente » de la réponse finale dans DS-02 ?", hint: "Les deux valeurs du CSV utilisent le même point zéro. Calcule leur différence.", answer: 171, unit: "ms", explanation: "Le retour final survient 220 − 49 = 171 ms après le retour intermédiaire." },
      { id: "capture-a-completer", prompt: "Quelle référence faut-il recapturer pour pouvoir statuer ?", hint: "Cherche l’essai dont la capture s’interrompt pendant la fenêtre d’attente.", answer: "DS-05", explanation: "La fin de DS-05 manque. Une capture qui s’arrête avant la borne ne démontre pas un dépassement." },
    ],
  },
  {
    labId: 5,
    title: "Audit des autorisations de maintenance UDS",
    brief: "Une revue après recette rapproche le journal d’autorisation du calculateur et la politique du banc. La politique exige un ticket valide et un rôle Maintenance pour autoriser le niveau protégé, quel que soit l’état de la session de diagnostic. Chaque décision doit aussi garder une référence de journal.",
    steps: [
      "Applique la règle de décision à chaque événement, indépendamment de la décision réellement journalisée.",
      "Relève les divergences de décision et les preuves manquantes dans deux colonnes de ton relevé.",
      "Conserve les références nécessaires pour la contre-recette des contrôles d’accès et de journalisation.",
    ],
    deliverable: "Relevé d’audit avec nombre d’autorisations injustifiées, références d’événements et contrôles à vérifier de nouveau.",
    evidence: [{
      name: "audit-autorisations.csv",
      description: "Résultats normalisés du banc. Chaque événement représente une seule demande de niveau protégé.",
      columns: ["Référence", "Session", "Rôle vérifié", "Ticket", "Décision observée", "Référence de journal"],
      rows: [
        ["AC-01", "Étendue", "Maintenance", "Valide", "Autoriser", "EV-112"],
        ["AC-02", "Étendue", "Consultation", "Valide", "Autoriser", "EV-113"],
        ["AC-03", "Étendue", "Maintenance", "Absent", "Refuser", "EV-114"],
        ["AC-04", "Étendue", "Maintenance", "Valide", "Autoriser", "—"],
        ["AC-05", "Étendue", "Maintenance", "Expiré", "Refuser", "EV-115"],
      ],
    }],
    checks: [
      { id: "accords-injustifies", prompt: "Combien d’autorisations observées contredisent la politique d’accès ?", hint: "Évalue la décision indépendamment du champ de journalisation.", answer: 1, proof: { file: "audit-autorisations.csv", row: "AC-02" }, explanation: "Le rôle Consultation n’est pas habilité au niveau protégé. AC-02 est la seule décision d’autorisation hors politique." },
      { id: "decision-consultation", prompt: "Quelle décision le niveau protégé exige-t-il pour AC-02 ?", hint: "Un ticket valide est une condition nécessaire. Relis la seconde condition.", answer: "refuser", aliases: ["refus", "refusé"], explanation: "La demande doit être refusée lorsque le rôle n’est pas Maintenance." },
      { id: "journal-manquant", prompt: "Quelle référence montre une autorisation conforme mais une preuve de journal manquante ?", hint: "Filtre d’abord les rôles Maintenance avec un ticket valide, puis vérifie la dernière colonne.", answer: "AC-04", explanation: "Les conditions d’autorisation de AC-04 sont réunies. La référence de journal est absente." },
      { id: "refus-conformes", prompt: "Combien de refus observés sont conformes à la politique ?", hint: "Repère les refus réellement observés et relis l’état du ticket.", answer: 2, explanation: "AC-03 et AC-05 correspondent à des tickets inutilisables et sont bien refusés." },
    ],
  },
  {
    labId: 6,
    title: "Arbitrer les risques résiduels d’une passerelle",
    brief: "À la revue de conception d’une passerelle et d’un ECU de direction, l’équipe te confie quatre risques et les preuves de leur traitement. La matrice interne de l’exercice calcule le score brut par impact × faisabilité. Un score brut d’au moins 12 exige une revue prioritaire. Pour ces risques prioritaires, la clôture exige à la fois un résiduel d’au plus 6 et une preuve validée.",
    steps: [
      "Calcule les scores bruts et sélectionne les risques prioritaires selon la matrice de l’exercice.",
      "Relie les références de contrôle aux preuves et applique les deux critères de clôture.",
      "Prépare la décision de revue et nomme le traitement à retester.",
    ],
    deliverable: "Registre de risque avec scores prioritaires, décisions de clôture et référence de l’essai à compléter.",
    evidence: [
      {
        name: "registre-risques.csv", description: "Cotation interne et résultat résiduel annoncé par l’équipe projet.",
        columns: ["Référence", "Actif", "Impact", "Faisabilité", "Score résiduel", "Preuve annoncée"],
        rows: [
          ["R-01", "Cohérence de la consigne de direction", "4", "4", "4", "P-01"],
          ["R-02", "Disponibilité de la passerelle", "4", "3", "8", "P-02"],
          ["R-03", "Traçabilité de la livraison firmware", "3", "2", "3", "P-03"],
          ["R-04", "Historique atelier", "2", "2", "2", "P-04"],
        ],
      },
      {
        name: "preuves-traitement.csv", description: "État des résultats de vérification des contrôles proposés.",
        columns: ["Référence", "Essai de vérification", "État"],
        rows: [
          ["P-01", "Comparaison avec la consigne indépendante du banc", "Validée"],
          ["P-02", "Vérification du maintien du service de passerelle", "À reprendre"],
          ["P-03", "Revue du dossier de livraison et archivage du manifeste", "Non fournie"],
          ["P-04", "Vérification de la rétention du journal d’atelier", "Validée"],
        ],
      },
    ],
    checks: [
      { id: "nombre-priorites", prompt: "Combien de risques passent en revue prioritaire ?", hint: "Multiplie impact et faisabilité pour chaque ligne et applique la borne inclusive.", answer: 2, explanation: "R-01 vaut 16 et R-02 vaut 12. Les deux atteignent la borne de priorité." },
      { id: "plus-haut-score", prompt: "Quel est le score brut maximal ?", hint: "Compare les produits et cite la ligne qui porte le maximum.", answer: 16, proof: { file: "registre-risques.csv", row: "R-01" }, explanation: "R-01 combine un impact de 4 et une faisabilité de 4, soit 16." },
      { id: "retour-essai", prompt: "Quelle preuve d’un risque prioritaire doit être reprise ?", hint: "Retrouve d’abord le risque prioritaire qui reste au-dessus de la borne résiduelle puis recherche sa preuve associée.", answer: "P-02", explanation: "R-02 conserve un score résiduel de 8 et P-02 est à reprendre. Les deux conditions de clôture sont ouvertes." },
      { id: "risque-cloturable", prompt: "Quel risque prioritaire satisfait les deux critères de clôture ?", hint: "Compare le score résiduel à la borne et recoupe l’état de la preuve.", answer: "R-01", explanation: "Le résiduel de R-01 vaut 4 et P-01 est validée." },
    ],
  },
  {
    labId: 7,
    title: "Intégrité d’un lot de firmware de freinage",
    brief: "À réception d’un lot, tu dois comparer les métadonnées du manifeste et le relevé de contrôle de quatre images fictives. Le lot cible exclusivement le matériel BRK-R2. La libération exige une empreinte identique à celle du manifeste, une signature valide, la cible BRK-R2 et une preuve de restauration réussie. Les CSV utilisent des jetons de comparaison stables à la place des empreintes complètes.",
    steps: [
      "Recoupe les deux tableaux par identifiant d’image afin de repérer l’écart d’empreinte et la cible incompatible.",
      "Filtre les images qui remplissent les quatre exigences et isole le cas avec restauration non démontrée.",
      "Rédige une décision de livraison qui cite les lignes du relevé de contrôle.",
    ],
    deliverable: "Avis de libération avec image retenue et motifs de mise en attente ou de refus des autres images.",
    evidence: [
      {
        name: "manifeste-firmware.csv", description: "Identifiants de livraison et références exactes d’empreinte attendues pour la comparaison.",
        columns: ["Référence", "Empreinte attendue", "Version"],
        rows: [["IMG-01", "H-341A", "24.5"], ["IMG-02", "H-341B", "24.5"], ["IMG-03", "H-341C", "24.5"], ["IMG-04", "H-341D", "24.5"]],
      },
      {
        name: "reception-firmware.csv", description: "Relevé indépendant des métadonnées et preuves d’essai à réception du lot.",
        columns: ["Référence", "Empreinte mesurée", "Cible lue", "Signature", "Preuve de restauration"],
        rows: [
          ["IMG-01", "H-341A", "BRK-R2", "Valide", "Réussie"],
          ["IMG-02", "H-341B", "BRK-R1", "Valide", "Réussie"],
          ["IMG-03", "H-443D", "BRK-R2", "Invalide", "Non évaluée"],
          ["IMG-04", "H-341D", "BRK-R2", "Valide", "Non fournie"],
        ],
      },
    ],
    checks: [
      { id: "image-liberable", prompt: "Quelle image remplit les quatre critères de libération ?", hint: "Applique les critères à chaque identifiant commun aux deux fichiers.", answer: "IMG-01", explanation: "IMG-01 correspond au manifeste, cible BRK-R2, porte une signature valide et a une restauration réussie." },
      { id: "integrite", prompt: "Combien d’images ont une empreinte mesurée différente de celle du manifeste ?", hint: "Compare les valeurs à identifiant égal.", answer: 1, proof: { file: "reception-firmware.csv", row: "IMG-03" }, explanation: "IMG-03 porte H-443D alors que son manifeste indique H-341C." },
      { id: "cible", prompt: "Quelle référence a une empreinte conforme mais cible une autre révision matérielle ?", hint: "Une correspondance d’empreinte et une signature valide ne renseignent pas sur la compatibilité de la cible.", answer: "IMG-02", explanation: "La cible lue est BRK-R1 alors que le lot est destiné à BRK-R2." },
      { id: "restauration", prompt: "Dans le dossier de IMG-04, quelle preuve de recette faut-il compléter ?", hint: "Les trois premiers critères de libération sont satisfaits sur IMG-04.", answer: "restauration", aliases: ["essai de restauration", "preuve de restauration"], explanation: "Le résultat de restauration est la seule pièce de libération manquante pour IMG-04." },
    ],
  },
  {
    labId: 8,
    title: "Comparer les résultats SIL et HIL d’un banc de direction",
    brief: "Le dossier d’essais d’une direction électrique contient des paires de mesures SIL et HIL. Pour cette version, le HIL doit confirmer une latence de repli d’au plus 25 ms, une erreur angulaire absolue d’au plus 0,8° et la confirmation du repli. Les valeurs à la limite sont acceptées. Le SIL sert de comparaison entre environnements.",
    steps: [
      "Recoupe les essais par référence entre les deux environnements.",
      "Applique les trois critères au HIL. Calcule la différence de latence HIL moins SIL sur le cas le plus tardif.",
      "Rends un avis de validation qui cite séparément les écarts de délai, d’angle et de preuve du repli.",
    ],
    deliverable: "Décision de recette HIL et liste des essais à rejouer, avec mesures et références.",
    evidence: [{
      name: "mesures-sil-hil.csv", description: "Synthèse des mesures appariées. Les erreurs angulaires de la table sont signées.",
      columns: ["Référence", "Situation de banc", "Latence SIL (ms)", "Latence HIL (ms)", "Erreur angulaire HIL (°)", "Repli confirmé HIL"],
      rows: [
        ["HIL-01", "Démarrage en condition nominale", "18", "22", "0,40", "Oui"],
        ["HIL-02", "Température maximale prévue au plan", "21", "25", "-0,80", "Oui"],
        ["HIL-03", "Charge processeur maximale prévue au plan", "19", "29", "-0,50", "Oui"],
        ["HIL-04", "Capteur indépendant déclaré indisponible", "17", "23", "0,30", "Non"],
        ["HIL-05", "Variation de couple prévue au plan", "20", "24", "-1,00", "Oui"],
      ],
    }],
    checks: [
      { id: "valides-hil", prompt: "Combien d’essais satisfont simultanément les trois exigences HIL ?", hint: "Convertis l’erreur angulaire signée en valeur absolue. Garde les résultats exactement à la borne.", answer: 2, explanation: "HIL-01 et HIL-02 satisfont les critères. HIL-02 est exactement aux deux bornes mesurées." },
      { id: "delta-latence", prompt: "Quel écart HIL moins SIL observes-tu sur l’essai à plus forte latence HIL ?", hint: "Identifie d’abord la plus grande latence HIL, puis utilise les deux mesures de cette ligne.", answer: 10, unit: "ms", proof: { file: "mesures-sil-hil.csv", row: "HIL-03" }, explanation: "HIL-03 est le plus tardif à 29 ms, contre 19 ms en SIL. L’écart vaut 10 ms." },
      { id: "preuve-repli", prompt: "Quel essai doit être repris faute de confirmation du repli alors que ses deux mesures respectent les bornes ?", hint: "Examine la colonne de confirmation après les deux vérifications chiffrées.", answer: "HIL-04", explanation: "HIL-04 respecte 25 ms et 0,8° mais ne produit pas de confirmation du repli." },
      { id: "angle-maxi", prompt: "Quelle est la plus grande erreur angulaire absolue observée en HIL ?", hint: "Compare la grandeur des erreurs sans garder leur signe.", answer: 1, unit: "°", explanation: "L’erreur de HIL-05 est de −1° et sa valeur absolue vaut 1°." },
    ],
  },
  {
    labId: 9,
    title: "Avis de réception SecOC et de publication OTA",
    brief: "Un dossier de préparation de campagne associe un journal de réception CAN-FD et un registre de mise à jour. Le contrat de cet atelier autorise la distribution d’une réception seulement si elle est authentifiée et fraîche. Pour les paquets OTA, il exige une signature valide, une cible compatible, une version de rang supérieur à l’installée et une restauration testée.",
    steps: [
      "Vérifie la décision de distribution de chaque réception à partir des résultats de contrôle consignés.",
      "Compare les rangs de version et les autres conditions d’approbation de chaque paquet OTA.",
      "Rassemble les preuves nécessaires à une décision de campagne, avec une référence par exception.",
    ],
    deliverable: "Avis de campagne avec paquet proposé, motifs de retenue des autres et anomalie de distribution SecOC référencée.",
    evidence: [
      {
        name: "controle-reception.csv", description: "Résultats déjà calculés dans un banc fictif, avec décision de distribution réellement observée.",
        columns: ["Référence", "Authentification", "Fraîcheur", "Distribuée"],
        rows: [["SC-01", "Valide", "Acceptée", "Oui"], ["SC-02", "Valide", "Refusée", "Non"], ["SC-03", "Invalide", "Acceptée", "Non"], ["SC-04", "Invalide", "Acceptée", "Oui"]],
      },
      {
        name: "registre-campagne.csv", description: "Le rang augmente avec une version ultérieure. Les preuves de restauration et de signature sont déjà reproduites dans le dossier d’essais.",
        columns: ["Référence", "Rang installé", "Rang proposé", "Signature", "Cible compatible", "Restauration testée"],
        rows: [
          ["OTA-01", "18", "19", "Valide", "Oui", "Oui"],
          ["OTA-02", "18", "20", "Invalide", "Oui", "Oui"],
          ["OTA-03", "18", "17", "Valide", "Oui", "Oui"],
          ["OTA-04", "18", "19", "Valide", "Non", "Oui"],
          ["OTA-05", "18", "20", "Valide", "Oui", "Non"],
        ],
      },
    ],
    checks: [
      { id: "distribution-hors-contrat", prompt: "Combien de réceptions ont été distribuées alors qu’un résultat de contrôle l’interdisait ?", hint: "Regarde les lignes distribuées et exige un résultat favorable dans les deux colonnes de contrôle.", answer: 1, proof: { file: "controle-reception.csv", row: "SC-04" }, explanation: "SC-04 a été distribuée malgré l’échec d’authentification." },
      { id: "ota-admissible", prompt: "Quel paquet peut être proposé pour cette campagne ?", hint: "Un rang supérieur ne remplace aucun des trois autres critères.", answer: "OTA-01", explanation: "OTA-01 remplit tous les critères du contrat de campagne." },
      { id: "rang-inferieur", prompt: "Quelle référence propose un rang inférieur malgré sa signature valide et sa cible compatible ?", hint: "Compare les deux colonnes de rang de gauche à droite.", answer: "OTA-03", explanation: "OTA-03 propose le rang 17 alors que le rang déjà installé est 18." },
      { id: "preuve-manquante", prompt: "Quelle preuve reste à obtenir pour OTA-05 ?", hint: "Compare cette ligne à OTA-01 uniquement sur les conditions qualitatives.", answer: "restauration", aliases: ["essai de restauration", "restauration testée"], explanation: "OTA-05 est signée, compatible et plus récente. Sa restauration reste à tester." },
    ],
  },
  {
    labId: 10,
    title: "Vérifier une série CAN décodée et ses intervalles",
    brief: "Le banc journalise les valeurs entières signées d’un signal de couple fictif après extraction avec son DBC. La conversion de cet extrait est couple = brut × 0,1 − 4, en N·m. Les intervalles attendus entre deux observations consécutives sont compris entre 18 et 22 ms inclus. Toutes les lignes concernent le même signal.",
    steps: [
      "Calcule le couple physique et vérifie que la valeur négative conserve son signe dans la formule.",
      "Calcule chaque écart temporel sur des lignes consécutives et recense les intervalles hors tolérance.",
      "Cite la ligne d’arrivée de l’intervalle le plus long dans la conclusion.",
    ],
    deliverable: "Relevé de décodage et de périodicité, avec référence de l’écart et unités.",
    evidence: [{
      name: "serie-couple.csv", description: "Extrait de la capture après extraction du champ signé. La première mesure n’a pas d’intervalle précédent.",
      columns: ["Référence", "Temps (ms)", "Entier brut signé"],
      rows: [["CAN-01", "0", "4"], ["CAN-02", "19", "8"], ["CAN-03", "39", "-12"], ["CAN-04", "64", "18"], ["CAN-05", "84", "24"]],
    }],
    checks: [
      { id: "valeur-signee", prompt: "Quel est le couple décodé de CAN-03 ?", hint: "La valeur brute est déjà signée. Applique le facteur avant l’offset.", answer: -5.2, unit: "N·m", tolerance: 0.01, explanation: "−12 × 0,1 − 4 donne −5,2 N·m." },
      { id: "intervalle-max", prompt: "Quel est le plus grand intervalle observé ? Cite sa ligne d’arrivée.", hint: "Compare les différences entre horodatages voisins, puis indique le second enregistrement de l’intervalle choisi.", answer: 25, unit: "ms", proof: { file: "serie-couple.csv", row: "CAN-04" }, explanation: "L’intervalle entre CAN-03 et CAN-04 vaut 64 − 39 = 25 ms." },
      { id: "hors-tolerance", prompt: "Combien d’intervalles sont hors de la fenêtre attendue ?", hint: "Il y a quatre intervalles pour cinq lignes. Compare chaque durée aux deux bornes.", answer: 1, explanation: "Les intervalles valent 19, 20, 25 et 20 ms. Seul 25 ms sort de la fenêtre." },
    ],
  },
  {
    labId: 11,
    title: "Qualifier deux réglages IDS sur une série annotée",
    brief: "Une campagne SIL fournit les décisions déjà enregistrées pour deux réglages IDS A et B. L’objectif du dossier est un rappel d’au moins 75 % sur les anomalies annotées et au plus une alerte sur les cas nominaux de la série. Une alerte sur un cas nominal est un faux positif. Le rappel est la proportion d’anomalies réellement signalées.",
    steps: [
      "Construis les deux matrices de confusion en utilisant la colonne de référence comme vérité terrain.",
      "Vérifie le rappel et le nombre de fausses alertes pour les deux réglages.",
      "Cite le cas manqué par le réglage choisi et indique le périmètre limité de la décision sur cette série.",
    ],
    deliverable: "Avis SIL comprenant le réglage choisi, ses deux indicateurs et la référence du cas manqué.",
    evidence: [{
      name: "decisions-ids-sil.csv", description: "Série synthétique avec vérité terrain indépendante et décisions binaires des deux exécutions.",
      columns: ["Référence", "État annoté", "Alerte A", "Alerte B"],
      rows: [
        ["SIL-01", "Anomalie", "Oui", "Oui"], ["SIL-02", "Nominal", "Oui", "Non"],
        ["SIL-03", "Anomalie", "Oui", "Oui"], ["SIL-04", "Nominal", "Non", "Non"],
        ["SIL-05", "Anomalie", "Oui", "Non"], ["SIL-06", "Nominal", "Oui", "Oui"],
        ["SIL-07", "Anomalie", "Oui", "Oui"], ["SIL-08", "Nominal", "Non", "Non"],
      ],
    }],
    checks: [
      { id: "rappel-b", prompt: "Quel est le rappel du réglage B sur cette série ?", hint: "Divise le nombre d’anomalies alertées par le nombre total d’anomalies annotées.", answer: 75, unit: "%", explanation: "B repère SIL-01, SIL-03 et SIL-07 parmi quatre anomalies : 3 / 4 = 75 %." },
      { id: "faux-positifs-b", prompt: "Combien de fausses alertes produit B ?", hint: "Ne retiens que les alertes B sur les cas nominaux.", answer: 1, proof: { file: "decisions-ids-sil.csv", row: "SIL-06" }, explanation: "SIL-06 est le seul cas nominal qui déclenche une alerte B." },
      { id: "reglage-retenu", prompt: "Quel réglage satisfait les deux critères de validation de la série ?", hint: "Un excellent rappel ne dispense pas de respecter le budget de fausses alertes.", answer: "B", aliases: ["réglage B"], explanation: "B satisfait 75 % de rappel et un seul faux positif. A a un rappel de 100 % avec deux faux positifs." },
      { id: "cas-manque", prompt: "Quelle anomalie annotée est manquée par le réglage retenu ?", hint: "Cherche une ligne Anomalie avec une absence d’alerte dans la colonne du réglage retenu.", answer: "SIL-05", explanation: "B ne signale pas SIL-05 alors que cette observation est annotée comme anomalie." },
    ],
  },
  {
    labId: 12,
    title: "Trier les constats de transport ISO-TP et de diagnostic UDS",
    brief: "Quatre transactions ont été reconstituées par un outil de lecture de captures synthétiques. Ta mission consiste à trier les constatations entre transport, diagnostic et couverture de capture. Dans ce dossier, une longueur cohérente et une séquence continue permettent d’interpréter le résultat diagnostic. En cas d’arrêt de capture, consigne l’information absente.",
    steps: [
      "Vérifie la longueur utile et l’ordre des segments de chaque transaction reconstituée.",
      "Interprète le résultat UDS uniquement pour les transactions dont le transport est vérifié.",
      "Note le point de capture à compléter et la référence du défaut de séquence.",
    ],
    deliverable: "Table de triage du dossier où chaque constat est rattaché à une couche ou à une limite de capture.",
    evidence: [{
      name: "triage-transactions.csv", description: "Relevé des octets utiles côté réponse, déjà regroupés par transaction et sans contenu de trames.",
      columns: ["Référence", "Longueur annoncée (octets)", "Octets utiles observés", "Séquence", "Fenêtre de capture", "Résultat UDS du décodeur"],
      rows: [
        ["TP-01", "12", "12", "Continue", "Couverte", "Positif"],
        ["TP-02", "14", "9", "Continue jusqu’à la coupure", "Arrêtée avant la fin", "Indéterminé"],
        ["TP-03", "11", "11", "Rupture observée", "Couverte", "Non interprété"],
        ["TP-04", "3", "3", "Trame unique complète", "Couverte", "Négatif"],
      ],
    }],
    checks: [
      { id: "quantite-manquante", prompt: "Combien d’octets utiles manquent dans le relevé de TP-02 ?", hint: "Compare la longueur annoncée et le nombre d’octets observés sans attribuer une cause à l’absence.", answer: 5, unit: "octets", proof: { file: "triage-transactions.csv", row: "TP-02" }, explanation: "On observe 9 des 14 octets attendus. Le relevé manque de 5 octets au moment où la capture s’arrête." },
      { id: "longueur-sequence", prompt: "Quelle transaction a la longueur annoncée mais un défaut d’ordre observé ?", hint: "L’égalité des deux longueurs ne suffit pas. Vérifie aussi le relevé de séquence.", answer: "TP-03", explanation: "TP-03 totalise 11 octets tout en présentant une rupture de séquence dans une fenêtre couverte." },
      { id: "negatif-complet", prompt: "Quelle référence fournit une réponse UDS négative complète ?", hint: "Cherche un résultat négatif dont la transaction est reconstituée sans défaut de longueur ou d’ordre.", answer: "TP-04", explanation: "TP-04 contient les trois octets attendus dans une trame unique complète. Son résultat négatif relève du diagnostic." },
      { id: "couche-negatif", prompt: "Dans quelle couche classes-tu le constat négatif de TP-04 ? Réponds par « transport » ou « diagnostic ».", hint: "Le résultat du décodeur est interprétable si le transport est complet.", answer: "diagnostic", aliases: ["uds", "diagnostic uds"], explanation: "La transaction complète apporte une décision négative du service de diagnostic." },
    ],
  },
  {
    labId: 13,
    title: "Contrôler un calendrier LIN de fonctions de confort",
    brief: "Sur un banc mettant en jeu des équipements de confort, compare le calendrier de référence à une fenêtre de capture complète. La dérive d’un en-tête vaut le temps observé moins le temps prévu. Une dérive absolue d’au plus 0,8 ms est acceptée. Pour chaque créneau où un en-tête est observé, vérifie aussi la présence de la réponse attendue.",
    steps: [
      "Associe les deux tableaux par référence de créneau et relève les absences d’en-tête et de réponse.",
      "Calcule les dérives des seuls en-têtes observés, puis vérifie la borne inclusive.",
      "Présente à l’équipe de banc l’éditeur attendu et les références à recapturer.",
    ],
    deliverable: "Compte rendu avec l’en-tête hors tolérance, le créneau sans en-tête et l’éditeur associé à la réponse absente.",
    evidence: [
      {
        name: "calendrier-confort.csv", description: "Configuration attendue sur cette fenêtre de cinq créneaux.",
        columns: ["Référence", "Temps prévu (ms)", "Éditeur attendu"],
        rows: [["LIN-01", "0", "Module portière"], ["LIN-02", "12", "Module siège"], ["LIN-03", "24", "Capteur température"], ["LIN-04", "36", "Module éclairage"], ["LIN-05", "48", "Module portière"]],
      },
      {
        name: "capture-confort.csv", description: "Capture observée de créneaux successifs au point de mesure. Les absences sont explicitement consignées.",
        columns: ["Référence", "Temps en-tête (ms)", "Réponse observée"],
        rows: [["LIN-01", "0,0", "Oui"], ["LIN-02", "12,6", "Non"], ["LIN-03", "—", "Sans en-tête"], ["LIN-04", "37,1", "Oui"], ["LIN-05", "48,8", "Oui"]],
      },
    ],
    checks: [
      { id: "plus-forte-derive", prompt: "Quelle est la plus forte dérive absolue d’un en-tête observé ?", hint: "Soustrais le temps du calendrier au temps de capture, puis compare les amplitudes.", answer: 1.1, unit: "ms", tolerance: 0.01, proof: { file: "capture-confort.csv", row: "LIN-04" }, explanation: "LIN-04 a été observé à 37,1 ms pour une attente de 36 ms. La dérive est de 1,1 ms." },
      { id: "editeur-attendu", prompt: "Quel éditeur aurait dû répondre dans LIN-02 ?", hint: "La capture démontre l’absence de la réponse. Le calendrier attribue la publication attendue.", answer: "Module siège", aliases: ["siège"], explanation: "Le calendrier attribue la réponse du créneau LIN-02 au Module siège." },
      { id: "entete-absent", prompt: "Quelle référence correspond à un en-tête absent de la capture ?", hint: "Distingue un champ temps vide d’une réponse absente après un en-tête observé.", answer: "LIN-03", explanation: "LIN-03 ne porte aucun temps d’en-tête dans cette fenêtre de capture." },
      { id: "hors-borne", prompt: "Combien d’en-têtes observés dépassent strictement la tolérance ?", hint: "L’en-tête manquant est compté à part et l’égalité à 0,8 ms est admise.", answer: 1, explanation: "Seul LIN-04 dépasse 0,8 ms. LIN-05 est exactement à la borne." },
    ],
  },
  {
    labId: 14,
    title: "Qualifier les absences sur deux canaux FlexRay",
    brief: "Le point de mesure du banc couvre les deux canaux et fournit une vue par cycle et créneau. Le plan prévoit une observation lorsque (cycle − base) est divisible par la répétition. Pour un créneau configuré sur les deux canaux, chaque canal attendu compte comme une observation. Distingue le silence prévu d’une absence dans un cycle actif.",
    steps: [
      "Calcule les cycles actifs de chaque créneau à partir du plan fourni.",
      "Pour chaque cycle actif de la capture, vérifie les canaux inscrits au plan.",
      "Cite l’observation manquante et le silence prévu dans ta conclusion de mesure.",
    ],
    deliverable: "Relevé des attentes par cycle avec le créneau, le canal et la référence des écarts de capture.",
    evidence: [
      {
        name: "plan-creneaux.csv", description: "Plan statique fictif sur les cycles présents dans l’enregistrement.",
        columns: ["Référence", "Créneau", "Cycle de base", "Répétition", "Canaux attendus"],
        rows: [["FR-PLAN-05", "5", "0", "2", "A et B"], ["FR-PLAN-08", "8", "1", "2", "A"]],
      },
      {
        name: "releve-canaux.csv", description: "Chaque ligne indique la présence ou l’absence observée dans un couple cycle et créneau. La table couvre tout le périmètre demandé.",
        columns: ["Référence", "Cycle", "Créneau", "Observé A", "Observé B"],
        rows: [
          ["FR-01", "20", "5", "Oui", "Oui"], ["FR-02", "20", "8", "Non", "Non"],
          ["FR-03", "21", "5", "Non", "Non"], ["FR-04", "21", "8", "Oui", "Non"],
          ["FR-05", "22", "5", "Oui", "Non"], ["FR-06", "22", "8", "Non", "Non"],
          ["FR-07", "23", "5", "Non", "Non"], ["FR-08", "23", "8", "Oui", "Non"],
        ],
      },
    ],
    checks: [
      { id: "canal-manquant", prompt: "Quel canal attendu manque dans un couple cycle-créneau actif ?", hint: "Les deux canaux peuvent être attendus dans un créneau actif. Compare les deux colonnes à la configuration.", answer: "B", aliases: ["canal B"], proof: { file: "releve-canaux.csv", row: "FR-05" }, explanation: "Le créneau 5 est actif au cycle 22 sur A et B. Seul A est observé dans FR-05." },
      { id: "attentes-total", prompt: "Combien d’observations canal au total sont attendues sur cette fenêtre ?", hint: "Compte les couples cycle-créneau actifs et multiplie chacun par le nombre de canaux configurés.", answer: 6, explanation: "Le créneau 5 attend deux canaux aux cycles 20 et 22, soit quatre observations. Le créneau 8 attend A aux cycles 21 et 23, soit deux autres." },
      { id: "silence-planifie", prompt: "Comment classes-tu l’absence des deux canaux observée sur FR-02 ? Réponds par « silence prévu » ou « observation manquante ».", hint: "Calcule si le créneau 8 est actif au cycle 20 avant de regarder les canaux.", answer: "silence prévu", aliases: ["silence planifié", "absence prévue"], explanation: "Le créneau 8 est attendu aux cycles impairs. FR-02 relève donc un silence prévu au cycle 20." },
    ],
  },
  {
    labId: 15,
    title: "Recetter la segmentation Ethernet sur un lien de transit",
    brief: "La recette utilise une capture fictive au point de transit T1, où le dossier de configuration exige des tags pour les quatre flux suivis. L’outil de capture fournit une étiquette de flux indépendante du VID. Classe chaque observation du périmètre en trois résultats : tag conforme, VID différent ou tag absent. La capture observe seulement ce point et ne suffit pas pour attribuer une cause de configuration.",
    steps: [
      "Recoupe les étiquettes de flux de la capture au plan de transit avant de comparer les VID.",
      "Compte séparément les observations conformes, les VID différents et les tags absents.",
      "Rédige une décision de recette et cite le point de mesure et l’observation à recouper.",
    ],
    deliverable: "Table de recette de T1 avec les références des écarts et la distinction entre VID différent et tag absent.",
    evidence: [
      {
        name: "plan-transit.csv", description: "Segmentation attendue pour les flux suivis à ce point de transit.",
        columns: ["Référence", "Flux", "VID attendu", "Tag exigé"],
        rows: [["V-01", "Diagnostic", "120", "Oui"], ["V-02", "Télémétrie", "130", "Oui"], ["V-03", "Supervision", "140", "Oui"], ["V-04", "Gestion", "150", "Oui"]],
      },
      {
        name: "capture-transit.csv", description: "Observations synthétiques au point T1, une ligne par occurrence et sans adresse de machine.",
        columns: ["Référence", "Flux identifié", "Tag présent", "VID observé"],
        rows: [
          ["ET-01", "Diagnostic", "Oui", "120"], ["ET-02", "Télémétrie", "Oui", "120"],
          ["ET-03", "Supervision", "Non", "—"], ["ET-04", "Gestion", "Oui", "150"],
          ["ET-05", "Télémétrie", "Oui", "130"], ["ET-06", "Diagnostic", "Oui", "120"],
        ],
      },
    ],
    checks: [
      { id: "vid-telemetrie", prompt: "Quel VID attend le plan pour la Télémétrie en anomalie ? Cite la ligne de capture qui montre le VID différent.", hint: "Associe le flux au plan, puis cherche dans la capture l’occurrence de ce flux dont le VID ne correspond pas.", answer: 130, proof: { file: "capture-transit.csv", row: "ET-02" }, explanation: "La Télémétrie attend le VID 130. ET-02 porte le VID 120 au point T1." },
      { id: "tag-manquant", prompt: "Quelle référence montre un tag absent parmi les flux qui doivent être tagués ?", hint: "Un VID différent implique qu’un tag est présent. Vérifie la colonne Tag présent.", answer: "ET-03", explanation: "ET-03 montre la Supervision sans tag observé alors que le plan exige un tag." },
      { id: "total-conforme", prompt: "Combien d’observations sont conformes au plan de segmentation ?", hint: "Compte chaque occurrence présentant le VID attendu avec un tag présent.", answer: 4, explanation: "ET-01, ET-04, ET-05 et ET-06 sont conformes au plan." },
    ],
  },
];
