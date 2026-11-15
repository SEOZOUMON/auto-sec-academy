export type CurriculumQuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string;
};

export type CurriculumLesson = {
  id: string;
  title: string;
  content: string;
  keyPoints: string[];
};

export type CurriculumModule = {
  id: string;
  level: number;
  levelLabel: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  recommendedPrerequisites: string[];
  lessons: CurriculumLesson[];
  quiz: {
    passingScore: number;
    questions: CurriculumQuizQuestion[];
  };
};

export type CurriculumLevel = {
  id: string;
  level: number;
  label: string;
  title: string;
  description: string;
  modules: CurriculumModule[];
};

const quiz = (
  id: string,
  questions: [string, string[], number, string][],
) => ({
  passingScore: 70,
  questions: questions.map(([question, options, correctOption, explanation], index) => ({
    id: `${id}-q${index + 1}`,
    question,
    options,
    correctOption,
    explanation,
  })),
});

const lesson = (id: string, title: string, content: string, keyPoints: string[]) => ({
  id,
  title,
  content,
  keyPoints,
});

export const curriculum: CurriculumLevel[] = [
  {
    id: "niveau-1",
    level: 1,
    label: "Débutant",
    title: "De zéro : comprendre le véhicule connecté",
    description: "Acquérir les bases E/E, CAN, diagnostic et protocoles automobiles.",
    modules: [
      {
        id: "n1-architecture-ee",
        level: 1,
        levelLabel: "Débutant",
        title: "Architecture E/E et calculateurs ECU",
        description: "Comprendre les domaines, ECU, passerelles et zones de confiance d’un véhicule.",
        estimatedMinutes: 45,
        recommendedPrerequisites: [],
        lessons: [
          lesson("n1-ee-l1", "Du capteur à l’actionneur", "Une architecture E/E relie des capteurs, des calculateurs (ECU), des passerelles et des actionneurs. Un capteur de vitesse peut produire une valeur numérique, l’ECU la filtrer, puis publier un signal sur CAN pour le combiné d’instruments. Exemple de trame pédagogique : ID 0x180, données 00 32 00 00 00 00 00 00 ; l’octet 0x32 représente ici une valeur simulée, pas une convention universelle.", ["Identifier capteur, ECU, réseau et actionneur.", "Ne jamais déduire une signification sans spécification.", "Travailler sur un banc virtuel isolé."]),
          lesson("n1-ee-l2", "Domaines et passerelles", "Les véhicules regroupent souvent des réseaux par domaine : propulsion, carrosserie, ADAS et infotainment. Une passerelle filtre ou route les messages entre domaines. Une règle de filtrage peut autoriser 0x180 vers le combiné tout en bloquant les messages non nécessaires.", ["La segmentation limite le déplacement latéral.", "Une gateway est un point de contrôle critique.", "Les identifiants CAN ne sont pas des mécanismes d’authentification."]),
          lesson("n1-ee-l3", "Surface d’attaque E/E", "Les interfaces de diagnostic, télématique, Bluetooth, USB et mises à jour peuvent exposer des fonctions embarquées. Une analyse défensive documente l’actif, le chemin d’entrée et l’impact attendu avant tout test.", ["Cartographier les interfaces.", "Séparer menace, vulnérabilité et impact.", "Obtenir une autorisation avant toute expérimentation."]),
        ],
        quiz: quiz("n1-ee", [
          ["Quel composant exécute généralement une fonction embarquée ?", ["Un ECU", "Un câble", "Un pneu"], 0, "Un ECU exécute le logiciel d’une fonction embarquée."],
          ["Quel est le rôle d’une passerelle ?", ["Relier et filtrer des réseaux", "Chiffrer tous les octets CAN", "Remplacer les capteurs"], 0, "Une passerelle contrôle les échanges entre domaines."],
          ["Que signifie 0x180 dans une trame CAN ?", ["Un identifiant hexadécimal", "Une adresse IP", "Une clé secrète"], 0, "C’est un identifiant CAN exprimé en hexadécimal ; sa sémantique dépend du système."],
        ]),
      },
      {
        id: "n1-can-fondamentaux",
        level: 1,
        levelLabel: "Débutant",
        title: "Bus CAN 2.0 et CAN-FD",
        description: "Lire une trame, comprendre l’arbitrage et comparer CAN classique à CAN-FD.",
        estimatedMinutes: 50,
        recommendedPrerequisites: ["n1-architecture-ee"],
        lessons: [
          lesson("n1-can-l1", "Anatomie d’une trame CAN", "Une trame CAN classique transporte un identifiant, des bits de contrôle, jusqu’à 8 octets de données et un contrôle CRC. Dans un exemple simulé `180#0032000000000000`, 0x180 est l’identifiant et les 8 octets suivent le séparateur #.", ["Lire ID, DLC et payload.", "Afficher les octets en hexadécimal.", "Le protocole ne décrit pas seul la signification métier."]),
          lesson("n1-can-l2", "Arbitrage non destructif", "Sur CAN, un bit dominant écrase un bit récessif pendant l’arbitrage. Un identifiant numérique plus faible gagne généralement la priorité. Deux nœuds peuvent donc commencer ensemble sans collision destructive.", ["Priorité et identifiant sont liés.", "L’arbitrage n’est pas une authentification.", "Un bus saturé dégrade la disponibilité."]),
          lesson("n1-can-l3", "CAN-FD", "CAN-FD conserve l’arbitrage CAN mais autorise une phase de données plus rapide et un payload supérieur à 8 octets, jusqu’à 64 selon le format. La compatibilité des contrôleurs et du câblage doit être vérifiée.", ["Distinguer phase d’arbitrage et phase de données.", "CAN-FD n’ajoute pas automatiquement de chiffrement.", "Tester les formats dans une interface virtuelle."]),
        ],
        quiz: quiz("n1-can", [
          ["Combien d’octets transporte au maximum une trame CAN classique ?", ["8", "16", "64"], 0, "CAN classique transporte jusqu’à 8 octets de données."],
          ["Quel ID gagne l’arbitrage CAN typiquement ?", ["Le plus prioritaire, souvent numériquement plus faible", "Le plus long", "Le dernier arrivé"], 0, "L’arbitrage bit à bit favorise le niveau dominant."],
          ["Quel avantage apporte CAN-FD ?", ["Un payload et un débit de données supérieurs", "Une identité cryptographique automatique", "La suppression du CRC"], 0, "CAN-FD étend le transport, sans fournir seul l’authentification."],
        ]),
      },
      {
        id: "n1-diagnostic",
        level: 1,
        levelLabel: "Débutant",
        title: "OBD-II, UDS et DoIP",
        description: "Découvrir le diagnostic automobile moderne, d’OBD-II à UDS sur CAN et Ethernet.",
        estimatedMinutes: 55,
        recommendedPrerequisites: ["n1-can-fondamentaux"],
        lessons: [
          lesson("n1-diag-l1", "OBD-II et données standardisées", "OBD-II expose des services de diagnostic standardisés pour les émissions et les défauts. Un échange pédagogique peut utiliser une requête CAN 7DF#02010C0000000000, mais les détails dépendent du véhicule et du scénario autorisé.", ["OBD-II n’est pas tout le diagnostic constructeur.", "Toujours utiliser un ECU de test.", "Documenter requête et réponse."]),
          lesson("n1-diag-l2", "UDS ISO 14229", "UDS définit des services comme DiagnosticSessionControl (0x10), ReadDataByIdentifier (0x22) et TesterPresent (0x3E). Une réponse négative suit souvent le format 7F <service> <code>, par exemple 7F 22 31 pour une demande hors plage dans un simulateur.", ["Lire le service et le code de réponse.", "Les sessions et droits doivent être contrôlés.", "Ne pas tester un véhicule réel sans mandat."]),
          lesson("n1-diag-l3", "DoIP", "Diagnostics over Internet Protocol transporte le diagnostic sur Ethernet/IP, avec une découverte et des messages DoIP avant UDS. La surface d’attaque inclut la pile IP, les passerelles et l’authentification du diagnostic.", ["DoIP n’est pas UDS : c’est un transport.", "Analyser la chaîne complète.", "S’exercer dans un réseau fermé."]),
        ],
        quiz: quiz("n1-diag", [
          ["Quel standard décrit UDS ?", ["ISO 14229", "ISO 27001", "IEEE 802.11"], 0, "UDS est spécifié par ISO 14229."],
          ["Que signifie 7F dans une réponse UDS courante ?", ["Réponse négative", "Adresse Ethernet", "DLC CAN"], 0, "7F indique généralement une réponse négative UDS."],
          ["DoIP utilise principalement quel transport ?", ["Ethernet/IP", "UART uniquement", "LIN uniquement"], 0, "DoIP transporte le diagnostic sur IP."],
        ]),
      },
    ],
  },
  {
    id: "niveau-2",
    level: 2,
    label: "Intermédiaire",
    title: "Normes, réglementation et analyse de risque",
    description: "Relier ingénierie, conformité et méthodologie TARA.",
    modules: [
      {
        id: "n2-normes",
        level: 2,
        levelLabel: "Intermédiaire",
        title: "ISO/SAE 21434 et ISO 26262",
        description: "Comprendre les frontières entre cybersécurité et sûreté de fonctionnement.",
        estimatedMinutes: 60,
        recommendedPrerequisites: ["n1-diagnostic"],
        lessons: [
          lesson("n2-normes-l1", "Cycle de vie cyber", "ISO/SAE 21434 structure la cybersécurité sur le cycle de vie : concept, développement, production, exploitation et décommissionnement. Les preuves et responsabilités doivent rester traçables.", ["Cybersecurity culture.", "Work products et traçabilité.", "Responsabilité partagée entre acteurs."]),
          lesson("n2-normes-l2", "Sûreté ISO 26262", "ISO 26262 traite les risques de défaillance fonctionnelle et les niveaux ASIL. Une erreur de communication peut avoir une dimension safety, cyber ou les deux ; les analyses doivent être coordonnées.", ["ASIL n’est pas un niveau de cyber.", "Analyser les dépendances.", "Éviter les conclusions hors contexte."]),
          lesson("n2-normes-l3", "Exemple de décision", "Pour un signal de freinage simulé, l’équipe peut documenter l’actif, la conséquence d’une valeur fausse, les contrôles d’intégrité et les tests. Une trame `220#01` ne suffit jamais à démontrer la sécurité.", ["Les tests doivent être reproductibles.", "Une preuve relie exigence et résultat.", "Les normes guident, elles ne remplacent pas l’ingénierie."]),
        ],
        quiz: quiz("n2-normes", [
          ["ISO/SAE 21434 concerne principalement…", ["La cybersécurité automobile", "La pression des pneus", "Le Wi-Fi domestique"], 0, "Elle organise la cybersécurité des véhicules routiers."],
          ["Que décrit ASIL ?", ["Un niveau de risque safety", "Un identifiant CAN", "Un algorithme de chiffrement"], 0, "ASIL appartient à l’analyse de sûreté ISO 26262."],
          ["Pourquoi conserver des preuves ?", ["Pour assurer traçabilité et auditabilité", "Pour augmenter le débit CAN", "Pour éviter les tests"], 0, "Les preuves relient décisions, exigences et validations."],
        ]),
      },
      {
        id: "n2-unece",
        level: 2,
        levelLabel: "Intermédiaire",
        title: "UNECE R155, R156 et gouvernance",
        description: "Découvrir CSMS, SUMS et la sécurité des mises à jour OTA.",
        estimatedMinutes: 50,
        recommendedPrerequisites: ["n2-normes"],
        lessons: [
          lesson("n2-unece-l1", "UNECE R155 et CSMS", "R155 demande une capacité de gestion de la cybersécurité, de l’analyse des risques aux incidents. Le CSMS relie gouvernance, processus, fournisseurs et surveillance.", ["Gouvernance.", "Gestion des incidents.", "Chaîne fournisseur."]),
          lesson("n2-unece-l2", "UNECE R156 et SUMS", "R156 encadre la gestion des mises à jour logicielles. Un SUMS doit vérifier l’autorisation, l’intégrité, la compatibilité et le retour à un état sûr.", ["Authenticité des packages.", "Journalisation des versions.", "Stratégie de rollback."]),
          lesson("n2-unece-l3", "OTA défensive", "Un package firmware peut être signé, versionné et vérifié avant installation. Un hash de fichier n’est pas une signature : il détecte une modification mais ne prouve pas l’identité de l’émetteur.", ["Hash versus signature.", "Bootloader et politique de version.", "Tests d’échec contrôlés."]),
        ],
        quiz: quiz("n2-unece", [
          ["R155 est associé à…", ["CSMS", "SUMS uniquement", "CAN-FD"], 0, "R155 concerne le système de gestion de la cybersécurité."],
          ["R156 encadre principalement…", ["Les mises à jour logicielles", "Les airbags mécaniques", "Les trames LIN"], 0, "R156 traite la gestion des mises à jour logicielles."],
          ["Un hash prouve-t-il l’identité de l’auteur ?", ["Non", "Oui toujours", "Seulement sur CAN"], 0, "Une signature permet d’associer intégrité et identité."],
        ]),
      },
      {
        id: "n2-tara",
        level: 2,
        levelLabel: "Intermédiaire",
        title: "Méthodologie TARA complète",
        description: "Passer des actifs aux scénarios de menace et aux objectifs de sécurité.",
        estimatedMinutes: 70,
        recommendedPrerequisites: ["n2-unece"],
        lessons: [
          lesson("n2-tara-l1", "Actifs et dommages", "TARA commence par les actifs et les dommages associés : disponibilité d’une fonction, confidentialité d’une clé, intégrité d’un signal. L’équipe décrit les conséquences avant de choisir une mesure.", ["Actif.", "Impact.", "Hypothèses documentées."]),
          lesson("n2-tara-l2", "Chemins d’attaque", "Un chemin relie une entrée, une vulnérabilité, une capacité et une cible. Par exemple : port diagnostic → session non protégée → service UDS → donnée critique, dans un environnement simulé.", ["Ne pas confondre chemin et exploit.", "Prendre en compte les contrôles existants.", "Rester dans le périmètre autorisé."]),
          lesson("n2-tara-l3", "Objectifs de sécurité", "Les objectifs peuvent couvrir authentification, autorisation, intégrité, disponibilité et traçabilité. Ils deviennent ensuite des exigences vérifiables et des cas de test.", ["Objectif mesurable.", "Exigence traçable.", "Validation par scénario."]),
        ],
        quiz: quiz("n2-tara", [
          ["Quelle est une première étape TARA ?", ["Identifier les actifs et impacts", "Scanner Internet au hasard", "Modifier le firmware"], 0, "TARA commence par comprendre ce qu’il faut protéger."],
          ["Un objectif de sécurité doit être…", ["Vérifiable", "Secret et non documenté", "Indépendant du risque"], 0, "Il doit conduire à une exigence et une validation."],
          ["Un chemin d’attaque relie…", ["Entrée, vulnérabilité, capacité et cible", "Uniquement deux IDs CAN", "Une version et une couleur"], 0, "C’est une chaîne de raisonnement sur un scénario."],
        ]),
      },
    ],
  },
  {
    id: "niveau-3",
    level: 3,
    label: "Intermédiaire",
    title: "Linux embarqué et attaques réseau contrôlées",
    description: "Utiliser SocketCAN et analyser des scénarios offensifs dans un bac à sable.",
    modules: [
      {
        id: "n3-linux",
        level: 3,
        levelLabel: "Intermédiaire",
        title: "Linux embarqué",
        description: "Explorer processus, permissions, services et journaux d’un système embarqué.",
        estimatedMinutes: 55,
        recommendedPrerequisites: ["n2-tara"],
        lessons: [
          lesson("n3-linux-l1", "Processus et services", "Sur Linux embarqué, un service peut gérer CAN, diagnostic ou télématique. `ps`, `systemctl` et les journaux aident à comprendre le comportement sans modifier le système.", ["Observer avant d’agir.", "Principe du moindre privilège.", "Conserver les journaux."]),
          lesson("n3-linux-l2", "Permissions et fichiers", "Les permissions Unix, les capabilities et les comptes de service limitent l’impact d’un processus compromis. Une clé stockée en clair dans `/etc` mérite une analyse et une remédiation.", ["Permissions minimales.", "Secrets hors du code.", "Séparer comptes et fonctions."]),
          lesson("n3-linux-l3", "Durcissement", "Un durcissement peut désactiver les services inutiles, limiter le réseau, activer une politique MAC et surveiller les anomalies. Chaque changement doit être testé sur une image de laboratoire.", ["Image reproductible.", "Mesurer l’impact.", "Prévoir un retour arrière."]),
        ],
        quiz: quiz("n3-linux", [
          ["Quel outil aide à voir les processus ?", ["ps", "candump uniquement", "git"], 0, "ps affiche les processus en cours."],
          ["Quel principe réduit l’impact d’un service compromis ?", ["Moindre privilège", "Mot de passe partagé", "Droits root partout"], 0, "Le service ne doit disposer que des droits nécessaires."],
          ["Où tester un durcissement ?", ["Sur une image de laboratoire", "Directement en production", "Sur un véhicule inconnu"], 0, "Le laboratoire permet une validation contrôlée."],
        ]),
      },
      {
        id: "n3-socketcan",
        level: 3,
        levelLabel: "Intermédiaire",
        title: "SocketCAN et can-utils",
        description: "Créer une interface virtuelle et observer un trafic CAN de test.",
        estimatedMinutes: 60,
        recommendedPrerequisites: ["n3-linux"],
        lessons: [
          lesson("n3-socket-l1", "Interface vcan", "SocketCAN expose CAN via l’API réseau Linux. Une interface `vcan0` permet de tester sans matériel : `ip link add dev vcan0 type vcan`, puis `ip link set vcan0 up`.", ["vcan ne transmet pas sur un bus physique.", "Documenter les commandes.", "Nettoyer l’interface après le test."]),
          lesson("n3-socket-l2", "Observer et émettre", "`candump vcan0` observe les trames et `cansend vcan0 123#DEADBEEF` injecte dans le bus virtuel. Ces commandes restent dangereuses hors environnement de test autorisé.", ["Observer d’abord.", "Vérifier interface et périmètre.", "Comparer traces avant/après."]),
          lesson("n3-socket-l3", "Automatiser avec Python", "python-can fournit une abstraction de bus et permet de construire des tests reproductibles. Un script peut filtrer l’ID 0x180 et vérifier la présence d’un octet sans envoyer de trafic.", ["Filtrer les messages.", "Écrire des tests déterministes.", "Limiter durée et volume."]),
        ],
        quiz: quiz("n3-socket", [
          ["Que fournit vcan0 ?", ["Un bus CAN virtuel", "Une interface physique garantie", "Un tunnel Internet"], 0, "vcan est destiné aux tests sans matériel CAN."],
          ["Quelle commande observe un bus ?", ["candump", "rm -rf", "passwd"], 0, "candump affiche les trames reçues."],
          ["Pourquoi automatiser les tests ?", ["Pour les rendre reproductibles", "Pour supprimer les contrôles", "Pour contourner l’autorisation"], 0, "La reproductibilité améliore la qualité des validations."],
        ]),
      },
      {
        id: "n3-attacks",
        level: 3,
        levelLabel: "Intermédiaire",
        title: "Sniffing, replay, spoofing, DoS et fuzzing UDS",
        description: "Reconnaître les attaques réseau véhicule et leurs mesures défensives.",
        estimatedMinutes: 75,
        recommendedPrerequisites: ["n3-socketcan"],
        lessons: [
          lesson("n3-attacks-l1", "Observer et rejouer", "Le sniffing collecte des trames ; le replay réutilise une séquence enregistrée. Un compteur, un freshness value ou une authentification peuvent réduire le risque de rejeu.", ["Observation ≠ modification.", "Identifier la fraîcheur.", "Tester seulement en simulation."]),
          lesson("n3-attacks-l2", "Spoofing et DoS", "Le spoofing fabrique un message qui semble provenir d’un émetteur légitime. Un DoS sature ou perturbe la disponibilité. Les contrôles incluent filtrage, rate limiting, IDS et conception robuste.", ["Vérifier cohérence et fréquence.", "Surveiller la charge du bus.", "Préserver la sécurité fonctionnelle."]),
          lesson("n3-attacks-l3", "Fuzzing UDS", "Le fuzzing envoie des entrées invalides générées dans un ECU virtuel pour observer les réponses négatives, crashs ou délais. Les cas doivent être bornés, journalisés et réinitialisables.", ["Entrées bornées.", "Réponses attendues.", "Pas de test non autorisé."]),
        ],
        quiz: quiz("n3-attacks", [
          ["Quelle défense aide contre le replay ?", ["Un mécanisme de fraîcheur", "Un écran plus grand", "Un câble plus court uniquement"], 0, "Compteur, nonce ou freshness value peuvent détecter une répétition."],
          ["Quel est l’objectif d’un IDS CAN ?", ["Détecter des comportements anormaux", "Changer les pneus", "Compiler Linux"], 0, "Un IDS observe et signale les anomalies."],
          ["Un fuzzing responsable doit être…", ["Borné et isolé", "Illimité sur un véhicule réel", "Sans journal"], 0, "Le cadre protège le système et rend le résultat exploitable."],
        ]),
      },
    ],
  },
  {
    id: "niveau-4",
    level: 4,
    label: "Avancé",
    title: "Matériel, firmware et racine de confiance",
    description: "Analyser les interfaces de debug et les mécanismes de démarrage sécurisé.",
    modules: [
      {
        id: "n4-interfaces",
        level: 4,
        levelLabel: "Avancé",
        title: "UART, JTAG et SWD",
        description: "Identifier les interfaces matérielles d’un banc embarqué et leurs contrôles.",
        estimatedMinutes: 65,
        recommendedPrerequisites: ["n3-attacks"],
        lessons: [
          lesson("n4-if-l1", "UART", "UART utilise typiquement TX, RX et GND avec un débit configuré, par exemple 115200 8N1. Une console de debug peut révéler des journaux ; elle doit être désactivée ou protégée en production.", ["Ne jamais court-circuiter les niveaux.", "Identifier la tension.", "Capturer uniquement sur matériel autorisé."]),
          lesson("n4-if-l2", "JTAG et SWD", "JTAG expose des signaux de test et SWD réduit l’interface autour de SWDIO/SWCLK. Les protections de debug, fusibles et contrôles d’accès sont essentiels.", ["Debug lock.", "Protection des clés.", "Matériel de laboratoire uniquement."]),
          lesson("n4-if-l3", "Mesure et preuve", "Une analyse matérielle sérieuse documente broches, tension, fréquence, câblage et résultat. Une capture logique n’est pas une preuve d’exploit sans contexte.", ["Procédure reproductible.", "Photos et schémas contrôlés.", "Respecter la propriété du matériel."]),
        ],
        quiz: quiz("n4-interfaces", [
          ["UART utilise typiquement…", ["TX, RX et GND", "CANH uniquement", "SDA uniquement"], 0, "Une liaison UART asynchrone utilise au minimum émission, réception et référence."],
          ["Que protège un debug lock ?", ["L’accès de debug", "Le format d’un pneu", "La couleur du PCB"], 0, "Il limite l’accès aux fonctions de test."],
          ["Pourquoi mesurer la tension ?", ["Pour éviter d’endommager le matériel", "Pour augmenter le score", "Pour désactiver le CRC"], 0, "Les niveaux incompatibles peuvent endommager une cible."],
        ]),
      },
      {
        id: "n4-firmware",
        level: 4,
        levelLabel: "Avancé",
        title: "Extraction et reverse engineering firmware",
        description: "Analyser une image firmware avec Binwalk, Ghidra et OpenOCD dans un cadre autorisé.",
        estimatedMinutes: 80,
        recommendedPrerequisites: ["n4-interfaces"],
        lessons: [
          lesson("n4-fw-l1", "Inventaire d’une image", "Binwalk peut identifier des signatures et sections dans une image. L’objectif pédagogique est de comprendre le format et les limites, pas de contourner une protection.", ["Copie de travail.", "Hash de l’évidence.", "Ne pas modifier l’original."]),
          lesson("n4-fw-l2", "Analyse statique", "Ghidra permet de désassembler et de rechercher chaînes, fonctions et références. Une architecture ARM, un vecteur de reset et une routine de vérification peuvent guider l’analyse.", ["Identifier l’architecture.", "Nommer les hypothèses.", "Valider par plusieurs indices."]),
          lesson("n4-fw-l3", "OpenOCD et cible de test", "OpenOCD dialogue avec un adaptateur de debug sur une cible autorisée. Les scripts doivent limiter les opérations et conserver les logs.", ["Configuration explicite.", "Lecture contrôlée.", "Jamais sur un équipement tiers."]),
        ],
        quiz: quiz("n4-firmware", [
          ["Quel outil aide à repérer des signatures firmware ?", ["Binwalk", "candump", "ip link uniquement"], 0, "Binwalk aide à inventorier des formats et signatures."],
          ["Ghidra sert principalement à…", ["Analyser du code compilé", "Créer un bus CAN", "Signer un OTA automatiquement"], 0, "Ghidra fournit désassemblage et analyse statique."],
          ["Pourquoi conserver le hash de l’image ?", ["Garantir l’intégrité de l’évidence", "Accélérer le CPU", "Débloquer un ECU"], 0, "Le hash permet de vérifier qu’une copie n’a pas changé."],
        ]),
      },
      {
        id: "n4-secureboot",
        level: 4,
        levelLabel: "Avancé",
        title: "Secure Boot et HSM",
        description: "Comprendre la chaîne de démarrage et le stockage matériel des secrets.",
        estimatedMinutes: 70,
        recommendedPrerequisites: ["n4-firmware"],
        lessons: [
          lesson("n4-sb-l1", "Chaîne de confiance", "Secure Boot vérifie une signature à chaque étape : ROM, bootloader, firmware. Une clé publique peut vérifier une signature, tandis que la clé privée reste protégée.", ["Racine de confiance.", "Signature ≠ simple hash.", "Gestion du cycle de vie des clés."]),
          lesson("n4-sb-l2", "HSM", "Un HSM automobile protège opérations cryptographiques et clés contre l’accès direct du logiciel généraliste. Il peut fournir génération d’aléas, stockage et vérification.", ["Limiter l’exposition des clés.", "Séparer domaines.", "Journaliser les erreurs."]),
          lesson("n4-sb-l3", "Échec de démarrage", "Un firmware non signé doit être refusé ou basculer vers une image sûre. Les scénarios de mise à jour doivent tester signature invalide, rollback et version interdite.", ["Fail secure.", "Anti-rollback.", "Récupération contrôlée."]),
        ],
        quiz: quiz("n4-secureboot", [
          ["Secure Boot vérifie principalement…", ["L’authenticité des étapes de démarrage", "La pression CAN", "Le débit UART"], 0, "La chaîne vérifie que le code vient d’une source autorisée."],
          ["Un HSM protège…", ["Clés et opérations cryptographiques", "Les pneus", "Les commentaires"], 0, "Il fournit une racine matérielle de confiance."],
          ["Que doit faire un système face à une image non signée ?", ["La refuser ou récupérer une image sûre", "L’exécuter quand même", "La publier"], 0, "Le comportement attendu est un échec contrôlé."],
        ]),
      },
    ],
  },
  {
    id: "niveau-5",
    level: 5,
    label: "Expert",
    title: "Ingénierie cyber-physique avancée",
    description: "Concevoir authentification, détection et validation de systèmes embarqués.",
    modules: [
      {
        id: "n5-secoc",
        level: 5,
        levelLabel: "Expert",
        title: "AUTOSAR SecOC",
        description: "Étudier authentification des messages, freshness et MAC dans AUTOSAR.",
        estimatedMinutes: 85,
        recommendedPrerequisites: ["n4-secureboot"],
        lessons: [
          lesson("n5-secoc-l1", "Pourquoi SecOC", "SecOC ajoute une authentification à un message ciblé. Un authenticator peut être calculé sur un payload et une valeur de fraîcheur, puis transmis selon le profil.", ["Intégrité et authenticité.", "La fraîcheur réduit le rejeu.", "Le profil définit le format."]),
          lesson("n5-secoc-l2", "Exemple de freshness", "Un compteur de fraîcheur 0x002A associé à un signal et à une clé peut produire un MAC tronqué. L’exemple est pédagogique : la taille, l’algorithme et la distribution des clés dépendent du projet.", ["Compteur synchronisé.", "MAC tronqué selon profil.", "Gestion des désynchronisations."]),
          lesson("n5-secoc-l3", "Détection côté récepteur", "Le récepteur vérifie fraîcheur puis authenticator avant d’accepter la donnée. Un échec doit être journalisé et traité selon la criticité de la fonction.", ["Ordre de vérification.", "Politique de rejet.", "Impact safety à analyser."]),
        ],
        quiz: quiz("n5-secoc", [
          ["SecOC apporte principalement…", ["Authenticité et intégrité des messages", "Un nouveau câble", "Une compression vidéo"], 0, "SecOC protège l’acceptation d’un message contre modification et usurpation."],
          ["Pourquoi une freshness value ?", ["Limiter le rejeu", "Augmenter le voltage", "Remplacer le MAC"], 0, "Elle distingue une nouvelle émission d’une ancienne."],
          ["Que faire si le MAC est invalide ?", ["Rejeter et journaliser selon la politique", "Accepter silencieusement", "Éteindre tout le réseau"], 0, "La réaction doit être contrôlée et traçable."],
        ]),
      },
      {
        id: "n5-ids",
        level: 5,
        levelLabel: "Expert",
        title: "IDS/IPS CAN",
        description: "Construire une détection d’intrusion adaptée aux signaux et aux contraintes temps réel.",
        estimatedMinutes: 80,
        recommendedPrerequisites: ["n5-secoc"],
        lessons: [
          lesson("n5-ids-l1", "Signatures et comportement", "Un IDS peut rechercher une signature connue ou une anomalie statistique : fréquence d’ID 0x180, variation d’octets, séquence UDS inattendue. Les seuils doivent refléter le fonctionnement normal.", ["Baselining.", "Faux positifs.", "Contexte véhicule."]),
          lesson("n5-ids-l2", "IPS et réaction", "Un IPS peut filtrer ou isoler, mais une réaction excessive peut perturber une fonction critique. La stratégie doit définir priorité, mode dégradé et retour à l’état sûr.", ["Réaction proportionnée.", "Safety first.", "Tests de résilience."]),
          lesson("n5-ids-l3", "Évaluer une détection", "Précision, rappel, temps de détection et faux positifs mesurent la qualité. Un scénario peut comparer 100 trames normales et 20 trames anormales dans un bus virtuel.", ["Jeu de données documenté.", "Métriques reproductibles.", "Validation SIL avant HIL."]),
        ],
        quiz: quiz("n5-ids", [
          ["Un IDS CAN détecte principalement…", ["Des comportements ou signatures anormales", "Des défauts de peinture", "Des mises à jour graphiques"], 0, "Il observe le trafic et signale des anomalies."],
          ["Pourquoi limiter les faux positifs ?", ["Éviter des réactions inutiles", "Augmenter le nombre d’alertes", "Désactiver les logs"], 0, "Trop d’alertes réduit la confiance et peut perturber le système."],
          ["Quelle métrique mesure les alertes correctes parmi les alertes ?", ["Précision", "DLC", "Baudrate"], 0, "La précision mesure la proportion d’alertes réellement pertinentes."],
        ]),
      },
      {
        id: "n5-validation",
        level: 5,
        levelLabel: "Expert",
        title: "Validation cyber-physique SIL et Desk-HIL",
        description: "Définir des scénarios de validation sur modèles et matériel de test.",
        estimatedMinutes: 90,
        recommendedPrerequisites: ["n5-ids"],
        lessons: [
          lesson("n5-val-l1", "SIL", "Software-in-the-loop exécute modèles et logiciels dans un environnement simulé. Il permet de tester rapidement une réponse ECU à une séquence CAN comme 180#0032 puis 180#0034.", ["Rapide et répétable.", "Modèle documenté.", "Limites de fidélité."]),
          lesson("n5-val-l2", "Desk-HIL", "Desk-HIL connecte un contrôleur ou une cible de test à des modèles et interfaces contrôlées. Il rapproche le comportement physique sans exposer un véhicule réel.", ["Matériel isolé.", "Horodatage.", "Réinitialisation du scénario."]),
          lesson("n5-val-l3", "Critères et preuves", "Chaque cas précise préconditions, stimulus, réponse attendue, logs et verdict. Une campagne peut vérifier qu’un message spoofé est détecté en moins de 100 ms dans le scénario.", ["Exigence mesurable.", "Logs corrélés.", "Rapport reproductible."]),
        ],
        quiz: quiz("n5-validation", [
          ["SIL signifie…", ["Software-in-the-loop", "Secure Internet Link", "Signal ID List"], 0, "SIL utilise des modèles et logiciels dans la boucle."],
          ["Desk-HIL ajoute principalement…", ["Du matériel de test contrôlé", "Un véhicule sur route", "Une clé publique uniquement"], 0, "HIL rapproche la validation du matériel réel sans l’exposer."],
          ["Un bon cas de test contient…", ["Préconditions, stimulus, attendu et verdict", "Uniquement un titre", "Une commande non autorisée"], 0, "Ces éléments rendent la preuve exploitable."],
        ]),
      },
    ],
  },
];

export const curriculumModules = curriculum.flatMap((level) => level.modules);

export function getCurriculumModule(id: string) {
  return curriculumModules.find((module) => module.id === id);
}
