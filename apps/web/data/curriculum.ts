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
  passingScore: 90,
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
  "id": "niveau-1",
  "level": 1,
  "label": "Fondations",
  "title": "Réseaux Embarqués, Diagnostic & Architecture E/E",
  "description": "Maîtrise complète de l’architecture électronique des véhicules modernes, des bus terrain (CAN 2.0, CAN-FD, LIN, FlexRay, Automotive Ethernet) et des protocoles de diagnostic (OBD-II, ISO-TP, UDS, DoIP).",
  "modules": [
    {
      "id": "n1-architecture-ee",
      "level": 1,
      "levelLabel": "Niveau 1",
      "title": "Architecture E/E, Calculateurs ECU & Sécurité Matérielle",
      "description": "Comprendre l’évolution des architectures électroniques (distribuée, par domaines, zonale), l’anatomie interne d’un calculateur (ECU) et ses surfaces d’attaque matérielles.",
      "estimatedMinutes": 65,
      "recommendedPrerequisites": [],
      "lessons": [
        {
          "id": "n1-ee-1",
          "title": "Évolution des architectures E/E : Distribuée, Domaines et Zonale",
          "content": "Un véhicule contemporain embarque entre 70 et 150 calculateurs électroniques (ECU — Electronic Control Units). Historiquement, l’architecture était purement distribuée : chaque nouvelle fonction ajoutait un boîtier dédié et son propre faisceau de câbles, entraînant un surpoids et une complexité critique.\n\nArchitecture par domaines (Domain-Based) :\nLes constructeurs ont regroupé les ECU par domaines fonctionnels isolés derrière une Passerelle Centrale (Central Gateway — CGW) :\n• Powertrain (GMP) : contrôle moteur (ECM), boîte de vitesses (TCM), gestion batterie haute tension (BMS).\n• Châssis & Sécurité active (ASIL-D) : freinage ABS/ESC, direction assistée électrique (EPS), airbags (SRS).\n• Carrosserie (Body / BCM) : éclairage, verrouillage centralisé, lève-vitres, climatisation.\n• ADAS & Conduite autonome : caméras, radars, LiDAR, fusion de capteurs.\n• Infotainment & Télématique (IVI / TCU) : écran multimédia, Bluetooth/Wi-Fi, modem cellulaire 4G/5G, GNSS.\n\nArchitecture Zonale (Software-Defined Vehicle) :\nLes plateformes récentes adoptent une topologie zonale reliée par un backbone Automotive Ethernet Gigabit (1000BASE-T1) : des calculateurs centraux haute performance (HPC) exécutent les logiciels métiers tandis que des contrôleurs de zone (Avant-Gauche, Avant-Droit, Arrière) agrègent physiquement les capteurs et actionneurs proches.",
          "keyPoints": [
            "L’architecture distribuée reliait directement les ECU ; l’architecture par domaines introduit une passerelle centrale (CGW).",
            "Les domaines critiques (Powertrain, Châssis ASIL-D) doivent être isolés des interfaces connectées (IVI, TCU, OBD-II).",
            "L’architecture zonale sépare la localisation physique du câblage (contrôleurs de zone) de l’exécution logicielle centralisée (HPC)."
          ]
        },
        {
          "id": "n1-ee-2",
          "title": "Anatomie interne d’un ECU : MCU, Transceiver, SBC et Mémoires",
          "content": "Pour auditer ou tester un calculateur sur banc HIL/SIL, il est indispensable d’identifier ses composants matériels internes :\n\n  [Bus CAN_H/L] <---> [Transceiver CAN] <---TX/RX---> [Microcontrôleur (MCU)] <---> [Flash / EEPROM]\n                       (ex: TJA1042)                 (ARM Cortex-M/R, AURIX)         (Firmware, clés)\n\n• Microcontrôleur (MCU) : cœur de calcul temps réel (STM32 Cortex-M4/M7, NXP S32K, Infineon AURIX TC3xx) exécutant un RTOS (FreeRTOS, Zephyr, AUTOSAR OS) ou un firmware bare-metal.\n• Transceiver réseau (PHY) : convertit les signaux logiques asymétriques TX/RX (3,3 V ou 5 V) du MCU en signaux différentiels sur le bus physique (ex. NXP TJA1050 pour CAN, TJA1042 pour CAN-FD).\n• System Basis Chip (SBC) : circuit d’alimentation régulant le 12 V batterie vers 5 V / 3,3 V / 1,2 V et intégrant un Watchdog matériel (fenêtré ou temporel) qui réinitialise le MCU en cas de blocage logiciel.\n• Mémoires non volatiles : Flash interne/externe (code applicatif, bootloader) et EEPROM / DataFlash (kilométrage, code antidémarrage IMMO, codes défauts DTC, paramètres d’étalonnage).",
          "keyPoints": [
            "Le transceiver traduit les niveaux logiques TX/RX du MCU en signaux différentiels sur le bus physique.",
            "Le Watchdog matériel du SBC surveille l’exécution temps réel et force un reset si le firmware dérive.",
            "Les mémoires Flash et EEPROM stockent le bootloader, les tables d’étalonnage et les secrets cryptographiques."
          ]
        },
        {
          "id": "n1-ee-3",
          "title": "Systèmes temps réel, Sûreté (ISO 26262) et HSM / SHE",
          "content": "Dans un véhicule, la cybersécurité (ISO/SAE 21434) cohabite en permanence avec la sûreté de fonctionnement (ISO 26262 — ASIL A à D) : une contre-mesure de sécurité ne doit jamais bloquer un freinage d’urgence ni provoquer une latence hors contrainte temps réel.\n\nRacines de confiance matérielles :\n• SHE (Secure Hardware Extension) : spécification standardisée (HIS / AUTOSAR) ajoutant un coprocesseur AES-128 isolé, un stockage sécurisé de clés (jusqu’à 10-20 slots inaccessibles en lecture directe au CPU principal) et un générateur de nombres aléatoires (TRNG).\n• HSM (Hardware Security Module) : sous-système matériel complet doté de son propre cœur sécurisé (ex. ARM Cortex-M0+ dédié dans les MCU S32K / AURIX), accélérant AES, SHA-256, RSA et ECC (ECDSA) pour le Secure Boot et l’authentification SecOC.\n• Protection mémoire (MPU) : cloisonne les tâches critiques et empêche l’exécution de code depuis la RAM (exécution W^X).",
          "keyPoints": [
            "Le module SHE protège les clés AES-128 contre l’extraction logicielle même si le firmware principal est compromis.",
            "Un HSM complet embarque un cœur isolé qui vérifie la signature cryptographique du firmware au démarrage (Secure Boot).",
            "Toute défense embarquée doit respecter les budgets temps réel déterministes imposés par l’ISO 26262."
          ]
        },
        {
          "id": "n1-ee-4",
          "title": "Interfaces de débogage et surfaces d’attaque matérielles",
          "content": "Lors de l’analyse d’un ECU récupéré sur banc d’essai, plusieurs interfaces physiques permettent d’observer ou d’extraire le système :\n\n• JTAG (IEEE 1149.1) et SWD (Serial Wire Debug) : ports de programmation et de débogage donnant un accès direct à la mémoire Flash, aux registres CPU et aux points d’arrêt. Sur un ECU de production, ces ports doivent être verrouillés (RDP Level 2 sur STM32 ou désactivation par fusibles eFuses).\n• UART / Console série : souvent laissé actif sur les cartes de développement ou les systèmes d’infotainment Linux/Android, donnant parfois accès à un shell U-Boot ou root.\n• Bus SPI / I2C internes : relient le MCU principal à une mémoire Flash externe ou à un module Wi-Fi/Bluetooth ; interceptables avec un analyseur logique pour extraire le firmware en clair.",
          "keyPoints": [
            "Les ports JTAG/SWD non verrouillés permettent le dump complet de la mémoire Flash et l’injection de code.",
            "Sur STM32, le niveau RDP Level 2 verrouille définitivement l’accès debug en production.",
            "L’interception d’une puce Flash SPI externe permet d’extraire un firmware même lorsque le MCU interne est protégé."
          ]
        }
      ],
      "quiz": {
        "passingScore": 70,
        "questions": [
          {
            "id": "n1-ee-q1",
            "question": "Quel composant convertit les signaux logiques TX/RX du microcontrôleur en niveaux différentiels sur le bus physique ?",
            "options": [
              "Le Watchdog SBC",
              "Le transceiver CAN (ex. TJA1042)",
              "Le module SHE",
              "Le contrôleur DMA"
            ],
            "correctOption": 1,
            "explanation": "Le transceiver assure l’interface électrique entre les broches logiques TX/RX du MCU et les lignes différentielles CAN_H / CAN_L."
          },
          {
            "id": "n1-ee-q2",
            "question": "Quel est le rôle principal d’un module HSM (Hardware Security Module) intégré dans un microcontrôleur automobile ?",
            "options": [
              "Augmenter la fréquence d’horloge du bus LIN",
              "Isoler les clés cryptographiques et exécuter le Secure Boot / SecOC indépendamment du CPU principal",
              "Remplacer les résistances de terminaison de 120 Ω",
              "Convertir les trames Ethernet en signaux analogiques"
            ],
            "correctOption": 1,
            "explanation": "Le HSM est un îlot matériel sécurisé qui protège les clés privées et accélère les primitives cryptographiques sans exposer les secrets au logiciel applicatif."
          },
          {
            "id": "n1-ee-q3",
            "question": "Dans une architecture E/E zonale, comment sont organisés les calculateurs ?",
            "options": [
              "Un boîtier indépendant est dédié à chaque capteur individuel",
              "Des contrôleurs de zone agrègent les capteurs/actionneurs locaux et communiquent avec des calculateurs centraux (HPC) via Ethernet",
              "Toutes les communications passent exclusivement par la prise OBD-II",
              "Les bus critiques sont reliés directement au module Bluetooth sans passerelle"
            ],
            "correctOption": 1,
            "explanation": "L’architecture zonale réduit le câblage en regroupant les E/S par zone géographique tout en centralisant l’intelligence logicielle sur des HPC."
          },
          {
            "id": "n1-ee-q4",
            "question": "Pourquoi un port JTAG ou SWD laissé ouvert sur un ECU de production représente-t-il une vulnérabilité critique ?",
            "options": [
              "Il augmente la consommation électrique du véhicule à l’arrêt",
              "Il permet de lire la mémoire Flash, d’extraire les clés et de modifier le firmware directement",
              "Il désactive automatiquement le bus CAN-FD",
              "Il empêche le diagnostic OBD-II légal"
            ],
            "correctOption": 1,
            "explanation": "Un accès JTAG/SWD non protégé offre un contrôle total sur le processeur et la mémoire interne de l’ECU."
          },
          {
            "id": "n1-ee-q5",
            "question": "Quelle interface interne relie fréquemment un MCU à une mémoire Flash externe pouvant être lue avec un analyseur logique ?",
            "options": [
              "Le bus SPI",
              "La prise HDMI",
              "Le protocole DoIP",
              "Le signal PWM"
            ],
            "correctOption": 0,
            "explanation": "Les mémoires Flash externes utilisent couramment le bus SPI (MOSI, MISO, CLK, CS), facilement analysable sur banc matériel."
          }
        ]
      }
    },
    {
      "id": "n1-can-fondamentaux",
      "level": 1,
      "levelLabel": "Niveau 1",
      "title": "Bus CAN 2.0, CAN-FD & Gestion des Fautes",
      "description": "Analyse électrique différentielle, structure bit-à-bit des trames Standard/Étendues, arbitrage non destructif CSMA/CR, compteurs TEC/REC (Bus-Off) et spécificités CAN-FD.",
      "estimatedMinutes": 75,
      "recommendedPrerequisites": [
        "n1-architecture-ee"
      ],
      "lessons": [
        {
          "id": "n1-can-1",
          "title": "Couche physique différentielle (ISO 11898-2) & Terminaisons 120 Ω",
          "content": "Le bus CAN High-Speed (ISO 11898-2, jusqu’à 1 Mbit/s) utilise une paire torsadée différentielle composée des fils CAN_H et CAN_L afin d’éliminer les perturbations électromagnétiques (CEM) du compartiment moteur.\n\nNiveaux de tension normalisés :\n• État Récessif (bit logique 1 — bus au repos) : CAN_H ≈ 2,5 V et CAN_L ≈ 2,5 V → tension différentielle Vdiff = CAN_H - CAN_L ≈ 0 V.\n• État Dominant (bit logique 0 — bit prioritaire) : CAN_H ≈ 3,5 V et CAN_L ≈ 1,5 V → tension différentielle Vdiff ≈ +2,0 V.\n\nTerminaisons d’impédance :\nLes deux extrémités physiques du bus doivent comporter chacune une résistance de terminaison de 120 Ω pour éviter les réflexions de signal. Hors tension, la résistance mesurée à l’ohmmètre entre CAN_H et CAN_L (broches 6 et 14 de la prise OBD-II) vaut donc 120 Ω // 120 Ω = 60 Ω.",
          "keyPoints": [
            "Sur un bus CAN, le bit 0 est dit dominant (Vdiff ≈ 2 V) et écrase physiquement le bit 1 dit récessif (Vdiff ≈ 0 V).",
            "La résistance équivalente mesurée entre CAN_H et CAN_L hors tension est de 60 Ω (deux résistances de 120 Ω en parallèle).",
            "Une mesure de 120 Ω indique une terminaison manquante ou un faisceau coupé ; 0 Ω indique un court-circuit."
          ]
        },
        {
          "id": "n1-can-2",
          "title": "Structure bit-à-bit d’une trame CAN 2.0A / 2.0B et Bit-Stuffing",
          "content": "Une trame de données CAN 2.0 transporte au maximum 8 octets (64 bits) de charge utile et ne contient ni adresse source ni adresse destination : chaque message est identifié par son Arbitration ID (11 bits en CAN 2.0A Standard, 29 bits en CAN 2.0B Étendu).\n\nDécomposition d’une trame Standard (ISO 11898-1) :\n1. SOF (Start of Frame — 1 bit dominant 0) : synchronise toutes les horloges des ECU sur le bus.\n2. Arbitration Field (12 bits) : Identifiant 11 bits (ID) + bit RTR (0 = Data Frame, 1 = Remote Frame).\n3. Control Field (6 bits) : bits IDE (0 = 11 bits), r0 (réservé) et DLC (Data Length Code sur 4 bits, valeurs 0 à 8).\n4. Data Field (0 à 64 bits) : octets utiles (ex. régime moteur, vitesse véhicule, angle volant).\n5. CRC Field (16 bits) : somme de contrôle CRC-15 suivie d’un délimiteur récessif.\n6. ACK Field (2 bits) : l’émetteur envoie un bit récessif ; tout récepteur valide force un bit dominant (ACK slot) pour confirmer la réception.\n7. EOF (End of Frame — 7 bits récessifs) + IFS (Interframe Space — 3 bits).\n\nBit-Stuffing :\nPour garantir suffisamment de fronts de resynchronisation d’horloge, l’émetteur insère automatiquement un bit de polarité opposée après 5 bits consécutifs identiques (du SOF jusqu’au CRC).",
          "keyPoints": [
            "Le bus CAN fonctionne en diffusion (broadcast) sans authentification native de l’émetteur.",
            "CAN 2.0A utilise un identifiant sur 11 bits (0x000 à 0x7FF) ; CAN 2.0B utilise 29 bits.",
            "Le bit ACK dominant prouve qu’au moins un autre nœud du bus a reçu la trame sans erreur de CRC."
          ]
        },
        {
          "id": "n1-can-3",
          "title": "Arbitrage non destructif CSMA/CR & Surface d’attaque DoS",
          "content": "Lorsque deux calculateurs commencent à émettre simultanément après un temps mort (bus idle), le protocole CSMA/CR (Carrier Sense Multiple Access / Collision Resolution) résout la collision bit par bit sans perte de temps ni destruction de la trame prioritaire.\n\nMécanisme d’arbitrage :\nChaque nœud écoute le bus pendant qu’il émet son ID (du bit de poids fort MSB au bit de poids faible LSB). Dès qu’un ECU émet un bit récessif (1) mais lit un bit dominant (0) imposé par un autre nœud, il perd immédiatement l’arbitrage, cesse d’émettre et passe en mode écoute.\nConséquence : plus la valeur numérique de l’ID est faible, plus la trame est prioritaire (ex. 0x010 Airbag gagne toujours face à 0x244 Compteur vitesse).\n\nImpact Cybersécurité :\nUn attaquant capable d’injecter en boucle l’identifiant 0x000 monopolise l’arbitrage en permanence et provoque un déni de service total (DoS) sur l’ensemble des calculateurs légitimes du bus.",
          "keyPoints": [
            "Plus l’identifiant CAN est petit (proche de 0x000), plus la trame est prioritaire lors de l’arbitrage.",
            "Le nœud gagnant ne subit aucune interruption ni retard lors d’une collision.",
            "L’inondation du bus avec des trames 0x000 bloque tous les autres ECU (attaque DoS par arbitrage)."
          ]
        },
        {
          "id": "n1-can-4",
          "title": "Gestion des fautes (TEC / REC), Bus-Off et protocole CAN-FD",
          "content": "Pour éviter qu’un ECU défaillant ne paralyse le réseau, chaque contrôleur CAN maintient deux compteurs internes d’erreurs : TEC (Transmit Error Counter) et REC (Receive Error Counter).\n\nMachine d’états de confinement des fautes :\n• Error Active (TEC < 128 et REC < 128) : état normal ; le nœud signale une erreur par un Error Flag actif (6 bits dominants).\n• Error Passive (TEC ≥ 128 ou REC ≥ 128) : le nœud est suspect ; il ne peut émettre qu’un Error Flag passif (6 bits récessifs) et attend un délai supplémentaire avant de réémettre.\n• Bus-Off (TEC > 255) : le contrôleur se déconnecte électriquement du bus. Des attaques ciblées (injection de bits dominants pendant l’émission d’un ECU victime) permettent de pousser artificiellement son TEC au-delà de 255 pour l’isoler du réseau.\n\nApports du CAN-FD (Flexible Data-Rate — ISO 11898-1:2015) :\n• Charge utile étendue de 8 octets jusqu’à 64 octets (indispensable pour transporter un MAC cryptographique SecOC ou des mises à jour firmware).\n• Bit FDF (FD Format) = 1 pour signaler une trame FD.\n• Bit BRS (Bit Rate Switch) = 1 pour basculer vers un débit élevé (2 à 8 Mbit/s) uniquement pendant la phase Data + CRC, tout en conservant 500 kbit/s pendant l’arbitrage.",
          "keyPoints": [
            "Un calculateur bascule en état Bus-Off (déconnexion du bus) dès que son compteur TEC dépasse 255.",
            "L’attaque Bus-Off consiste à provoquer des erreurs répétées sur les trames d’un ECU cible pour le mettre hors ligne.",
            "CAN-FD augmente la charge utile à 64 octets et accélère le débit de données grâce au bit BRS."
          ]
        }
      ],
      "quiz": {
        "passingScore": 70,
        "questions": [
          {
            "id": "n1-can-q1",
            "question": "Quelle valeur de résistance mesure-t-on à l’ohmmètre entre CAN_H et CAN_L sur un bus CAN High-Speed sain et hors tension ?",
            "options": [
              "0 Ω",
              "60 Ω",
              "120 Ω",
              "240 Ω"
            ],
            "correctOption": 1,
            "explanation": "Les deux résistances de terminaison de 120 Ω placées aux extrémités du bus sont en parallèle, donnant une résistance équivalente de 60 Ω."
          },
          {
            "id": "n1-can-q2",
            "question": "Deux ECU émettent au même instant les trames d’identifiants 0x188 et 0x095. Que se passe-t-il ?",
            "options": [
              "Les deux trames sont détruites et réémises après un délai aléatoire",
              "La trame 0x095 gagne l’arbitrage sans interruption tandis que 0x188 passe en écoute",
              "La trame 0x188 est prioritaire car sa valeur hexadécimale est plus grande",
              "Le contrôleur bascule immédiatement en Bus-Off"
            ],
            "correctOption": 1,
            "explanation": "En arbitrage CSMA/CR, le bit dominant (0) écrase le bit récessif (1) : l’identifiant le plus faible (0x095) remporte toujours le bus sans latence."
          },
          {
            "id": "n1-can-q3",
            "question": "À partir de quel seuil du compteur TEC (Transmit Error Counter) un contrôleur CAN entre-t-il en état Bus-Off ?",
            "options": [
              "TEC > 64",
              "TEC > 127",
              "TEC > 255",
              "TEC > 1024"
            ],
            "correctOption": 2,
            "explanation": "Lorsque TEC dépasse 255, le nœud est considéré comme défaillant et se déconnecte électriquement du bus (état Bus-Off)."
          },
          {
            "id": "n1-can-q4",
            "question": "Quel bit d’une trame CAN-FD active le changement vers un débit binaire plus élevé pour la charge utile ?",
            "options": [
              "RTR",
              "IDE",
              "BRS (Bit Rate Switch)",
              "SOF"
            ],
            "correctOption": 2,
            "explanation": "Le bit BRS (Bit Rate Switch) permet d’accélérer la transmission des données (jusqu’à 5–8 Mbit/s) après la phase d’arbitrage."
          },
          {
            "id": "n1-can-q5",
            "question": "Quelle est la taille maximale de la charge utile (Data Field) d’une trame CAN-FD ?",
            "options": [
              "8 octets",
              "16 octets",
              "32 octets",
              "64 octets"
            ],
            "correctOption": 3,
            "explanation": "CAN-FD étend la charge utile maximale de 8 octets (CAN 2.0) à 64 octets, facilitant l’ajout de signatures SecOC."
          }
        ]
      }
    },
    {
      "id": "n1-diagnostic",
      "level": 1,
      "levelLabel": "Niveau 1",
      "title": "OBD-II, Transport ISO-TP, UDS (ISO 14229) & DoIP",
      "description": "Architecture complète du diagnostic véhicule : brochage OBD-II, segmentation multi-trames ISO-TP, services UDS critiques (0x10, 0x22, 0x27, 0x34), codes NRC 0x7F et tunnel IP DoIP.",
      "estimatedMinutes": 80,
      "recommendedPrerequisites": [
        "n1-can-fondamentaux"
      ],
      "lessons": [
        {
          "id": "n1-diag-1",
          "title": "Prise OBD-II (SAE J1962 / J1979) et adressage physique vs fonctionnel",
          "content": "Le connecteur OBD-II 16 broches (SAE J1962) constitue l’interface physique réglementaire d’accès au diagnostic du véhicule :\n• Broche 6 : CAN High (CAN_H) | Broche 14 : CAN Low (CAN_L)\n• Broche 4 : Masse châssis | Broche 5 : Masse signal | Broche 16 : +12 V permanent batterie\n• Broches 3, 8, 11, 12, 13 : bus constructeurs secondaires ou lignes Ethernet DoIP (Activation / RX / TX).\n\nAdressage des requêtes diagnostiques :\n• Adressage fonctionnel (Broadcast — ID 0x7DF) : l’outil de diagnostic interroge simultanément tous les calculateurs compatibles (ex. requête 7DF#02010C0000000000 pour lire le régime moteur PID 0x0C).\n• Adressage physique (Point-à-point) : chaque ECU possède une paire dédiée Requête / Réponse, typiquement 0x7E0 → 0x7E8 pour le calculateur moteur (ECM) et 0x7E1 → 0x7E9 pour la boîte de vitesses (TCM).",
          "keyPoints": [
            "Les broches 6 (CAN_H) et 14 (CAN_L) de la prise OBD-II donnent accès au bus de diagnostic du véhicule.",
            "L’identifiant 0x7DF diffuse une requête fonctionnelle à tous les ECU ; 0x7E0 cible directement le calculateur moteur (réponse sur 0x7E8).",
            "Sur les véhicules récents, une passerelle centrale (CGW) filtre les requêtes entrant par la prise OBD-II."
          ]
        },
        {
          "id": "n1-diag-2",
          "title": "Protocole de transport ISO-TP (ISO 15765-2) : Single & Multi-Frame",
          "content": "Une trame CAN classique est limitée à 8 octets, alors que le diagnostic UDS nécessite d’échanger des blocs de plusieurs kilo-octets (lecture de numéro de série VIN sur 17 octets, certificats cryptographiques ou téléchargement de firmware). La couche de transport ISO-TP (ISO 15765-2) segmente et réassemble ces messages grâce au premier octet (PCI — Protocol Control Information) :\n\n• 0x0 (Single Frame — SF) : message tenant dans une seule trame (≤ 7 octets utiles). Exemple : 02 10 03 → longueur 2 octets, service 0x10 0x03.\n• 0x1 (First Frame — FF) : premier segment d’un message long, indique la taille totale sur 12 bits (jusqu’à 4095 octets). Exemple : 10 14 62 F1 90 57 44 42 → message de 20 octets (0x014).\n• 0x3 (Flow Control — FC) : envoyé par le récepteur pour autoriser la suite (30 00 0A → Continue To Send, BlockSize = 0, STmin = 10 ms).\n• 0x2 (Consecutive Frame — CF) : segments suivants numérotés de 0x21 à 0x2F en boucle.",
          "keyPoints": [
            "ISO-TP permet de transporter jusqu’à 4095 octets (et plus en CAN-FD) au-dessus d’un bus limité à 8 octets par trame.",
            "Le premier nibble du PCI distingue Single Frame (0), First Frame (1), Consecutive Frame (2) et Flow Control (3).",
            "Les outils isotpsend et isotprecv de can-utils automatisent la segmentation ISO-TP sous Linux."
          ]
        },
        {
          "id": "n1-diag-3",
          "title": "Diagnostic avancé UDS (ISO 14229-1), SecurityAccess (0x27) et NRC (0x7F)",
          "content": "Unified Diagnostic Services (UDS — ISO 14229-1) est le protocole standardisé utilisé en atelier et en usine pour reconfigurer, tester ou flasher un calculateur. Par convention, une réponse positive ajoute +0x40 à l’identifiant du service demandé (ex. requête 0x10 → réponse 0x50).\n\nServices UDS majeurs et enjeux sécurité :\n• 0x10 DiagnosticSessionControl : bascule entre Default Session (0x01), Programming Session (0x02 — mode bootloader/flash) et Extended Diagnostic Session (0x03).\n• 0x11 ECUReset : force le redémarrage matériel (0x01 HardReset) ou logiciel (0x03 SoftReset) du calculateur.\n• 0x22 / 0x2E Read / WriteDataByIdentifier : lit ou écrit une variable identifiée par un DID sur 2 octets (ex. 0xF190 = VIN, 0xF187 = référence pièce).\n• 0x31 RoutineControl : déclenche des routines internes (effacement mémoire Flash, test d’actionneurs).\n• 0x27 SecurityAccess : mécanisme challenge-response protégeant les fonctions sensibles :\n   1. L’outil demande une graine aléatoire : 02 27 01 → l’ECU répond 06 67 01 AA BB CC DD.\n   2. L’outil calcule la clé via un algorithme secret et l’envoie : 06 27 02 11 22 33 44 → réponse positive 02 67 02.\n   Failles fréquentes : graine constante (0x00000000), PRNG prévisible ou absence de temporisation après échecs.\n• 0x34 / 0x36 / 0x37 RequestDownload / TransferData / RequestTransferExit : séquence complète de téléversement d’un firmware.\n\nRéponses négatives NRC (0x7F <ServiceID> <NRC>) :\n• 0x11 : ServiceNotSupported | 0x12 : SubFunctionNotSupported\n• 0x22 : ConditionsNotCorrect (ex. véhicule en mouvement, vitesse > 0 km/h)\n• 0x33 : SecurityAccessDenied (authentification 0x27 requise)\n• 0x35 : InvalidKey | 0x36 : ExceededNumberOfAttempts | 0x37 : RequiredTimeDelayNotExpired",
          "keyPoints": [
            "Une réponse UDS positive ajoute +0x40 au code du service (0x27 → 0x67) ; une erreur renvoie 0x7F suivi du code NRC.",
            "Le service 0x27 SecurityAccess repose sur un échange Seed/Key : une graine statique ou prévisible permet de contourner l’authentification.",
            "Le flashage complet d’un ECU combine les sessions 0x10 02, le déverrouillage 0x27, l’effacement 0x31 et le transfert 0x34/0x36/0x37."
          ]
        },
        {
          "id": "n1-diag-4",
          "title": "Diagnostic sur IP : DoIP (ISO 13400)",
          "content": "Avec l’explosion de la taille des firmwares ADAS et Infotainment (plusieurs gigaoctets), le débit du bus CAN devient trop lent pour le flashage en usine ou en concession. Le protocole DoIP (Diagnostics over Internet Protocol — ISO 13400) transporte les requêtes UDS sur Ethernet / TCP-IP.\n\nFonctionnement de DoIP :\n1. Activation physique : l’outil applique une tension sur la broche d’activation Ethernet de la prise OBD-II pour réveiller le switch Ethernet de la passerelle.\n2. Découverte UDP (port 13400) : l’outil envoie un Vehicle Identification Request en broadcast UDP ; la passerelle répond avec son VIN, son adresse logique (Logical Address) et son EID.\n3. Session diagnostique TCP (port 13400) : l’outil ouvre une connexion TCP, envoie un Routing Activation Request (0x0005), puis encapsule directement des trames UDS (0x8001 Diagnostic Message) à 100 Mbit/s ou 1 Gbit/s.",
          "keyPoints": [
            "DoIP encapsule les messages UDS (ISO 14229) au-dessus d’UDP (découverte) et TCP (session diagnostique) sur le port 13400.",
            "Il permet de reprogrammer des calculateurs complexes beaucoup plus rapidement que via ISO-TP sur CAN.",
            "L’absence de TLS ou d’authentification mutuelle sur certaines implémentations DoIP expose l’interface diagnostique aux attaques réseau."
          ]
        }
      ],
      "quiz": {
        "passingScore": 70,
        "questions": [
          {
            "id": "n1-diag-q1",
            "question": "Que signifie la trame diagnostique reçue : 7E8#037F2735 ?",
            "options": [
              "Réponse positive au service SecurityAccess avec la clé 0x35",
              "Réponse négative (0x7F) au service SecurityAccess (0x27) indiquant une clé invalide (NRC 0x35 InvalidKey)",
              "Demande de redémarrage matériel de l’ECU",
              "Lecture réussie du numéro de série VIN"
            ],
            "correctOption": 1,
            "explanation": "0x7F annonce une réponse négative, 0x27 rappelle le service SecurityAccess et 0x35 correspond au code NRC InvalidKey."
          },
          {
            "id": "n1-diag-q2",
            "question": "Quel protocole segmente un message UDS de 64 octets pour le transporter sur un bus CAN 2.0 limité à 8 octets par trame ?",
            "options": [
              "ISO-TP (ISO 15765-2)",
              "FlexRay TDMA",
              "SOME/IP-SD",
              "LIN 2.2"
            ],
            "correctOption": 0,
            "explanation": "ISO-TP (ISO 15765-2) découpe les messages longs en First Frame (FF) et Consecutive Frames (CF) régulés par Flow Control (FC)."
          },
          {
            "id": "n1-diag-q3",
            "question": "Quel identifiant CAN est utilisé par défaut pour diffuser une requête diagnostique OBD-II fonctionnelle à tous les calculateurs ?",
            "options": [
              "0x000",
              "0x7DF",
              "0x7E8",
              "0x19B"
            ],
            "correctOption": 1,
            "explanation": "0x7DF est l’adresse fonctionnelle broadcast OBD-II ; les calculateurs répondent généralement sur 0x7E8 à 0x7EF."
          },
          {
            "id": "n1-diag-q4",
            "question": "Sur quel port TCP/UDP fonctionne le protocole DoIP (ISO 13400) ?",
            "options": [
              "Port 443",
              "Port 1883",
              "Port 13400",
              "Port 30490"
            ],
            "correctOption": 2,
            "explanation": "DoIP utilise le port standardisé 13400 en UDP pour l’identification du véhicule et en TCP pour le routage des messages UDS."
          },
          {
            "id": "n1-diag-q5",
            "question": "Quel service UDS permet de demander une graine (Seed) puis d’envoyer une clé (Key) pour déverrouiller les opérations privilégiées d’un ECU ?",
            "options": [
              "0x10 DiagnosticSessionControl",
              "0x22 ReadDataByIdentifier",
              "0x27 SecurityAccess",
              "0x3E TesterPresent"
            ],
            "correctOption": 2,
            "explanation": "Le service 0x27 (SecurityAccess) implémente le mécanisme challenge-response Seed/Key."
          }
        ]
      }
    },
    {
      "id": "n1-lin-flexray-ethernet",
      "level": 1,
      "levelLabel": "Niveau 1",
      "title": "Bus LIN, FlexRay & Automotive Ethernet (100BASE-T1 / SOME/IP)",
      "description": "Panorama des bus complémentaires au CAN : sous-réseaux capteurs/actionneurs LIN, bus déterministe FlexRay et architectures orientées services Automotive Ethernet & SOME/IP.",
      "estimatedMinutes": 70,
      "recommendedPrerequisites": [
        "n1-can-fondamentaux"
      ],
      "lessons": [
        {
          "id": "n1-bus-1",
          "title": "Bus LIN (ISO 17987) : architecture Maître/Esclave et structure de trame",
          "content": "Le bus LIN (Local Interconnect Network — ISO 17987) est un bus série monofilaire économique (jusqu’à 20 kbit/s, niveaux 0 V / 12 V) utilisé pour les sous-réseaux de carrosserie et de confort (rétroviseurs, capteurs de pluie, lève-vitres, commandes au volant, modules de sièges).\n\nArchitecture déterministe Maître / Esclaves :\nUn nœud Maître (souvent le BCM relié par ailleurs au bus CAN) pilote l’ordonnancement temporel (Schedule Table) et interroge jusqu’à 15 nœuds Esclaves.\n\nStructure d’une trame LIN :\n1. Header (émis uniquement par le Maître) :\n   • Sync Break (au moins 13 bits dominants) + Sync Delimiter.\n   • Sync Field (octet 0x55 = 0b01010101) permettant aux esclaves peu coûteux (sans quartz) de calibrer leur horloge.\n   • PID (Protected Identifier — 8 bits) : 6 bits d’identifiant (0 à 63) + 2 bits de parité P0 et P1.\n2. Response (émise par l’Esclave désigné ou par le Maître) : 1 à 8 octets de données + 1 octet Checksum (classique sur les données ou amélioré incluant le PID).\n\nSurface d’attaque :\nLIN ne dispose d’aucun chiffrement ni authentification. Un dispositif connecté sur le fil LIN d’un rétroviseur ou d’un capteur extérieur peut injecter des réponses forgées ou usurper le maître.",
          "keyPoints": [
            "LIN est un bus monofilaire 12 V (≤ 20 kbit/s) piloté par une table d’ordonnancement d’un nœud Maître.",
            "L’octet de synchronisation vaut toujours 0x55 et le PID encode l’ID sur 6 bits protégé par 2 bits de parité P0/P1.",
            "Les nœuds LIN situés à l’extérieur de l’habitacle (rétroviseurs, capteurs pare-chocs) constituent un point d’accès physique au BCM."
          ]
        },
        {
          "id": "n1-bus-2",
          "title": "Bus FlexRay : déterminisme TDMA et redondance double canal",
          "content": "Développé pour les systèmes critiques à haute cadence (suspension active, direction steer-by-wire, freinage électromécanique, châssis haut de gamme), FlexRay offre un débit de 10 Mbit/s par canal sur deux canaux indépendants (Channel A et Channel B) pour la tolérance aux pannes.\n\nCycle de communication TDMA (Time Division Multiple Access) :\nContrairement au CAN événementiel, FlexRay découpe le temps en cycles périodiques fixes divisés en :\n• Segment Statique (TDMA) : chaque ECU dispose d’un créneau temporel (Slot) strictement réservé, garantissant une latence maximale bornée et zéro collision.\n• Segment Dynamique (FTDMA) : permet l’envoi de trames événementielles selon une priorité par minislots.\n• Symbol Window et Network Idle Time (NIT) : synchronisation globale des horloges distribuées.",
          "keyPoints": [
            "FlexRay atteint 10 Mbit/s sur deux canaux redondants (A et B) pour les applications critiques ASIL-D.",
            "Le segment statique TDMA garantit un déterminisme temporel absolu sans arbitrage par collision.",
            "La modification ou l’injection sur un bus FlexRay exige une synchronisation précise avec l’horloge globale du cycle."
          ]
        },
        {
          "id": "n1-bus-3",
          "title": "Automotive Ethernet (100BASE-T1 / 1000BASE-T1) et VLAN",
          "content": "L’Ethernet informatique standard (100BASE-TX) nécessite 2 ou 4 paires torsadées blindées trop lourdes et coûteuses pour l’automobile. L’IEEE a normalisé l’Automotive Ethernet :\n• 100BASE-T1 (IEEE 802.3bw / BroadR-Reach) : 100 Mbit/s en full-duplex sur une seule paire torsadée non blindée (UTP) grâce à une annulation d’écho et un codage PAM3.\n• 1000BASE-T1 (IEEE 802.3bp) et Multi-Gig (2.5G/5G/10GBASE-T1) : backbone central pour caméras haute définition, LiDAR et calculateurs centraux.\n\nSécurité réseau Ethernet embarqué :\n• Switchs managés embarqués : segmentation par VLAN (IEEE 802.1Q) séparant les flux Infotainment, ADAS et Diagnostic DoIP.\n• TSN (Time-Sensitive Networking — IEEE 802.1AS/Qbv) : synchronisation temporelle sub-microseconde et ordonnancement déterministe sur Ethernet.\n• MACsec (IEEE 802.1AE) : chiffrement et authentification trame par trame au niveau couche 2 entre switchs et ECU.",
          "keyPoints": [
            "100BASE-T1 transmet 100 Mbit/s full-duplex sur une seule paire torsadée non blindée.",
            "Les switchs Ethernet automobiles utilisent des VLAN (802.1Q) et MACsec (802.1AE) pour isoler et authentifier les flux.",
            "Le protocole TSN apporte le déterminisme temps réel nécessaire aux systèmes ADAS sur Ethernet."
          ]
        },
        {
          "id": "n1-bus-4",
          "title": "Architecture orientée services : protocole SOME/IP et SOME/IP-SD",
          "content": "Sur Automotive Ethernet, les calculateurs n’échangent plus uniquement des signaux bruts statiques comme sur CAN, mais des services dynamiques via le middleware SOME/IP (Scalable service-Oriented MiddlewarE over IP — AUTOSAR).\n\nMécanismes clés de SOME/IP :\n• Communication RPC & Pub/Sub : un client appelle une méthode distante (Request/Response) ou s’abonne à un groupe d’événements (Eventgroup, ex. flux de détection d’obstacles d’une caméra).\n• SOME/IP-SD (Service Discovery — port UDP 30490) : permet aux ECU d’annoncer dynamiquement les services disponibles (OfferService) et de souscrire aux flux (SubscribeEventgroup).\n\nRisques cyber sur SOME/IP :\nSans authentification (TLS/DTLS ou filtre applicatif sur le switch), un nœud compromis peut diffuser de faux messages OfferService (usurpation de fournisseur de service) ou souscrire de manière non autorisée à des flux capteurs sensibles.",
          "keyPoints": [
            "SOME/IP remplace la diffusion statique de signaux par un modèle orienté services (méthodes RPC et abonnements à des événements).",
            "SOME/IP-SD utilise par défaut le port UDP 30490 pour la découverte et la souscription dynamique aux services.",
            "L’usurpation d’annonces OfferService permet à un attaquant de détourner ou d’injecter des données entre calculateurs Ethernet."
          ]
        }
      ],
      "quiz": {
        "passingScore": 70,
        "questions": [
          {
            "id": "n1-bus-q1",
            "question": "Quelle est la valeur hexadécimale fixe de l’octet de synchronisation (Sync Field) dans l’en-tête d’une trame LIN ?",
            "options": [
              "0x00",
              "0x55",
              "0x7F",
              "0xFF"
            ],
            "correctOption": 1,
            "explanation": "L’octet 0x55 (01010101 en binaire) offre 8 transitions régulières permettant aux nœuds esclaves sans quartz d’ajuster leur débit."
          },
          {
            "id": "n1-bus-q2",
            "question": "Quelle caractéristique distingue la couche physique Automotive Ethernet 100BASE-T1 de l’Ethernet bureautique 100BASE-TX ?",
            "options": [
              "Il fonctionne sur fibre optique uniquement",
              "Il transmet 100 Mbit/s full-duplex sur une seule paire torsadée non blindée",
              "Il est limité à 20 kbit/s sur un seul fil",
              "Il n’utilise ni adresse MAC ni trame Ethernet"
            ],
            "correctOption": 1,
            "explanation": "100BASE-T1 (IEEE 802.3bw) réduit le poids et le coût du câblage en utilisant une seule paire torsadée non blindée en full-duplex."
          },
          {
            "id": "n1-bus-q3",
            "question": "Quel protocole de couche 2 permet de chiffrer et authentifier point-à-point les liaisons Automotive Ethernet ?",
            "options": [
              "MACsec (IEEE 802.1AE)",
              "ISO-TP (ISO 15765-2)",
              "SAE J1979",
              "LIN Checksum"
            ],
            "correctOption": 0,
            "explanation": "MACsec assure l’intégrité, l’authenticité et la confidentialité des trames Ethernet directement au niveau de la couche liaison."
          },
          {
            "id": "n1-bus-q4",
            "question": "Quel port UDP est utilisé par défaut par SOME/IP-SD pour annoncer et découvrir les services sur le réseau véhicule ?",
            "options": [
              "UDP 53",
              "UDP 13400",
              "UDP 30490",
              "UDP 8080"
            ],
            "correctOption": 2,
            "explanation": "SOME/IP Service Discovery (SOME/IP-SD) opère sur le port UDP 30490 pour gérer les messages OfferService et SubscribeEventgroup."
          },
          {
            "id": "n1-bus-q5",
            "question": "Comment le bus FlexRay garantit-il l’absence de collision pour les commandes critiques de châssis ?",
            "options": [
              "Par arbitrage destructif CSMA/CD",
              "Par allocation de créneaux temporels fixes (TDMA) dans le segment statique",
              "Par chiffrement RSA sur chaque octet",
              "Par limitation de tous les messages à 1 octet"
            ],
            "correctOption": 1,
            "explanation": "Le segment statique de FlexRay attribue un slot TDMA fixe à chaque nœud, éliminant tout risque de collision sur les signaux critiques."
          }
        ]
      }
    },
    {
      "id": "n1-gateway-segmentation",
      "level": 1,
      "levelLabel": "Niveau 1",
      "title": "Passerelle Centrale (CGW), Segmentation & Surfaces d'Attaque",
      "description": "Architecture de défense en profondeur réseau : cloisonnement des domaines par la passerelle centrale, règles de routage/filtrage inter-bus et analyse des scénarios de rebond.",
      "estimatedMinutes": 65,
      "recommendedPrerequisites": [
        "n1-diagnostic",
        "n1-lin-flexray-ethernet"
      ],
      "lessons": [
        {
          "id": "n1-gw-1",
          "title": "Rôle de la Passerelle Centrale (Central Gateway — CGW) comme pare-feu embarqué",
          "content": "Dans une architecture véhicule moderne, aucun bus critique (Powertrain, Châssis, ADAS) ne doit être relié directement aux interfaces exposées vers l’extérieur (prise OBD-II, unité télématique TCU, système d’infotainment IVI). La Passerelle Centrale (CGW) assure le routage sécurisé entre tous les réseaux hétérogènes :\n\n  [OBD-II] ──┐                                  ┌──> [CAN Powertrain (ECM, BMS)]\n  [TCU 5G] ──┼──> [ PASSERELLE CENTRALE (CGW) ] ┼──> [CAN Châssis (ABS, EPS)]\n  [IVI BT] ──┘      (Filtrage, Auth, IDS)       └──> [Ethernet ADAS / Zone]\n\nFonctions de sécurité de la CGW :\n• Isolation physique des contrôleurs : chaque branche réseau possède son propre contrôleur CAN/Ethernet isolé matériellement.\n• Routage sélectif par liste blanche (Allowlist) : seuls les identifiants CAN, VLAN ou services SOME/IP explicitement autorisés dans la matrice de communication peuvent traverser la passerelle.\n• Protection diagnostique (Diagnostic Firewall) : blocage des services UDS sensibles (0x27, 0x2E, 0x31, 0x34) provenant de l’IVI ou du TCU, et déverrouillage conditionnel côté OBD-II.",
          "keyPoints": [
            "La passerelle centrale (CGW) agit comme le pare-feu et le routeur inter-domaines du véhicule.",
            "Une table de routage en liste blanche (allowlist) bloque par défaut tout identifiant CAN ou service non prévu entre domaines.",
            "Le pare-feu diagnostique empêche un système multimédia compromis d’envoyer des commandes UDS vers le moteur ou les freins."
          ]
        },
        {
          "id": "n1-gw-2",
          "title": "Mécanismes de filtrage : Allowlist, Rate-Limiting et Sanity Check",
          "content": "Pour contrer les tentatives d’injection ou de déni de service depuis un domaine compromis, une passerelle durcie applique trois niveaux de contrôle :\n\n1. Filtrage par direction et ID (Static Allowlist) : si l’IVI est autorisé à envoyer uniquement l’ID 0x3A2 (réglage mode conduite) vers le bus Powertrain, toute trame 0x244 ou 0x7E0 émise depuis l’IVI est immédiatement rejetée.\n2. Limitation de débit (Rate-Limiting / Token Bucket) : si un ECU cyclique émet normalement toutes les 20 ms (50 trames/s) et qu’un attaquant tente un rejeu massif à 1000 trames/s, la passerelle limite le relais au débit nominal.\n3. Validation sémantique (Plausibility / Sanity Check) : contrôle de la longueur DLC attendue, vérification de plages physiques cohérentes et rejet de commandes incompatibles avec l’état du véhicule (ex. interdiction de basculer en session de programmation UDS 0x10 02 si la vitesse véhicule est non nulle).",
          "keyPoints": [
            "Le filtrage directionnel empêche un domaine périphérique d’usurper les IDs réservés aux calculateurs critiques.",
            "Le rate-limiting neutralise les attaques par rejeu haute fréquence et protège les bus contre la saturation.",
            "Les contrôles de plausibilité bloquent les actions dangereuses lorsque le véhicule roule (vitesse > 0 km/h)."
          ]
        },
        {
          "id": "n1-gw-3",
          "title": "Chaîne d’attaque bout-en-bout : du vecteur distant au pivot bus critique",
          "content": "Les attaques réelles documentées sur des véhicules connectés suivent presque toujours une progression en plusieurs étapes (Kill Chain automobile) :\n\n• Étape 1 — Accès initial externe : exploitation d’une vulnérabilité sur une interface sans fil (modem cellulaire 4G/5G du TCU, Wi-Fi/Bluetooth de l’IVI, serveur backend OTA) ou accès physique (prise OBD-II, capteur extérieur LIN).\n• Étape 2 — Élévation de privilèges sur le processeur applicatif : obtention d’un shell root sur le SoC Linux/Android de l’IVI ou du TCU.\n• Étape 3 — Pivot vers le microcontrôleur véhicule (VUC) : sur un boîtier hybride (SoC Linux + MCU temps réel reliés par SPI/UART), l’attaquant reflashe ou commande le MCU interne qui dispose d’un accès direct au transceiver CAN.\n• Étape 4 — Traversée de la passerelle & impact physique : en l’absence de segmentation ou d’authentification SecOC, injection de trames CAN ou UDS vers les domaines Châssis / Powertrain.",
          "keyPoints": [
            "Un attaquant distant compromet d’abord un composant connecté (TCU/IVI) avant de pivoter vers les bus temps réel.",
            "La liaison interne SPI/UART entre le SoC multimédia et le MCU CAN est un point de pivot critique à sécuriser.",
            "La défense en profondeur combine durcissement logiciel, passerelle filtrante, authentification SecOC et détection IDS."
          ]
        },
        {
          "id": "n1-gw-4",
          "title": "Architecture de référence d’un banc de validation SIL/HIL",
          "content": "Pour tester de manière reproductible les règles de filtrage d’une passerelle et la résilience d’un calculateur sans risquer d’endommager un véhicule réel, les équipes R&D construisent des bancs SIL (Software-in-the-Loop) et HIL (Hardware-in-the-Loop) :\n\n• Bus virtuel isolé (SocketCAN vcan0 / vcan1) : modélisation de deux domaines séparés reliés par un nœud passerelle Python/C.\n• Émulation déterministe d’ECU (Antmicro Renode + Zephyr RTOS sur STM32) : exécution du vrai binaire firmware ARM avec contrôleur CAN bxCAN, timers et Watchdog IWDG.\n• Injection de fautes & scénarios cyber : mesure de la latence de détection IDS, vérification de la tenue du Watchdog face à un flood CAN et validation du rejet des trames non autorisées.",
          "keyPoints": [
            "Les bancs SIL/HIL permettent d’exécuter de vrais firmwares ARM (ex. STM32 sous Zephyr RTOS) connectés à SocketCAN.",
            "La séparation en plusieurs interfaces vcan0 / vcan1 permet de valider expérimentalement les règles d’une passerelle CGW.",
            "La validation cyber-physique mesure simultanément le blocage de l’attaque et le respect des contraintes temps réel."
          ]
        }
      ],
      "quiz": {
        "passingScore": 70,
        "questions": [
          {
            "id": "n1-gw-q1",
            "question": "Quel principe de filtrage doit appliquer une passerelle centrale (CGW) entre l’Infotainment (IVI) et le bus Powertrain ?",
            "options": [
              "Autoriser toutes les trames par défaut et bloquer uniquement l’ID 0x000",
              "Appliquer une liste blanche (allowlist) stricte n’autorisant que les IDs et directions prévus par la matrice véhicule",
              "Relayer automatiquement toutes les requêtes UDS 0x27 et 0x34",
              "Désactiver le contrôle de CRC pour accélérer le routage"
            ],
            "correctOption": 1,
            "explanation": "Une passerelle sécurisée repose sur une liste blanche stricte (default-deny) ne laissant passer que les flux explicitement spécifiés."
          },
          {
            "id": "n1-gw-q2",
            "question": "Comment un attaquant qui a obtenu un accès root sur le SoC Linux d’un système d’infotainment atteint-il généralement le bus CAN ?",
            "options": [
              "En modifiant la résistance de terminaison de 120 Ω",
              "En pivotant via le bus interne (SPI/UART) vers le microcontrôleur temps réel (MCU) relié au transceiver CAN",
              "En changeant la couleur de l’écran tactile",
              "En débranchant la batterie 12 V"
            ],
            "correctOption": 1,
            "explanation": "Le SoC multimédia n’est pas relié directement aux broches CAN_H/L ; il passe par un MCU compagnon (VUC) via SPI ou UART."
          },
          {
            "id": "n1-gw-q3",
            "question": "À quoi sert le mécanisme de Rate-Limiting sur une passerelle automobile ?",
            "options": [
              "À augmenter la vitesse maximale du véhicule",
              "À plafonner la fréquence de relais d’un identifiant CAN pour bloquer les attaques par rejeu massif ou flood",
              "À supprimer les bits de parité du bus LIN",
              "À forcer tous les ECU en état Bus-Off"
            ],
            "correctOption": 1,
            "explanation": "Le rate-limiting empêche qu’un flux anormalement rapide saturant un domaine périphérique ne se propage vers les bus critiques."
          },
          {
            "id": "n1-gw-q4",
            "question": "Quelle vérification sémantique (Sanity Check) une passerelle doit-elle imposer avant de relayer une requête de programmation UDS (0x10 02) ?",
            "options": [
              "Vérifier que la vitesse du véhicule est nulle (0 km/h) et que les conditions de sécurité sont réunies",
              "Vérifier que les essuie-glaces sont activés",
              "Vérifier que le Bluetooth est appairé",
              "Vérifier que le compteur TEC est supérieur à 255"
            ],
            "correctOption": 0,
            "explanation": "Le passage en session de programmation (flashage) ne doit jamais être autorisé lorsque le véhicule est en mouvement."
          },
          {
            "id": "n1-gw-q5",
            "question": "Quel avantage offre l’association d’Antmicro Renode, Zephyr RTOS et SocketCAN dans un banc de validation ?",
            "options": [
              "Remplacer définitivement les normes ISO/SAE 21434",
              "Exécuter le vrai binaire firmware ARM et tester les scénarios d’attaque réseau de manière déterministe et reproductible",
              "Éviter d’écrire du code C ou Python",
              "Convertir un bus LIN en fibre optique"
            ],
            "correctOption": 1,
            "explanation": "Cette architecture desk-HIL/SIL permet de co-simuler le firmware embarqué réel (registre par registre) et le trafic réseau SocketCAN."
          }
        ]
      }
    }
  ]
},
  {
  "id": "niveau-2",
  "level": 2,
  "label": "Gouvernance & TARA",
  "title": "Normes, Réglementations WP.29 & Analyse de Risques TARA",
  "description": "Ingénierie de la cybersécurité automobile selon ISO/SAE 21434 et ISO 26262, conformité d’homologation UNECE R155/R156, méthodologie complète TARA (Clause 15) et opérations VSOC / Cybersecurity Case.",
  "modules": [
    {
      "id": "n2-normes",
      "level": 2,
      "levelLabel": "Niveau 2",
      "title": "ISO/SAE 21434 & ISO 26262 : Cybersécurité et Sûreté Fonctionnelle",
      "description": "Cycle de vie en V de la cybersécurité automobile (ISO/SAE 21434), niveaux d’assurance CAL 1–4, couplage avec l’ISO 26262 (ASIL A–D) et accords fournisseurs DIA.",
      "estimatedMinutes": 70,
      "recommendedPrerequisites": [
        "n1-architecture-ee"
      ],
      "lessons": [
        {
          "id": "n2-normes-1",
          "title": "Structure de l’ISO/SAE 21434 et cycle de vie en V du véhicule",
          "content": "Publiée conjointement par l’ISO et la SAE, la norme ISO/SAE 21434 (Road Vehicles — Cybersecurity Engineering) définit les exigences d’ingénierie de la cybersécurité sur l’ensemble du cycle de vie d’un véhicule : concept, développement produit, production, exploitation/maintenance et mise au rebut (Decommissioning).\n\nArchitecture normative :\n• Clauses 5 à 7 — Gouvernance & Gestion continue : politique cybersécurité d’entreprise, culture sécurité, gestion des compétences, audits indépendants et gestion distribuée avec les fournisseurs.\n• Clause 8 — Surveillance continue : veille sur les vulnérabilités (CVE), déclencheurs d’analyse d’impact et gestion des incidents terrain.\n• Clauses 9 à 11 — Développement produit : définition de l’item, objectifs de sécurité (Cybersecurity Goals), spécifications architecturales, implémentation et tests de vérification/validation (fuzzing, pentest).\n• Clause 15 — Méthodologie TARA : processus standardisé d’identification des menaces et d’évaluation des risques.",
          "keyPoints": [
            "L’ISO/SAE 21434 couvre l’intégralité du cycle de vie : conception, fabrication, exploitation connectée et fin de vie.",
            "Elle exige des preuves d’ingénierie vérifiables (Work Products) à chaque phase du cycle en V."
          ]
        },
        {
          "id": "n2-normes-2",
          "title": "Niveaux d’assurance cybersécurité : CAL 1 à CAL 4",
          "content": "À l’instar des niveaux ASIL en sûreté de fonctionnement, l’annexe informative de l’ISO/SAE 21434 introduit les CAL (Cybersecurity Assurance Levels — CAL 1 à CAL 4) pour proportionner la rigueur des activités d’ingénierie et de test à la criticité du système :\n\n• CAL 1 : composants à faible exposition ou impact limité (ex. éclairage d’ambiance interne).\n• CAL 2 : fonctions périphériques connectées avec impact opérationnel modéré.\n• CAL 3 : calculateurs critiques reliés aux bus principaux (ex. BCM, passerelle centrale CGW).\n• CAL 4 : systèmes critiques à fort impact safety ou exposition distante directe (ex. unité télématique TCU 5G, calculateur de freinage/direction autonome).\n\nImpact sur la validation : un composant classé CAL 4 impose une revue de code indépendante, des tests de pénétration approfondis (boîte blanche) et une vérification formelle des mécanismes cryptographiques.",
          "keyPoints": [
            "Les niveaux CAL 1 à CAL 4 calibrent l’intensité des revues de conception et des tests d’intrusion.",
            "Les calculateurs exposés à distance ou pilotant des fonctions critiques relèvent des niveaux CAL 3 ou CAL 4."
          ]
        },
        {
          "id": "n2-normes-3",
          "title": "Co-ingénierie Safety & Security : ISO 26262 (ASIL) vs ISO/SAE 21434",
          "content": "Un véhicule autonome ou électrifié doit concilier deux exigences parfois antagonistes : la sûreté de fonctionnement (ISO 26262 — prévention des pannes aléatoires ou systématiques) et la cybersécurité (ISO/SAE 21434 — protection contre les actes malveillants).\n\nRègles d’arbitrage Safety-Security :\n• Propagation Safety → Security : une attaque cyber (ex. spoofing de couple sur le bus CAN) peut déclencher un événement redouté ASIL-D (braquage intempestif).\n• Contrainte Security → Safety : un mécanisme de défense ne doit jamais bloquer une fonction critique en temps réel. Par exemple, un pare-feu ou un module SecOC ne doit pas provoquer l’arrêt brutal du moteur sur autoroute ; il doit basculer vers un mode dégradé sûr (Fail-Safe / Fail-Operational).",
          "keyPoints": [
            "L’ISO 26262 traite les défaillances accidentelles (ASIL A–D) ; l’ISO/SAE 21434 traite les menaces intentionnelles.",
            "Une contre-mesure cyber doit respecter les budgets de latence temps réel et privilégier un mode dégradé sûr (Fail-Operational)."
          ]
        },
        {
          "id": "n2-normes-4",
          "title": "Chaîne d’approvisionnement et accord DIA (Cybersecurity Interface Agreement)",
          "content": "Un constructeur (OEM) intègre des dizaines de calculateurs conçus par des équipementiers Tier-1 et Tier-2. La Clause 7 de l’ISO/SAE 21434 impose la signature d’un DIA (Cybersecurity Interface Agreement) avant tout développement.\n\nContenu obligatoire d’un DIA :\n• Répartition des responsabilités : qui réalise la TARA niveau véhicule vs niveau composant, qui fournit les clés PKI pour le Secure Boot.\n• Livrables attendus (Work Products) : rapports de tests de fuzzing, nomenclature logicielle SBOM (Software Bill of Materials) et preuves de verrouillage JTAG.\n• Gestion post-production : délais contractuels de notification et de livraison d’un correctif en cas de faille découverte après la mise en circulation.",
          "keyPoints": [
            "Le DIA formalise contractuellement le partage des responsabilités cyber entre le constructeur (OEM) et ses sous-traitants.",
            "La fourniture d’une SBOM (Software Bill of Materials) permet de tracer les bibliothèques tierces vulnérables dans chaque ECU."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-normes-q1",
            "question": "Quel est le périmètre couvert par la norme internationale ISO/SAE 21434 ?",
            "options": [
              "Uniquement les tests de crash mécanique en laboratoire",
              "L’ingénierie de la cybersécurité sur tout le cycle de vie du véhicule (concept, développement, production, exploitation et fin de vie)",
              "Uniquement le chiffrement des communications Wi-Fi dans les concessions",
              "La certification électrique des bornes de recharge publiques"
            ],
            "correctOption": 1,
            "explanation": "L’ISO/SAE 21434 encadre les processus d’ingénierie cybersécurité depuis la phase conceptuelle jusqu’au déclassement du véhicule."
          },
          {
            "id": "n2-normes-q2",
            "question": "À quoi servent les niveaux CAL (Cybersecurity Assurance Levels 1 à 4) dans l’ISO/SAE 21434 ?",
            "options": [
              "À mesurer la capacité énergétique de la batterie haute tension",
              "À proportionner la rigueur des activités d’ingénierie et des tests de sécurité à la criticité du système",
              "À classer les véhicules selon leurs émissions de CO2",
              "À définir le débit maximal du bus LIN"
            ],
            "correctOption": 1,
            "explanation": "Plus le niveau CAL (de 1 à 4) est élevé, plus les exigences de revue indépendante et de tests d’intrusion sont strictes."
          },
          {
            "id": "n2-normes-q3",
            "question": "Lorsqu’un mécanisme de sécurité détecte une anomalie sur un calculateur critique ASIL-D (ISO 26262), quel comportement doit être privilégié ?",
            "options": [
              "Couper immédiatement toute alimentation électrique du véhicule à haute vitesse",
              "Basculer vers un état sûr ou un mode dégradé maîtrisé (Fail-Safe / Fail-Operational) respectant les contraintes temps réel",
              "Désactiver définitivement les freins ABS",
              "Effacer la mémoire Flash du bootloader"
            ],
            "correctOption": 1,
            "explanation": "La cybersécurité ne doit jamais compromettre la sûreté fonctionnelle (ISO 26262) : le système doit préserver la contrôlabilité du véhicule."
          },
          {
            "id": "n2-normes-q4",
            "question": "Quel document contractuel répartit formellement les responsabilités cybersécurité entre un constructeur (OEM) et son fournisseur Tier-1 ?",
            "options": [
              "Le certificat WLTP",
              "Le DIA (Cybersecurity Interface Agreement)",
              "La fiche de diagnostic OBD-II",
              "Le protocole ISO-TP"
            ],
            "correctOption": 1,
            "explanation": "Le DIA (Clause 7 de l’ISO/SAE 21434) définit les responsabilités, livrables et règles de gestion des vulnérabilités entre OEM et fournisseur."
          },
          {
            "id": "n2-normes-q5",
            "question": "Pourquoi la fourniture d’une SBOM (Software Bill of Materials) est-elle exigée auprès des fournisseurs d’ECU ?",
            "options": [
              "Pour connaître le poids exact du faisceau de câbles",
              "Pour identifier rapidement si un calculateur embarque une bibliothèque logicielle tierce affectée par une nouvelle CVE",
              "Pour augmenter la fréquence d’horloge du processeur ARM",
              "Pour remplacer le module HSM"
            ],
            "correctOption": 1,
            "explanation": "La SBOM recense tous les composants logiciels et dépendances open-source intégrés dans le firmware afin d’accélérer la veille CVE."
          }
        ]
      }
    },
    {
      "id": "n2-unece",
      "level": 2,
      "levelLabel": "Niveau 2",
      "title": "Réglementations UNECE R155, R156 & Homologation WP.29",
      "description": "Exigences réglementaires obligatoires pour la mise sur le marché : système CSMS et Annexe 5 (UNECE R155), gestion des mises à jour OTA SUMS et identifiant RXSWIN (UNECE R156).",
      "estimatedMinutes": 65,
      "recommendedPrerequisites": [
        "n2-normes"
      ],
      "lessons": [
        {
          "id": "n2-unece-1",
          "title": "UNECE R155 : CSMS (Cybersecurity Management System) et certificat CSCC",
          "content": "Adopté par le Forum mondial WP.29 des Nations Unies, le règlement UNECE R155 conditionne l’homologation (Type-Approval) de tout nouveau type de véhicule dans l’Union Européenne, au Japon, en Corée du Sud et dans de nombreux autres pays.\n\nDouble obligation pour le constructeur :\n1. Certification organisationnelle (CSMS — Certificate of Compliance) : démontrer auprès de l’autorité d’homologation (UTAC, KBA, RDW) que l’entreprise dispose de processus permanents d’analyse de risques, de tests, de veille sur les menaces et de réponse aux incidents.\n2. Homologation par type de véhicule (Vehicle Type Approval) : prouver que l’architecture spécifique du véhicule homologué intègre les mesures d’atténuation face aux menaces listées dans l’Annexe 5 du règlement.",
          "keyPoints": [
            "Sans certificat CSMS valide (UNECE R155), un constructeur ne peut plus homologuer ni commercialiser un véhicule neuf.",
            "Le CSMS est audité périodiquement et impose une surveillance continue des véhicules tout au long de leur durée de vie."
          ]
        },
        {
          "id": "n2-unece-2",
          "title": "Annexe 5 de l’UNECE R155 : catalogue des 7 catégories de menaces",
          "content": "L’Annexe 5 du règlement UNECE R155 impose aux constructeurs de démontrer que leur véhicule est protégé contre 7 grandes familles de menaces :\n1. Serveurs backend associés au véhicule (cloud constructeur, API mobile, serveurs OTA).\n2. Canaux de communication sans fil du véhicule (4G/5G, Wi-Fi, Bluetooth, GPS/GNSS, clés sans contact RKE/UWB).\n3. Procédures de mise à jour logicielle (flashage atelier ou OTA).\n4. Actions humaines non intentionnelles (erreurs de configuration, fuites d’identifiants internes).\n5. Connectivité externe et connexions physiques (prise OBD-II, ports USB, capteurs externes).\n6. Données et code du véhicule (extraction de firmware, altération de paramètres d’étalonnage, fuite de données personnelles).\n7. Vulnérabilités potentielles liées au manque de segmentation réseau ou à l’absence d’authentification interne.",
          "keyPoints": [
            "L’Annexe 5 de l’UNECE R155 fournit la grille d’audit officielle vérifiée lors de l’homologation d’un véhicule.",
            "Elle couvre aussi bien le véhicule physique (OBD-II, sans-fil, ECU) que l’infrastructure cloud backend du constructeur."
          ]
        },
        {
          "id": "n2-unece-3",
          "title": "UNECE R156 : SUMS (Software Update Management System) & RXSWIN",
          "content": "Le règlement UNECE R156 encadre l’ensemble des mises à jour logicielles (en atelier ou à distance Over-The-Air — OTA) afin qu’une mise à jour ne dégrade ni la sécurité routière ni la cybersécurité.\n\nExigences clés du SUMS :\n• RXSWIN (Regulation X Software Identification Number) : identifiant unique stocké dans le véhicule permettant aux autorités de contrôle technique ou d’homologation de lire via diagnostic l’état exact des versions logicielles homologuées.\n• Authenticité & Intégrité des paquets OTA : vérification cryptographique (signature numérique) avant toute installation, et mécanisme de retour arrière sécurisé (Rollback) en cas d’échec.\n• Conditions d’exécution sûres : si une mise à jour affecte la conduite (ex. freinage ou direction), le véhicule doit être immobilisé et le conducteur informé.",
          "keyPoints": [
            "Le RXSWIN identifie de manière univoque la configuration logicielle homologuée d’un véhicule.",
            "L’UNECE R156 exige la vérification de l’intégrité cryptographique des mises à jour OTA et l’immobilisation du véhicule pour les flashages critiques."
          ]
        },
        {
          "id": "n2-unece-4",
          "title": "Lien opérationnel entre ISO/SAE 21434 et règlements UNECE R155 / R156",
          "content": "Les règlements UNECE R155 et R156 fixent les obligations légales (« quoi atteindre » pour obtenir l’homologation), tandis que la norme ISO/SAE 21434 fournit l’état de l’art technique (« comment l’implémenter »).\n\nCorrespondance directe lors d’un audit :\n• Exigence CSMS (R155) → Clauses 5 à 8 de l’ISO/SAE 21434 (gouvernance, veille CVE, gestion d’incidents).\n• Atténuation des menaces Annexe 5 (R155) → Clause 15 TARA et Clauses 9–11 (architecture sécurisée, SecOC, passerelle).\n• Sécurisation des mises à jour OTA (R156) → Secure Boot, PKI de signature firmware et traçabilité SVN/RXSWIN.",
          "keyPoints": [
            "UNECE R155/R156 sont des règlements légaux contraignants ; ISO/SAE 21434 est la norme technique permettant d’en prouver la conformité.",
            "La réussite de l’homologation repose sur la traçabilité complète entre les menaces Annexe 5, la TARA et les preuves de tests."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-unece-q1",
            "question": "Que doit obtenir un constructeur auprès d’une autorité d’homologation au titre du règlement UNECE R155 ?",
            "options": [
              "Un certificat de conformité de son Système de Management de la Cybersécurité (CSMS)",
              "Une licence d’exploitation de fréquences radio FM",
              "Un brevet sur le moteur électrique",
              "Une autorisation de supprimer la prise OBD-II"
            ],
            "correctOption": 0,
            "explanation": "L’UNECE R155 impose un certificat CSMS valide ainsi que l’homologation cybersécurité de chaque type de véhicule."
          },
          {
            "id": "n2-unece-q2",
            "question": "Quel identifiant introduit par l’UNECE R156 permet de vérifier via diagnostic les versions logicielles homologuées d’un véhicule ?",
            "options": [
              "Le code VIN",
              "Le RXSWIN (Regulation X Software Identification Number)",
              "Le compteur TEC",
              "Le numéro MACsec"
            ],
            "correctOption": 1,
            "explanation": "Le RXSWIN trace de manière officielle l’ensemble des versions logicielles liées aux règlements d’homologation du véhicule."
          },
          {
            "id": "n2-unece-q3",
            "question": "Quelle exigence impose l’UNECE R156 lors d’une mise à jour OTA affectant un système critique de conduite ?",
            "options": [
              "Exécuter la mise à jour uniquement lorsque le véhicule roule à plus de 90 km/h",
              "Vérifier l’intégrité/authenticité du paquet logiciel et s’assurer que le véhicule est dans un état sûr (immobilisé)",
              "Désactiver le Secure Boot pendant 24 heures",
              "Envoyer le firmware en clair sans signature"
            ],
            "correctOption": 1,
            "explanation": "Le SUMS garantit la signature cryptographique de la mise à jour et interdit toute exécution dangereuse pendant la conduite."
          },
          {
            "id": "n2-unece-q4",
            "question": "Que recense l’Annexe 5 du règlement UNECE R155 ?",
            "options": [
              "Les dimensions des plaques d’immatriculation",
              "Le catalogue des menaces et vulnérabilités (backend, sans-fil, OBD-II, données/code) contre lesquelles le véhicule doit être protégé",
              "La liste des stations de recharge en Europe",
              "Les couleurs autorisées pour les faisceaux CAN"
            ],
            "correctOption": 1,
            "explanation": "L’Annexe 5 sert de référentiel d’audit pour vérifier que toutes les surfaces d’attaque du véhicule et de son backend sont couvertes."
          },
          {
            "id": "n2-unece-q5",
            "question": "Comment s’articulent les règlements UNECE R155/R156 et la norme ISO/SAE 21434 ?",
            "options": [
              "Ils se contredisent et le constructeur doit choisir l’un des deux",
              "UNECE R155/R156 fixent les obligations légales d’homologation, tandis que l’ISO/SAE 21434 fournit la méthodologie d’ingénierie pour y répondre",
              "L’ISO/SAE 21434 remplace toutes les lois nationales",
              "UNECE R155 s’applique uniquement aux motos"
            ],
            "correctOption": 1,
            "explanation": "L’application rigoureuse de l’ISO/SAE 21434 permet de produire les preuves d’ingénierie exigées par les auditeurs UNECE R155/R156."
          }
        ]
      }
    },
    {
      "id": "n2-tara",
      "level": 2,
      "levelLabel": "Niveau 2",
      "title": "Méthodologie TARA Complète (ISO/SAE 21434 Clause 15)",
      "description": "Conduite pas-à-pas d’une analyse TARA : définition de l’item, inventaire des actifs (CIA), scénarios de dommages, arbres d’attaque, cotation de faisabilité, impact S/F/O/P et matrice de risque.",
      "estimatedMinutes": 80,
      "recommendedPrerequisites": [
        "n2-normes",
        "n2-unece"
      ],
      "lessons": [
        {
          "id": "n2-tara-1",
          "title": "Étape 1 : Définition de l’Item, inventaire des actifs (Assets) et propriétés CIA",
          "content": "La Clause 15 de l’ISO/SAE 21434 formalise la TARA (Threat Analysis and Risk Assessment) en 7 étapes séquentielles. Tout commence par la délimitation précise du périmètre étudié (Item Definition) :\n\n1. Architecture & frontières : schématiser l’ECU ou le sous-système (ex. Passerelle Centrale CGW), ses interfaces internes (CAN Powertrain, Ethernet ADAS) et ses interfaces externes (OBD-II, TCU 5G).\n2. Identification des actifs (Assets) : lister les données, fonctions ou composants dont la compromission aurait un impact :\n   • Trames de commande de couple / freinage (propriété : Intégrité & Disponibilité).\n   • Clés cryptographiques SecOC / Secure Boot dans le HSM (propriété : Confidentialité & Intégrité).\n   • Session diagnostique UDS 0x27 et firmware applicatif (propriété : Intégrité & Authenticité).\n   • Position GPS et historique de trajets (propriété : Confidentialité / Privacy).",
          "keyPoints": [
            "Une TARA rigoureuse débute par une définition claire des frontières de l’item et de ses flux de données.",
            "Chaque actif est associé aux propriétés de sécurité pertinentes (Confidentialité, Intégrité, Disponibilité)."
          ]
        },
        {
          "id": "n2-tara-2",
          "title": "Étape 2 : Scénarios de dommages (Damage Scenarios) et Impact Rating (S/F/O/P)",
          "content": "Pour chaque actif compromis, l’analyste décrit le scénario de dommage concret subi par l’usager ou le constructeur, puis évalue sa gravité selon les 4 catégories normalisées (S-F-O-P) :\n\n• S — Safety (Sûreté des personnes) : aligné sur les niveaux de gravité ISO 26262 (S0 à S3 — risque de blessure grave ou mortelle).\n• F — Financial (Impact financier) : coût de rappel d’une flotte, vol de véhicule, fraude.\n• O — Operational (Impact opérationnel) : immobilisation du véhicule, perte d’une fonction de conduite ou d’aide ADAS.\n• P — Privacy (Vie privée) : fuite de données personnelles identifiables (PII, géolocalisation).\n\nChaque dimension reçoit une note : Negligible, Moderate, Major ou Severe.",
          "keyPoints": [
            "L’impact d’un scénario de dommage est évalué selon 4 axes : Safety, Financial, Operational et Privacy (S/F/O/P).",
            "L’axe Safety s’appuie directement sur les critères de gravité de la norme ISO 26262."
          ]
        },
        {
          "id": "n2-tara-3",
          "title": "Étape 3 : Scénarios de menaces (STRIDE), Arbres d’attaque & Attack Feasibility",
          "content": "L’analyste modélise ensuite comment un attaquant peut réaliser le dommage en combinant STRIDE (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) et des arbres d’attaque (Attack Trees — portes ET / OU).\n\nCotation de la faisabilité d’attaque (Attack Feasibility Rating — approche basée sur les potentiels d’attaque) :\n1. Elapsed Time (Temps nécessaire) : de ≤ 1 jour (0 pt) à > 6 mois (19 pts).\n2. Specialist Expertise (Expertise requise) : Profane (0 pt), Initié (3 pts), Expert (6 pts), Experts multiples (8 pts).\n3. Knowledge of the Item (Connaissance cible) : Public (0 pt), Restreint (3 pts), Confidentiel (7 pts), Strictement confidentiel (11 pts).\n4. Window of Opportunity (Fenêtre d’accès) : Illimitée à distance (0 pt), Facile (1 pt), Modérée (4 pts), Difficile/physique (10 pts).\n5. Equipment (Équipement) : Standard (0 pt), Spécialisé (4 pts), Sur-mesure (7 pts).\n\nLa somme des points détermine le niveau de faisabilité : High (très facile pour l’attaquant), Medium, Low ou Very Low.",
          "keyPoints": [
            "Les arbres d’attaque décomposent un scénario de menace complexe en chemins élémentaires combinés par des portes ET/OU.",
            "La faisabilité d’attaque (High à Very Low) agrège le temps, l’expertise, la connaissance de la cible, la fenêtre d’accès et l’équipement."
          ]
        },
        {
          "id": "n2-tara-4",
          "title": "Étape 4 : Matrice de risque, décisions de traitement et Cybersecurity Goals",
          "content": "Le niveau de risque final (Risk Value de 1 à 5) croise l’Impact Rating (Negligible à Severe) et l’Attack Feasibility Rating (Very Low à High) :\n• Un impact Severe combiné à une faisabilité High produit un risque maximal de niveau 5 (inacceptable).\n\nQuatre options de traitement du risque (Risk Treatment Decision) :\n1. Réduire le risque (Reduce) : définir un Cybersecurity Goal (ex. « Garantir l’authenticité et la fraîcheur des trames de commande moteur ») traduit ensuite en exigences techniques (déploiement de SecOC AES-CMAC).\n2. Éviter le risque (Avoid) : supprimer la fonction exposée (ex. désactiver le flashage UDS à distance via Wi-Fi).\n3. Partager / Transférer le risque (Share) : encadrement contractuel ou assurance (rarement suffisant pour l’axe Safety).\n4. Accepter le risque (Retain) : uniquement pour les risques faibles (niveau 1 ou 2) avec justification formelle documentée.",
          "keyPoints": [
            "La valeur de risque (1 à 5) résulte du croisement matriciel entre la gravité de l’impact et la faisabilité de l’attaque.",
            "Tout risque réduit donne naissance à un Cybersecurity Goal puis à des exigences techniques vérifiables."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-tara-q1",
            "question": "Quelle est la toute première étape d’une analyse TARA selon la Clause 15 de l’ISO/SAE 21434 ?",
            "options": [
              "Déployer immédiatement un pare-feu sur le bus LIN",
              "Définir l’item (Item Definition) en délimitant son architecture, ses frontières et ses flux de données",
              "Calculer la somme de contrôle CRC-15",
              "Envoyer une requête UDS 0x11 ECUReset"
            ],
            "correctOption": 1,
            "explanation": "On ne peut pas identifier exhaustivement les actifs et menaces sans avoir d’abord borné l’architecture et les interfaces de l’item."
          },
          {
            "id": "n2-tara-q2",
            "question": "Que signifient les 4 lettres S-F-O-P utilisées pour coter la gravité d’un scénario de dommage ?",
            "options": [
              "Speed, Fuel, Oil, Pressure",
              "Safety, Financial, Operational, Privacy",
              "Socket, Frame, Output, Payload",
              "Secure, Fast, Open, Protected"
            ],
            "correctOption": 1,
            "explanation": "L’ISO/SAE 21434 évalue l’impact selon la sûreté des personnes (Safety), les finances, l’exploitation opérationnelle et la vie privée."
          },
          {
            "id": "n2-tara-q3",
            "question": "Parmi les critères suivants, lequel intervient dans le calcul de l’Attack Feasibility Rating ?",
            "options": [
              "La couleur de la carrosserie du véhicule",
              "Le temps requis, l’expertise, la connaissance de l’item, la fenêtre d’opportunité et l’équipement nécessaire",
              "Le nombre de cylindres du moteur",
              "La capacité du coffre en litres"
            ],
            "correctOption": 1,
            "explanation": "L’approche par potentiel d’attaque additionne ces 5 facteurs pour classer la faisabilité de High (facile) à Very Low (très difficile)."
          },
          {
            "id": "n2-tara-q4",
            "question": "Quelle décision de traitement consiste à supprimer purement et simplement une fonctionnalité trop exposée ?",
            "options": [
              "Accept / Retain",
              "Avoid (Éviter le risque)",
              "Share (Transférer)",
              "Amplify"
            ],
            "correctOption": 1,
            "explanation": "Éviter le risque (Avoid) élimine la source de menace en supprimant l’interface ou la fonction vulnérable."
          },
          {
            "id": "n2-tara-q5",
            "question": "Qu’est-ce qu’un Cybersecurity Goal issu d’une TARA ?",
            "options": [
              "Un objectif de sécurité de haut niveau associé à un scénario de menace afin de ramener le risque à un niveau acceptable",
              "Le score maximal d’un jeu vidéo",
              "Un identifiant CAN réservé au diagnostic",
              "Une résistance de terminaison de 60 Ω"
            ],
            "correctOption": 0,
            "explanation": "Chaque risque traité par réduction génère un Cybersecurity Goal qui sera décliné en exigences techniques architecturales et logicielles."
          }
        ]
      }
    },
    {
      "id": "n2-incident-csms",
      "level": 2,
      "levelLabel": "Niveau 2",
      "title": "VSOC Automobile, Gestion d'Incidents & Cybersecurity Case",
      "description": "Opérations de sécurité post-production : télémétrie et détection en flotte via un VSOC automobile, gestion coordonnée des vulnérabilités (PSIRT) et constitution du Cybersecurity Case.",
      "estimatedMinutes": 65,
      "recommendedPrerequisites": [
        "n2-tara"
      ],
      "lessons": [
        {
          "id": "n2-csms-1",
          "title": "VSOC Automobile (Vehicle Security Operations Center) et télémétrie flotte",
          "content": "Conformément à l’UNECE R155 et à la Clause 8 de l’ISO/SAE 21434, la responsabilité du constructeur ne s’arrête pas à la sortie d’usine : il doit surveiller en continu l’état de sécurité de sa flotte connectée.\n\nArchitecture d’un VSOC Automobile :\n• Collecte embarquée (IDPS — Intrusion Detection and Prevention System) : les sondes IDS sur la passerelle centrale CGW et l’IVI journalisent les anomalies (flood CAN, tentatives répétées UDS 0x27 InvalidKey, échecs de signature SecOC).\n• Remontée sécurisée vers le Cloud (TCU) : les alertes agrégées et anonymisées sont transmises via TLS mutuel au SIEM du VSOC.\n• Corrélation flotte : si 50 véhicules d’un même modèle remontent simultanément la même anomalie UDS dans une région, le VSOC détecte une campagne d’attaque coordonnée avant qu’elle ne devienne critique.",
          "keyPoints": [
            "Le VSOC corrèle les alertes remontées par les sondes IDPS embarquées sur l’ensemble de la flotte connectée.",
            "La détection à l’échelle de la flotte permet d’identifier précocement une attaque zéro-day ou une campagne de vol organisée."
          ]
        },
        {
          "id": "n2-csms-2",
          "title": "Gestion des vulnérabilités (PSIRT) et réponse aux incidents",
          "content": "Lorsqu’un chercheur en sécurité, un fournisseur ou le VSOC signale une vulnérabilité, l’équipe PSIRT (Product Security Incident Response Team) déclenche un processus normé :\n\n1. Triage et reproduction sur banc HIL : confirmation de la faille sur une réplique matérielle de l’ECU affecté.\n2. Réévaluation TARA (Impact & Feasibility) : vérification des modèles et versions logicielles (RXSWIN) exposés.\n3. Contre-mesure d’urgence et correctif : blocage temporaire côté backend ou pare-feu passerelle, suivi du déploiement d’un patch firmware signé via OTA (UNECE R156).\n4. Divulgation coordonnée (Coordinated Vulnerability Disclosure — ISO/IEC 29147) : publication d’un avis de sécurité une fois la flotte protégée.",
          "keyPoints": [
            "Le PSIRT coordonne le triage, la reproduction sur banc HIL, le développement du patch OTA et la communication de sécurité.",
            "Toute nouvelle vulnérabilité majeure déclenche une réévaluation ciblée de la TARA du composant concerné."
          ]
        },
        {
          "id": "n2-csms-3",
          "title": "Le Cybersecurity Case et l’audit indépendant (Clause 14)",
          "content": "Avant de valider la mise en production (Post-Development Release), l’ingénieur cybersécurité assemble le Cybersecurity Case (dossier d’argumentation de sécurité).\n\nContenu du Cybersecurity Case :\n• Argumentaire structuré démontrant que tous les Cybersecurity Goals issus de la TARA sont couverts.\n• Ensemble des preuves d’ingénierie (Work Products) : rapports de revue d’architecture, résultats d’analyse statique (SAST), rapports de fuzzing CAN/UDS et rapports de pentest.\n• Cybersecurity Assessment (Clause 14) : évaluation réalisée par une personne ou équipe indépendante du projet qui rend un avis formel (Acceptation, Acceptation sous conditions ou Rejet) avant l’homologation.",
          "keyPoints": [
            "Le Cybersecurity Case rassemble l’argumentaire et toutes les preuves techniques prouvant que le véhicule est suffisamment sûr.",
            "L’évaluation finale (Clause 14) doit être menée par un auditeur indépendant de l’équipe de développement."
          ]
        },
        {
          "id": "n2-csms-4",
          "title": "Fin de vie du véhicule (Decommissioning — Clause 13)",
          "content": "La Clause 13 de l’ISO/SAE 21434 encadre la fin de vie d’un véhicule ou d’un calculateur remplacé en atelier :\n\n• Révocation des certificats PKI : invalider l’identité numérique du véhicule auprès des serveurs backend et OTA pour empêcher qu’un calculateur récupéré à la casse ne soit réutilisé pour usurper un véhicule légitime.\n• Effacement sécurisé (Crypto-Shredding) : suppression des clés privées dans le HSM et effacement des données personnelles de l’ancien propriétaire (contacts Bluetooth, adresses GPS, identifiants cloud).",
          "keyPoints": [
            "Lors de la mise au rebut ou du remplacement d’un ECU, ses certificats doivent être révoqués sur le backend.",
            "Le crypto-shredding efface les clés matérielles et les données personnelles stockées dans les calculateurs."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-csms-q1",
            "question": "Quel est le rôle principal d’un VSOC (Vehicle Security Operations Center) ?",
            "options": [
              "Concevoir la carrosserie aérodynamique du véhicule",
              "Surveiller en continu la télémétrie sécurité remontée par la flotte connectée afin de détecter et corréler les attaques",
              "Remplacer les batteries usagées en concession",
              "Fabriquer les puces HSM"
            ],
            "correctOption": 1,
            "explanation": "Le VSOC centralise les événements des sondes IDPS embarquées pour repérer les campagnes d’attaque à l’échelle de la flotte."
          },
          {
            "id": "n2-csms-q2",
            "question": "Quel document rassemble l’ensemble de l’argumentaire et des preuves techniques (TARA, tests, pentests) avant la mise sur le marché ?",
            "options": [
              "Le manuel d’utilisation conducteur",
              "Le Cybersecurity Case",
              "Le ticket de contrôle technique",
              "Le schéma de câblage de l’autoradio"
            ],
            "correctOption": 1,
            "explanation": "Le Cybersecurity Case apporte la démonstration structurée et vérifiable que les objectifs de sécurité sont atteints."
          },
          {
            "id": "n2-csms-q3",
            "question": "Quelle exigence d’indépendance impose la Clause 14 (Cybersecurity Assessment) de l’ISO/SAE 21434 ?",
            "options": [
              "L’évaluation finale doit être menée par une équipe indépendante des développeurs du projet",
              "L’évaluation doit être faite uniquement par le stagiaire qui a écrit le code",
              "Aucune preuve écrite n’est requise",
              "L’évaluation a lieu 5 ans après la fin de vente du véhicule"
            ],
            "correctOption": 0,
            "explanation": "L’indépendance de l’évaluateur garantit l’objectivité du jugement avant l’approbation de mise en production."
          },
          {
            "id": "n2-csms-q4",
            "question": "Pourquoi faut-il révoquer les certificats PKI d’un ECU récupéré sur un véhicule accidenté ou mis au rebut ?",
            "options": [
              "Pour économiser de l’espace disque sur le PC de diagnostic",
              "Pour empêcher qu’un attaquant n’extrait les identifiants cryptographiques de l’ECU afin d’usurper un véhicule auprès du backend",
              "Pour augmenter la vitesse du bus CAN-FD",
              "Pour réactiver le port JTAG"
            ],
            "correctOption": 1,
            "explanation": "La révocation PKI et l’effacement des clés (Clause 13) évitent la réutilisation frauduleuse de calculateurs d’occasion."
          },
          {
            "id": "n2-csms-q5",
            "question": "Quelle équipe gère la réception, le triage et la coordination des correctifs lors de la découverte d’une faille produit ?",
            "options": [
              "Le PSIRT (Product Security Incident Response Team)",
              "Le service marketing",
              "L’atelier de peinture",
              "Le contrôleur DMA"
            ],
            "correctOption": 0,
            "explanation": "Le PSIRT pilote la réponse technique et la divulgation coordonnée des vulnérabilités affectant les véhicules."
          }
        ]
      }
    }
  ]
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
  "id": "niveau-4",
  "level": 4,
  "label": "Hardware & Firmware",
  "title": "Analyse Matérielle, Reverse Engineering Firmware & Secure Boot",
  "description": "Exploration physique d’un calculateur sur banc (UART, JTAG, SWD, SPI), extraction et rétro-ingénierie de firmwares ARM avec Binwalk et Ghidra, et défense matérielle (Secure Boot, HSM, anti-glitching).",
  "modules": [
    {
      "id": "n4-interfaces",
      "level": 4,
      "levelLabel": "Niveau 4",
      "title": "Interfaces Matérielles : UART, JTAG, SWD & Extraction SPI",
      "description": "Identification des ports de débogage sur carte électronique (PCB), accès console série UART/U-Boot, sondes JTAG/SWD (OpenOCD) et dump direct de mémoires Flash SPI.",
      "estimatedMinutes": 75,
      "recommendedPrerequisites": [
        "n1-architecture-ee",
        "n3-linux"
      ],
      "lessons": [
        {
          "id": "n4-if-1",
          "title": "Reconnaissance physique d’un PCB automobile et repérage des broches",
          "content": "Lors de l’audit matériel d’un ECU ouvert sur banc d’essai, la première phase consiste à cartographier les composants et les points de test (Test Pads / connecteurs non peuplés) :\n\n• Identification des puces principales : lecture des références laser sur les boîtiers QFP/BGA (MCU principal NXP/STM32/AURIX, SoC multimédia, transceiver CAN TJA1042, mémoire Flash SPI Winbond 25Q128).\n• Mesures hors tension au multimètre (mode continuité) : repérage du plan de masse (GND relié au blindage métallique) et des rails d’alimentation (3,3 V et 5 V).\n• Analyse sous tension (oscilloscope / analyseur logique) : observation des trames de démarrage sur les pastilles suspectes pour distinguer un signal UART (impulsions 3,3 V à 115200 bauds) d’une horloge SPI ou SWD.",
          "keyPoints": [
            "La cartographie des puces (MCU, transceiver, Flash externe) révèle l’architecture interne exacte du calculateur.",
            "Le repérage de GND au multimètre et l’observation des signaux au démarrage permettent d’identifier UART, SWD et SPI sans schéma."
          ]
        },
        {
          "id": "n4-if-2",
          "title": "Console série UART et accès au bootloader U-Boot",
          "content": "L’interface UART (Universal Asynchronous Receiver-Transmitter — broches TX, RX, GND) est très fréquemment présente sur les unités d’infotainment (IVI) et les passerelles exécutant Linux ou QNX.\n\nExploitation sur banc avec adaptateur USB-TTL 3,3 V :\n• Paramètres usuels : 115200 bauds, 8 bits de données, pas de parité, 1 bit d’arrêt (8N1).\n• Interception du démarrage : l’appui sur une touche durant les premières secondes permet souvent d’interrompre le bootloader U-Boot (Hit any key to stop autoboot).\n• Élévation de privilèges sur banc : depuis l’invite U-Boot, la modification de la variable d’environnement bootargs (ajout de init=/bin/sh) démarre le noyau Linux directement avec un shell root sur la console série.",
          "keyPoints": [
            "Il faut toujours vérifier le niveau logique (3,3 V vs 1,8 V) avant de brancher un adaptateur USB-UART afin de ne pas endommager le SoC.",
            "Un bootloader U-Boot non verrouillé permet d’injecter init=/bin/sh dans bootargs pour obtenir un accès root."
          ]
        },
        {
          "id": "n4-if-3",
          "title": "Débogage bas niveau : JTAG (IEEE 1149.1) et ARM SWD avec OpenOCD",
          "content": "Pour les microcontrôleurs temps réel (ARM Cortex-M4/M7, Cortex-R5), les constructeurs utilisent les interfaces de débogage matériel :\n• JTAG (4 ou 5 broches : TDI, TDO, TCK, TMS, TRST) : bus standardisé permettant le contrôle complet du CPU et des tests boundary-scan.\n• SWD (Serial Wire Debug — 2 broches : SWDIO, SWCLK) : alternative ARM plus compacte offrant les mêmes capacités de lecture/écriture mémoire.\n\nUtilisation d’OpenOCD + GDB sur banc :\nLorsqu’un calculateur de pré-série ou mal durci laisse le port SWD ouvert, une sonde ST-Link ou J-Link pilotée par OpenOCD permet d’exécuter dump_image firmware.bin 0x08000000 0x100000 pour extraire l’intégralité de la mémoire Flash interne.",
          "keyPoints": [
            "SWD n’utilise que deux signaux (SWDIO et SWCLK) pour contrôler intégralement un processeur ARM Cortex-M.",
            "OpenOCD couplé à GDB permet de figer le processeur, lire les registres et dumper la mémoire Flash interne."
          ]
        },
        {
          "id": "n4-if-4",
          "title": "Extraction directe de mémoire Flash SPI (Chip-Off & Pince SOIC-8)",
          "content": "Lorsque le microcontrôleur verrouille ses ports JTAG/SWD mais stocke son système de fichiers ou ses tables de configuration dans une mémoire Flash SPI externe (boîtier SOIC-8 ou WSON-8), il est possible de lire directement la puce :\n\n• Lecture In-Circuit (pince SOIC-8) : maintien du MCU principal en état RESET (broche NRST à la masse) afin qu’il libère le bus SPI, puis lecture avec un programmeur CH341A ou Tigard via l’outil flashrom.\n• Lecture Chip-Off : dessoudage à air chaud de la mémoire Flash et placement sur un adaptateur ZIF pour garantir une lecture propre sans conflit électrique.\n• Bonne pratique : effectuer systématiquement deux lectures consécutives et comparer leurs empreintes SHA-256 pour vérifier l’absence d’erreur de lecture.",
          "keyPoints": [
            "Maintenir le MCU principal en RESET évite les conflits de bus lors d’une lecture SPI avec pince SOIC-8.",
            "Comparer le hash SHA-256 de deux dumps successifs garantit l’intégrité de l’image extraite."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n4-if-q1",
            "question": "Quelles sont les deux lignes de signal essentielles du protocole de débogage ARM SWD (Serial Wire Debug) ?",
            "options": [
              "CAN_H et CAN_L",
              "SWDIO et SWCLK",
              "MOSI et MISO",
              "TX et RX"
            ],
            "correctOption": 1,
            "explanation": "ARM SWD remplace les 4 broches JTAG par deux signaux bidirectionnels/horloge : SWDIO et SWCLK."
          },
          {
            "id": "n4-if-q2",
            "question": "Quelle commande OpenOCD permet d’extraire 1 Mo (0x100000) de mémoire Flash à partir de l’adresse 0x08000000 ?",
            "options": [
              "candump vcan0",
              "dump_image firmware.bin 0x08000000 0x100000",
              "ip link set up",
              "isotprecv -s 7E0"
            ],
            "correctOption": 1,
            "explanation": "La commande OpenOCD dump_image lit une plage d’adresses mémoire du processeur cible et l’enregistre dans un fichier binaire."
          },
          {
            "id": "n4-if-q3",
            "question": "Pourquoi maintient-on généralement le microcontrôleur principal en état RESET lors d’une lecture SPI In-Circuit avec une pince SOIC-8 ?",
            "options": [
              "Pour augmenter la tension à 24 V",
              "Pour placer les broches SPI du MCU en haute impédance et éviter tout conflit sur le bus pendant la lecture",
              "Pour formater automatiquement la puce",
              "Pour activer le Bluetooth"
            ],
            "correctOption": 1,
            "explanation": "En maintenant NRST à la masse, le MCU reste figé et ne tente pas d’accéder à la Flash en même temps que le programmeur."
          },
          {
            "id": "n4-if-q4",
            "question": "Comment vérifier l’intégrité d’un dump binaire extrait d’une mémoire Flash SPI ?",
            "options": [
              "En ouvrant le fichier dans un traitement de texte",
              "En réalisant deux extractions successives et en vérifiant que leurs empreintes SHA-256 sont strictement identiques",
              "En mesurant la résistance de terminaison CAN",
              "En renommant le fichier en .pdf"
            ],
            "correctOption": 1,
            "explanation": "Un mauvais contact de pince provoque des bits erronés : deux dumps identiques au bit près (même SHA-256) confirment la fiabilité de la lecture."
          },
          {
            "id": "n4-if-q5",
            "question": "Quel paramètre U-Boot permet souvent d’obtenir un shell root sur une console UART non sécurisée ?",
            "options": [
              "Ajouter init=/bin/sh à la variable d’environnement bootargs",
              "Changer l’adresse MAC Ethernet",
              "Activer le bit BRS du CAN-FD",
              "Supprimer la table de partitions"
            ],
            "correctOption": 0,
            "explanation": "Passer init=/bin/sh au noyau Linux via bootargs remplace le processus d’initialisation standard par un shell administrateur."
          }
        ]
      }
    },
    {
      "id": "n4-firmware",
      "level": 4,
      "levelLabel": "Niveau 4",
      "title": "Extraction & Reverse Engineering de Firmware ECU (Binwalk & Ghidra)",
      "description": "Analyse statique des images binaires embarquées : décompression de systèmes de fichiers avec Binwalk, cartographie mémoire ARM Cortex-M dans Ghidra et rétro-ingénierie de l’algorithme UDS 0x27.",
      "estimatedMinutes": 85,
      "recommendedPrerequisites": [
        "n4-interfaces"
      ],
      "lessons": [
        {
          "id": "n4-fw-1",
          "title": "Analyse d’entropie et extraction de partitions avec Binwalk",
          "content": "Avant de désassembler un binaire inconnu (firmware.bin), il faut identifier sa structure interne (en-têtes, noyau compressé, système de fichiers SquashFS/UBIFS, zones chiffrées) :\n\n• Analyse des signatures : binwalk firmware.bin repère les nombres magiques (Magic Bytes) des compressions LZMA/Gzip, des certificats X.509 et des partitions.\n• Extraction automatique : binwalk -e firmware.bin extrait l’arborescence Linux complète (/etc/shadow, scripts de démarrage rcS, démons UDS/DoIP, clés privées oubliées).\n• Graphique d’entropie (binwalk -E) : une entropie plate proche de 1.0 sur l’ensemble du fichier indique un firmware chiffré ou compressé ; une entropie variable (0.4 à 0.7) signale du code machine en clair prêt à être désassemblé.",
          "keyPoints": [
            "L’analyse d’entropie (binwalk -E) permet de distinguer immédiatement un firmware chiffré d’un binaire en clair.",
            "L’extraction de systèmes de fichiers embarqués révèle fréquemment des scripts de service, des configurations réseau et des secrets."
          ]
        },
        {
          "id": "n4-fw-2",
          "title": "Cartographie mémoire ARM Cortex-M et table des vecteurs dans Ghidra",
          "content": "Contrairement à un exécutable ELF Linux, un firmware bare-metal ou RTOS (ex. STM32) est un binaire brut dépourvu de symboles. Pour l’importer correctement dans Ghidra :\n\n1. Sélectionner l’architecture : ARM:LE:32:Cortex (mode Thumb-2).\n2. Renseigner l’adresse de base Flash (Base Address) : typiquement 0x08000000 sur STM32 ou 0x00000000 sur NXP S32K.\n3. Lire la table des vecteurs d’interruption (les deux premiers mots de 32 bits en little-endian au début de la Flash) :\n   • Mot 0 (0x08000000) : adresse initiale du pointeur de pile (Initial Stack Pointer — SP, ex. 0x20020000 en SRAM).\n   • Mot 1 (0x08000004) : adresse de la fonction Reset_Handler (point d’entrée réel du firmware, avec bit de poids faible à 1 pour le mode Thumb).\n4. Créer les blocs mémoire manquants dans le Memory Map de Ghidra (SRAM en 0x20000000 et registres périphériques en 0x40000000) pour résoudre toutes les références croisées.",
          "keyPoints": [
            "Sur ARM Cortex-M, le premier mot de la Flash contient le Stack Pointer initial et le second pointe vers le Reset_Handler.",
            "Configurer correctement l’adresse de base Flash et la SRAM dans Ghidra est indispensable pour reconstruire les appels de fonctions."
          ]
        },
        {
          "id": "n4-fw-3",
          "title": "Localisation des gestionnaires CAN / UDS et des constantes cryptographiques",
          "content": "Une fois le code désassemblé dans Ghidra, plusieurs techniques permettent de retrouver rapidement les routines critiques d’un calculateur automobile :\n\n• Recherche de constantes scalaires (Search → For Scalars) : recherche des identifiants de services UDS (0x27 pour SecurityAccess, 0x34 pour RequestDownload, 0x7F pour NegativeResponse) ou des IDs CAN diagnostiques (0x7E0, 0x7E8).\n• Détection d’algorithmes cryptographiques (plugin FindCrypt) : repérage automatique des S-Boxes AES, des constantes d’initialisation SHA-256 ou des polynômes CRC-32.\n• Chaînes de caractères (Defined Strings) : les messages de debug UART (« Seed generated », « Invalid Key », « Flash erase ok ») mènent directement via les XREFs (références croisées) aux fonctions de sécurité.",
          "keyPoints": [
            "La recherche des constantes UDS (0x27, 0x34, 0x7F) et des chaînes de log permet de localiser les routines sensibles en quelques minutes.",
            "Les S-Boxes AES et constantes SHA-256 ont des signatures binaires uniques détectables automatiquement."
          ]
        },
        {
          "id": "n4-fw-4",
          "title": "Rétro-ingénierie d’une routine UDS 0x27 (Seed & Key)",
          "content": "Dans de nombreux calculateurs, le déverrouillage diagnostique UDS 0x27 repose sur une fonction mathématique propriétaire reliant la graine (Seed, 4 octets) à la clé attendue (Key, 4 octets).\n\nExemple d’analyse dans le décompilateur C de Ghidra :\n• L’auditeur repère la comparaison entre la clé envoyée sur le bus CAN (octets 3 à 6 de la trame 0x27 0x02) et la valeur retournée par une fonction interne compute_ecu_key(seed).\n• En lisant le code décompilé (opérations XOR, décalages binaires << / >>, masques avec une constante secrète 0xA5C3910F), l’auditeur peut réimplémenter l’algorithme en Python pour tester la robustesse du contrôle d’accès ou signaler la faiblesse au constructeur (absence de cryptographie standard AES-CMAC).",
          "keyPoints": [
            "Le décompilateur de Ghidra transforme l’assembleur ARM Thumb-2 en pseudo-code C lisible pour analyser les routines Seed/Key.",
            "Remplacer les algorithmes XOR propriétaires par un challenge-response cryptographique standard (AES-128 / ECDSA) protège contre le reverse engineering."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n4-fw-q1",
            "question": "Que révèle un graphique d’entropie Binwalk plat et très proche de 1.0 sur l’ensemble d’un fichier firmware ?",
            "options": [
              "Que le fichier est entièrement vide (rempli de zéros)",
              "Que le firmware est très probablement chiffré ou fortement compressé",
              "Que le processeur utilise un bus LIN",
              "Que le fichier est un document texte ASCII"
            ],
            "correctOption": 1,
            "explanation": "Le chiffrement et la compression maximisent l’entropie (proche de 1.0), tandis que du code machine non chiffré présente une entropie plus faible et irrégulière."
          },
          {
            "id": "n4-fw-q2",
            "question": "Que contiennent les deux premiers mots de 32 bits (offset 0x00 et 0x04) de la table des vecteurs d’un firmware ARM Cortex-M ?",
            "options": [
              "Le numéro de série VIN et l’adresse MAC",
              "L’adresse initiale du Stack Pointer (SP) et l’adresse du Reset_Handler",
              "La clé privée RSA et le certificat racine",
              "Le débit du bus CAN et la résistance de terminaison"
            ],
            "correctOption": 1,
            "explanation": "Au démarrage, le cœur ARM Cortex-M charge SP depuis l’adresse 0x00 et saute à l’adresse du Reset_Handler stockée en 0x04."
          },
          {
            "id": "n4-fw-q3",
            "question": "Quelle technique dans Ghidra permet de retrouver rapidement la routine gérant le service UDS SecurityAccess dans un firmware sans symboles ?",
            "options": [
              "Chercher les constantes scalaires 0x27 et 0x7F ou suivre les références croisées (XREFs) des chaînes de debug associées",
              "Modifier la couleur de l’interface graphique",
              "Compiler un nouveau noyau Windows",
              "Mesurer la tension de la batterie"
            ],
            "correctOption": 0,
            "explanation": "Les codes de services UDS (0x27, 0x34) et les messages de journalisation pointent directement vers la machine d’états diagnostique."
          },
          {
            "id": "n4-fw-q4",
            "question": "Pourquoi un algorithme UDS Seed/Key basé uniquement sur des opérations XOR et décalages avec une constante fixe est-il vulnérable ?",
            "options": [
              "Parce qu’il ralentit trop le bus Ethernet",
              "Parce qu’une fois le firmware extrait et désassemblé dans Ghidra, la formule et la constante secrète sont trivialement reproductibles",
              "Parce qu’il provoque un état Bus-Off",
              "Parce qu’il ne fonctionne que sur 1 octet"
            ],
            "correctOption": 1,
            "explanation": "La sécurité par obscurité cède dès l’analyse statique du binaire ; il faut utiliser des primitives cryptographiques standardisées avec clés stockées dans un HSM."
          },
          {
            "id": "n4-fw-q5",
            "question": "Pourquoi est-il important d’ajouter les plages SRAM (ex. 0x20000000) et périphériques dans le Memory Map de Ghidra ?",
            "options": [
              "Pour réduire la taille du fichier sur le disque",
              "Pour que Ghidra résolve correctement les accès aux variables globales en RAM et aux registres matériels du MCU",
              "Pour déverrouiller automatiquement le port JTAG",
              "Pour générer un fichier PDF"
            ],
            "correctOption": 1,
            "explanation": "Sans définition des segments SRAM et périphériques, Ghidra affiche des erreurs de pointeurs non résolus sur toutes les variables globales."
          }
        ]
      }
    },
    {
      "id": "n4-secureboot",
      "level": 4,
      "levelLabel": "Niveau 4",
      "title": "Secure Boot, Chaîne de Confiance, HSM & Contre-Mesures Physiques",
      "description": "Protection de l’intégrité du firmware au démarrage : Root of Trust immuable en ROM, vérification de signatures ECDSA/RSA, anti-rollback par eFuses et protection contre le glitching.",
      "estimatedMinutes": 75,
      "recommendedPrerequisites": [
        "n4-firmware"
      ],
      "lessons": [
        {
          "id": "n4-sb-1",
          "title": "Chaîne de confiance cryptographique (Chain of Trust) au démarrage",
          "content": "Le Secure Boot garantit qu’un calculateur n’exécute exclusivement que du code authentique signé par le constructeur, empêchant toute persistance d’un firmware modifié via UDS ou port physique.\n\nÉtapes de vérification séquentielle :\n1. Root of Trust (RoT — ROM Bootloader immuable) : premier code gravé dans le silicium du MCU lors de sa fabrication, impossible à modifier. Il contient le condensat (hash SHA-256) de la clé publique racine du constructeur stocké dans des fusibles matériels OTP (One-Time Programmable / eFuses).\n2. Vérification du Bootloader secondaire (BL2 / U-Boot) : la ROM calcule le hash de BL2 et vérifie sa signature numérique (ECDSA P-256 ou RSA-2048/3072) avant de lui transférer l’exécution.\n3. Vérification du noyau RTOS / Linux et de l’application : chaque étage vérifie cryptographiquement l’étage suivant avant de l’exécuter.",
          "keyPoints": [
            "La chaîne de confiance repose sur une racine immuable en ROM et une clé publique ancrée dans des fusibles OTP (eFuses).",
            "Chaque étage logiciel vérifie la signature cryptographique de l’étage suivant avant tout transfert d’exécution."
          ]
        },
        {
          "id": "n4-sb-2",
          "title": "Protection Anti-Rollback (compteurs monotones eFuses) et chiffrement firmware",
          "content": "Même avec un Secure Boot actif, un attaquant ayant un accès flashage pourrait tenter de réinstaller une ancienne version légitime mais vulnérable du firmware (attaque par rétrogradation / Downgrade Attack) afin d’exploiter une faille déjà corrigée.\n\nMécanismes de défense :\n• Compteur monotone matériel (Anti-Rollback Counter) : à chaque mise à jour majeure de sécurité, un bit irréversible est grillé dans les eFuses du MCU. Au démarrage, le bootloader refuse tout firmware dont le numéro de version est inférieur au compteur matériel.\n• Chiffrement du firmware (AES-128/256-GCM) : protège la propriété intellectuelle et empêche l’analyse statique dans Ghidra lors du transit OTA ; la clé de déchiffrement reste confinée dans le HSM.",
          "keyPoints": [
            "Les compteurs monotones matériels (eFuses) empêchent la réinstallation d’une ancienne version vulnérable du firmware (anti-rollback).",
            "Le chiffrement du binaire protège la confidentialité du code avant son déchiffrement sécurisé à la volée par le HSM."
          ]
        },
        {
          "id": "n4-sb-3",
          "title": "Verrouillage des ports de débogage et gestion du cycle de vie silicium",
          "content": "Les microcontrôleurs automobiles modernes (NXP S32K, STM32H7, Infineon AURIX) gèrent des états de cycle de vie (Lifecycle States) irréversibles :\n\n• État Virgin / Development : JTAG et SWD ouverts pour le développement et les tests sur banc.\n• État OEM Production / Locked : désactivation matérielle des interfaces JTAG/SWD et activation du Secure Boot obligatoire.\n• Déverrouillage authentifié (Authenticated Debug) : si un ingénieur doit analyser un ECU retourné du terrain, le déverrouillage temporaire du port debug exige une authentification cryptographique challenge-response signée par le HSM du constructeur (lié à l’identifiant unique UID de la puce).",
          "keyPoints": [
            "Le passage en état Production verrouille irréversiblement les accès JTAG/SWD non authentifiés.",
            "Le débogage authentifié (Challenge-Response lié à l’UID du MCU) permet le diagnostic après-vente sans exposer toute la flotte."
          ]
        },
        {
          "id": "n4-sb-4",
          "title": "Attaques physiques par injection de fautes (Glitching) et contre-mesures",
          "content": "Face à un Secure Boot bien implémenté, des attaquants équipés en laboratoire tentent des attaques matérielles par injection de fautes (Fault Injection) :\n\n• Voltage Glitching (Crowbar) : chute très brève (quelques nanosecondes) de la tension d’alimentation Vcore du MCU au moment exact où le processeur exécute l’instruction conditionnelle de vérification de signature (if (signature_valid == true)), forçant le saut de l’instruction.\n• Clock Glitching / EMFI : perturbation de l’horloge ou impulsion électromagnétique focalisée sur la puce.\n\nContre-mesures matérielles et logicielles :\n• Capteurs matériels intégrés au silicium (détecteurs de sous/surtension, capteurs d’horloge et boucliers actifs sur le die) déclenchant un reset immédiat.\n• Double vérification redondante et délais aléatoires (Jitter) en logiciel pour rendre l’instant du saut imprévisible.",
          "keyPoints": [
            "Le Voltage Glitching vise à perturber l’alimentation du CPU pendant quelques nanosecondes pour contourner un test de signature.",
            "Les MCU sécurisés intègrent des détecteurs de chute de tension/horloge et effectuent des doubles vérifications avec aléa temporel."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n4-sb-q1",
            "question": "Où est ancrée la racine de confiance (Root of Trust) permettant de vérifier le premier étage logiciel lors d’un Secure Boot ?",
            "options": [
              "Dans un fichier texte sur la carte SD",
              "Dans une ROM Bootloader immuable et des fusibles OTP (eFuses) gravés dans le silicium",
              "Sur un serveur externe interrogé en clair via HTTP",
              "Dans la mémoire RAM volatile"
            ],
            "correctOption": 1,
            "explanation": "Le code en ROM et le hash de clé publique dans les eFuses OTP ne peuvent pas être altérés par voie logicielle."
          },
          {
            "id": "n4-sb-q2",
            "question": "Quel mécanisme empêche un attaquant d’installer une ancienne version officielle mais vulnérable d’un firmware signé ?",
            "options": [
              "La protection Anti-Rollback basée sur un compteur monotone matériel (eFuses)",
              "L’augmentation du débit CAN à 1 Mbit/s",
              "La suppression du Watchdog",
              "Le passage en mode UART 9600 bauds"
            ],
            "correctOption": 0,
            "explanation": "Le compteur monotone matériel interdit l’exécution de tout firmware portant un numéro de sécurité inférieur à la version courante."
          },
          {
            "id": "n4-sb-q3",
            "question": "Quel est le principe d’une attaque matérielle par Voltage Glitching pendant le démarrage d’un ECU ?",
            "options": [
              "Envoyer 10 000 trames CAN par seconde",
              "Provoquer une micro-chute de tension sur l’alimentation du processeur pendant quelques nanosecondes pour fausser l’instruction de vérification de signature",
              "Court-circuiter la batterie 12 V avec une clé métallique",
              "Surchauffer le radiateur moteur"
            ],
            "correctOption": 1,
            "explanation": "Une perturbation précise de Vcore peut corrompre le pipeline d’exécution et faire sauter le branchement qui rejette un firmware non signé."
          },
          {
            "id": "n4-sb-q4",
            "question": "Comment un constructeur peut-il autoriser l’analyse d’un calculateur défaillant en usine sans laisser le port JTAG ouvert sur tous les véhicules ?",
            "options": [
              "En utilisant le débogage authentifié (Challenge-Response cryptographique lié à l’identifiant unique UID du MCU)",
              "En publiant le mot de passe sur Internet",
              "En désactivant le Secure Boot sur tous les modèles",
              "En utilisant uniquement le bus LIN"
            ],
            "correctOption": 0,
            "explanation": "Le débogage authentifié débloque le port JTAG/SWD uniquement pour un composant spécifique après signature par le HSM du constructeur."
          },
          {
            "id": "n4-sb-q5",
            "question": "Quelle contre-mesure logicielle complique le ciblage temporel d’une attaque par injection de fautes lors du Secure Boot ?",
            "options": [
              "L’introduction de délais aléatoires (Jitter) et de doubles vérifications redondantes",
              "L’affichage de la clé privée sur l’écran de bord",
              "La suppression du calcul de hash SHA-256",
              "L’utilisation d’un câble USB plus long"
            ],
            "correctOption": 0,
            "explanation": "L’aléa temporel (jitter) et la double vérification empêchent l’attaquant de synchroniser précisément son impulsion de glitch."
          }
        ]
      }
    }
  ]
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
