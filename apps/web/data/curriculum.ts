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
          "title": "Lire une architecture E/E · répartie, par domaines et zonale",
          "content": "Une architecture électrique et électronique décrit la répartition des fonctions de commande, des calculateurs, de leurs entrées-sorties et de leurs réseaux. Le calculateur qui héberge une fonction, le composant qui raccorde le capteur et le consommateur de la donnée peuvent être différents. Pour lire la documentation, distingue donc le chemin du signal et le lieu d’exécution du logiciel.\n\nDans une architecture distribuée, les fonctions sont réparties entre plusieurs calculateurs. Dans une architecture par domaines, une partie des fonctions est regroupée par famille fonctionnelle. Dans une architecture zonale, le raccordement des entrées et sorties est organisé par proximité géographique. La présentation d’AUTOSAR décrit ces tendances. Un véhicule peut combiner plusieurs de ces modes d’organisation.\n\nPour évaluer une architecture zonale, trace l’itinéraire d’une information de sa source à ses consommateurs, puis marque les frontières de réseau, les dépendances d’alimentation et les points de décision. Un calculateur central peut exécuter des fonctions communes. Le placement des fonctions et le choix du réseau de liaison dépendent de la plateforme.\n\nEn revue de cybersécurité, pars des échanges nécessaires et identifie qui doit pouvoir apporter ou consommer l’information. Éprouve séparément le délai de bout en bout et le fonctionnement prévu lors de la perte d’un lien. Cette séparation permet de rattacher chaque conclusion aux preuves correspondantes.",
          "keyPoints": [
            "Un domaine est d’abord fonctionnel, une zone est géographique.",
            "Les vues fonctionnelle, physique et cybersécurité se complètent.",
            "La topologie seule ne prouve ni l’isolation ni les performances temporelles."
          ]
        },
        {
          "id": "n1-ee-2",
          "title": "Anatomie d’un ECU · calcul, transceiver, alimentation et mémoire",
          "content": "Le microcontrôleur exécute le logiciel de commande. Sur la chaîne de communication CAN, le contrôleur de protocole traite les trames et le transceiver fournit l’interface électrique avec le bus. Le TJA1042 illustre cette séparation. Sur le schéma fonctionnel de sa fiche technique, repère TXD et RXD côté logique, puis CANH et CANL côté bus.\n\nUn system basis chip peut regrouper l’alimentation et d’autres fonctions de support. La fiche du NXP UJA1169 documente par exemple une alimentation régulée et un transceiver CAN intégrés. Les fonctions, seuils et états disponibles doivent être confirmés sur la référence et la variante du composant étudié.\n\nLe microcontrôleur peut utiliser de la mémoire intégrée ou des composants externes. Le catalogue Microchip montre notamment des mémoires Flash NOR série utilisant SPI. L’interface de la mémoire décrit la manière dont elle communique. Pour savoir quelles données y sont stockées et avec quelles protections, il faut la documentation de conception de l’ECU.\n\nDans un plan de vérification, sépare les indices liés à l’alimentation, à la logique de commande et au réseau. Pour chaque hypothèse, cherche un point d’observation qui lui est propre. Vérifie enfin les références matérielles et la configuration avec lesquelles la mesure a été réalisée.",
          "keyPoints": [
            "Le transceiver CAN relie l’interface logique au bus physique.",
            "Le schéma du fabricant permet de distinguer les fonctions présentes sur un composant précis.",
            "La fonction et la protection d’une donnée dépendent de l’architecture de mémoire de l’ECU."
          ]
        },
        {
          "id": "n1-ee-3",
          "title": "Sûreté, cybersécurité et services cryptographiques embarqués",
          "content": "ISO 26262-3 situe l’analyse des dangers et l’évaluation des risques dans la phase de concept de la sûreté de fonctionnement. ISO/SAE 21434 traite l’ingénierie du risque cybersécurité au cours du cycle de vie. Dans une revue, rattache l’ASIL à l’analyse et à l’objectif de sûreté concernés. Un nom de domaine, comme le châssis, ne donne pas à lui seul une classification.\n\nUn service de sécurité peut ajouter du traitement sur le chemin d’un message ou changer le comportement en cas d’erreur. Établis d’abord les exigences applicables à ce chemin. Définis ensuite les cas nominaux et dégradés, la mesure de délai et les effets d’un rejet sur les fonctions concernées. Le budget temporel vient des exigences de la fonction étudiée.\n\nUn moteur matériel de sécurité peut fournir des services cryptographiques et de stockage de clés. NXP documente pour le S32K3 un Hardware Security Engine qui prend notamment en charge le stockage de clés et le démarrage sécurisé. Utilise cet exemple pour lire les capacités annoncées, puis vérifie dans la spécification de ton composant quelles fonctions le logiciel applicatif peut demander et sous quelles conditions.\n\nPour tester un mécanisme, formule une exigence observable et indique la preuve qui l’étaye. Par exemple, pour étudier une décision de démarrage, documente la configuration de confiance, le résultat attendu et l’événement mesuré. La présence d’un moteur matériel est un élément de conception à vérifier avec la politique effectivement déployée.",
          "keyPoints": [
            "Les objectifs de sûreté et les objectifs cybersécurité se tracent séparément.",
            "Le budget temporel doit être établi pour la fonction et l’architecture étudiées.",
            "Les capacités d’un moteur de sécurité se vérifient dans la documentation du composant."
          ]
        },
        {
          "id": "n1-ee-4",
          "title": "Débogage embarqué · politique d’accès et cycle de vie",
          "content": "Arm décrit JTAG et SWD parmi les interfaces d’accès de CoreSight. Pour établir la surface de maintenance d’un ECU, commence par relever les interfaces déclarées par les documents techniques et distinguer leurs rôles. Une interface de débogage, une sortie de journalisation et une liaison de mémoire répondent à des besoins différents.\n\nLe risque d’un accès de débogage dépend des permissions réelles, de la configuration et de l’état du produit. Les capacités du module d’accès ne suffisent pas à déterminer ce qu’un utilisateur est autorisé à inspecter dans le système complet. Vérifie la référence, les fonctions documentées et la politique utilisée sur le produit.\n\nPour une revue de sécurité, tiens un tableau par interface et par état du cycle de vie. Indique la finalité, le rôle autorisé, les opérations attendues, les limitations et les preuves de vérification. Pour un appareil de production, examine aussi les besoins de maintenance approuvés et le processus de retour en service.\n\nConfronte ensuite les observations du banc à la politique, sur le matériel de référence autorisé. Si une preuve manque, qualifie le résultat comme indéterminé et demande une vérification ciblée. La conclusion doit décrire l’accès observé et son contexte.",
          "keyPoints": [
            "Les possibilités de débogage dépendent de la référence, de la configuration et de l’état du produit.",
            "Le passage du développement à la production se traduit par des exigences d’accès vérifiables.",
            "Une revue documente les droits attendus, les écarts et les preuves."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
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
              "Prendre en charge la protection des clés et des services cryptographiques embarqués",
              "Remplacer les résistances de terminaison de 120 Ω",
              "Convertir les trames Ethernet en signaux analogiques"
            ],
            "correctOption": 1,
            "explanation": "Un moteur de sécurité peut fournir le stockage de clés et des services cryptographiques. Les fonctions et les permissions précises dépendent du composant et de sa configuration."
          },
          {
            "id": "n1-ee-q3",
            "question": "Dans une architecture E/E zonale, comment sont organisés les calculateurs ?",
            "options": [
              "Un boîtier indépendant est dédié à chaque capteur individuel",
              "Les entrées et sorties sont regroupées selon leur localisation physique",
              "Toutes les communications passent exclusivement par la prise OBD-II",
              "Les bus critiques sont reliés directement au module Bluetooth sans passerelle"
            ],
            "correctOption": 1,
            "explanation": "La zone est un regroupement géographique. Le placement du logiciel et la liaison entre les calculateurs sont des choix de conception."
          },
          {
            "id": "n1-ee-q4",
            "question": "Quel risque faut-il évaluer lorsqu’une interface JTAG ou SWD est disponible sur un ECU de production ?",
            "options": [
              "Il augmente la consommation électrique du véhicule à l’arrêt",
              "Des opérations internes de maintenance ou de débogage pourraient être accessibles au-delà des droits prévus",
              "Il désactive automatiquement le bus CAN-FD",
              "Il empêche le diagnostic OBD-II légal"
            ],
            "correctOption": 1,
            "explanation": "Le risque dépend des droits effectifs, de la configuration et de l’état du produit. La politique de production doit être vérifiée pour la référence étudiée."
          },
          {
            "id": "n1-ee-q5",
            "question": "Quelle interface peut relier un MCU à une mémoire Flash NOR série externe ?",
            "options": [
              "Le bus SPI",
              "La prise HDMI",
              "Le protocole DoIP",
              "Le signal PWM"
            ],
            "correctOption": 0,
            "explanation": "Des familles de mémoires Flash NOR série utilisent SPI ou Quad SPI. La fiche de la référence choisie indique les interfaces réellement prises en charge."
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
          "title": "Anatomie d’une trame CAN classique · du SOF à l’EOF",
          "content": "Suis la transmission du point de vue du contrôleur émetteur, puis de celui des contrôleurs récepteurs. Le schéma montre une trame de données CAN classique au format de base. Clique sur les champs dans l’ordre et explique l’action que chacun déclenche ou rend possible.\n\nDistingue trois niveaux de lecture. Sur le bus, on observe des états dominants et récessifs ainsi que des bits de bourrage. Dans la trame logique, le contrôleur interprète les champs du protocole. Dans l’application, les octets de données prennent un sens grâce à une description des messages, par exemple un DBC. Une capture logicielle de l’identifiant et des octets ne montre pas nécessairement le CRC, l’ACK ou la forme d’onde.",
          "keyPoints": [
            "Pour le format de base, l’identifiant compte 11 bits et une trame de données classique transporte jusqu’à 8 octets.",
            "Le CRC et l’ACK renseignent sur la réception au niveau liaison. Le DBC sert à interpréter le signal applicatif.",
            "Le schéma donne les champs logiques. Le nombre de bits sur le bus dépend aussi du bourrage."
          ]
        },
        {
          "id": "n1-can-3",
          "title": "Arbitrage CAN et délais d’accès au bus",
          "content": "Le CAN permet à plusieurs nœuds de demander le même support de communication. Lorsque deux émetteurs commencent ensemble, leurs contrôleurs observent le niveau du bus à chaque bit d’arbitrage. Si un contrôleur envoie un état récessif et observe un état dominant, il abandonne la compétition et devient récepteur. La trame gagnante continue sur le bus.\n\nPour comparer deux trames de données de base à identifiants distincts, compare les identifiants du bit de poids fort au bit de poids faible. Le premier bit différent détermine l’issue. Un identifiant numériquement inférieur a priorité dans cette comparaison. Le résultat dépend du format des trames et la priorité ne permet pas d’interrompre une trame déjà en cours.\n\nEn validation, sépare la priorité d’arbitrage, le temps d’attente avant émission et la périodicité observée. L’horodatage d’une trame reçue ne donne pas à lui seul le moment où le logiciel émetteur a demandé son envoi. Pour mesurer ces grandeurs, relève le point de mesure, la source d’horodatage et les conditions de trafic.",
          "keyPoints": [
            "Le perdant cesse d’émettre pendant l’arbitrage. La trame gagnante poursuit sa transmission.",
            "La comparaison par valeur numérique est présentée ici pour deux trames de données de base.",
            "Un intervalle anormal entre réceptions appelle une analyse des conditions de mesure avant toute attribution."
          ]
        },
        {
          "id": "n1-can-4",
          "title": "Confinement des erreurs, CAN FD et décodage DBC",
          "content": "Un contrôleur CAN suit ses erreurs d’émission et de réception avec les compteurs TEC et REC. Un nœud devient Error Passive si l’un atteint 128. En CAN classique, un nœud devient Bus-Off si son TEC atteint 256. En Bus-Off, il cesse de participer au trafic. L’analyse d’un incident commence par relever l’état du contrôleur et les conditions de capture.\n\nLe CAN FD distingue le débit nominal et le débit de la phase de données. BRS commande le changement éventuel. Commence par manipuler le DLC et BRS dans le premier exercice. Ensuite, passe du champ de données à un signal métier en utilisant le DBC et une trame d’entraînement du TP CAN.",
          "keyPoints": [
            "Le compteur TEC renseigne sur les erreurs d’émission, le compteur REC sur celles de réception.",
            "En CAN FD, les codes DLC de 9 à 15 correspondent aux longueurs 12, 16, 20, 24, 32, 48 et 64 octets.",
            "Pour un signal signé, interprète le mot brut avant d’appliquer le facteur et l’offset."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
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
          "title": "ISO-TP · Lire et réassembler un échange CAN",
          "content": "ISO-TP transporte un message de diagnostic sur CAN. Dans le cas simple du CAN classique avec adressage normal, une Single Frame transporte jusqu’à sept octets de données ISO-TP dans une trame de huit octets. Au-delà, un First Frame annonce la longueur, des Consecutive Frames portent la suite, et le récepteur utilise un Flow Control pour encadrer l’émission.\n\nCommence par identifier les directions. Lis le type de chaque trame, puis valide la longueur annoncée et la continuité des segments de la réponse. Les octets de contrôle et de Flow Control ne font pas partie du message UDS. Dans la capture guidée, suis ensuite le premier échange du début à la fin.",
          "keyPoints": [
            "Le transport ISO-TP sépare longueur, séquence et charge utile.",
            "Le Flow Control vient du destinataire du message segmenté.",
            "Une capture interrompue laisse le verdict applicatif indéterminé."
          ]
        },
        {
          "id": "n1-diag-3",
          "title": "UDS · Lire un service, une réponse et son code de raison",
          "content": "UDS travaille au niveau applicatif. Lorsque la réponse ISO-TP est complète, lis le SID avant d’interpréter les autres octets. Pour ReadDataByIdentifier, le SID de requête est 0x22 et celui de réponse positive est 0x62. Le DID désigne l’enregistrement demandé. La signification des octets de valeur dépend de sa définition.\n\nUne réponse négative UDS commence par 0x7F. L’octet suivant rappelle le SID de la requête et le troisième est le NRC, ou code de raison. Pour ReadDataByIdentifier, AUTOSAR donne notamment le code 0x31, Request Out Of Range, dans certains cas où aucun des DID demandés n’est lisible selon la configuration. Ce code ne suffit pas à retrouver à lui seul la cause exacte.\n\nDans un compte rendu, cite le message reconstitué et le niveau auquel tu conclus. Signale séparément un transport incomplet, une erreur de séquence et une réponse négative observée.",
          "keyPoints": [
            "Le SID identifie le service, le DID identifie l’enregistrement demandé.",
            "0x7F introduit la réponse négative. Le NRC est un autre octet.",
            "Un verdict UDS nécessite une réponse applicative reconstituée."
          ]
        },
        {
          "id": "n1-diag-4",
          "title": "DoIP · Séparer en-tête, acquittement et résultat UDS",
          "content": "DoIP transporte des messages de diagnostic sur IP. Le port enregistré pour la découverte est le 13400 sur UDP. Le port enregistré pour les données DoIP est le 13400 sur TCP. Le scénario du cours commence avec des octets déjà extraits d’un flux TCP établi.\n\nTCP fournit un flux d’octets ordonné. Un segment TCP peut n’apporter qu’une partie d’un message DoIP ou contenir les octets de plusieurs messages. Avant d’interpréter la charge utile, repère l’en-tête générique de huit octets et attends le nombre d’octets indiqué par sa longueur.\n\nDans un message de diagnostic, les adresses logiques DoIP précèdent le message UDS. Un acquittement DoIP se rapporte au transport du message. Un verdict sur le service de diagnostic demande d’observer la réponse UDS. Dans une capture interrompue, distingue le résultat établi du résultat qui reste indéterminé.",
          "keyPoints": [
            "Un message DoIP commence par une version, son complément, un type et une longueur de charge.",
            "La longueur porte sur les octets qui suivent l’en-tête générique.",
            "Une confirmation au niveau DoIP et une réponse UDS relèvent de couches différentes."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n1-diag-q1",
            "question": "Comment interpréter le message UDS complet 7F 22 31 ?",
            "options": [
              "Réponse positive au service 0x22",
              "Réponse négative au service 0x22 avec le NRC 0x31 (Request Out Of Range)",
              "Premier segment ISO-TP d’un message de 31 octets",
              "Réponse négative au service 0x31 avec le NRC 0x22"
            ],
            "correctOption": 1,
            "explanation": "0x7F introduit la réponse négative, 0x22 rappelle le service demandé et 0x31 est le NRC Request Out Of Range."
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
            "question": "Quel champ désigne l’enregistrement demandé par ReadDataByIdentifier ?",
            "options": [
              "Le SID",
              "Le compteur de séquence ISO-TP",
              "Le DID",
              "Le NRC"
            ],
            "correctOption": 2,
            "explanation": "Le SID indique le service ReadDataByIdentifier. Le DID identifie l’enregistrement que le client veut lire."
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
          "title": "LIN · Lire une trame et suivre son calendrier",
          "content": "LIN est un bus série monofilaire à planification centralisée. Le coordinateur choisit quand ouvrir un créneau et transmet l’en-tête. Pour les trames inconditionnelles illustrées ici, la configuration désigne un éditeur pour chaque réponse. Cet éditeur peut être un autre nœud ou le coordinateur lui-même.\n\nObserve le Break, la synchronisation 0x55 puis l’identifiant protégé, ou PID. Dans la réponse, les données et le checksum sont transmis par l’éditeur. La longueur et le modèle de checksum dépendent de la configuration de la trame. Le checksum renforcé utilise notamment le PID dans son calcul.\n\nPour analyser une trace, compare le créneau prévu à ce qui est visible au point de mesure. Un en-tête observé sans réponse est un constat différent d’un créneau sans en-tête visible. Une trace seule ne permet pas d’attribuer la cause à un composant.",
          "keyPoints": [
            "Le coordinateur envoie les en-têtes selon le calendrier actif.",
            "L’identifiant protégé contient six bits d’identifiant et deux bits de parité.",
            "L’éditeur de la réponse et son format sont définis dans la configuration de la trame."
          ]
        },
        {
          "id": "n1-bus-2",
          "title": "FlexRay · Lire le cycle, les créneaux et les canaux A/B",
          "content": "FlexRay organise les transmissions dans un calendrier cyclique. Le segment statique et le Network Idle Time (NIT) sont obligatoires. Le segment dynamique et la fenêtre de symboles sont facultatifs. Les durées dépendent de la configuration du réseau.\n\nDans le segment statique, le TDMA attribue des créneaux de durée fixe. Pour une allocation valide, les émetteurs utilisent les créneaux, canaux et cycles qui leur sont assignés. Une trame peut être planifiée à chaque cycle ou selon une répétition. Dans le segment dynamique, les occasions de transmission s’appuient sur des minislots. Une émission peut occuper plusieurs minislots, ce qui décale les occasions suivantes à l’intérieur du segment.\n\nPour comparer une trace au calendrier, relève le numéro de cycle, le créneau, le canal et la répétition attendue. Selon sa configuration, une trame peut être prévue sur A, sur B ou sur les deux canaux. Si une observation manque, précise le canal et le créneau, puis vérifie le périmètre de mesure avant d’attribuer une cause.",
          "keyPoints": [
            "Les créneaux TDMA du segment statique ont une durée fixe.",
            "Le segment dynamique et la fenêtre de symboles sont facultatifs. Le NIT termine le cycle.",
            "La présence attendue se vérifie par cycle, créneau et canal."
          ]
        },
        {
          "id": "n1-bus-3",
          "title": "Ethernet automobile · Lire une trame et vérifier son VLAN",
          "content": "Sépare la couche physique du format de trame. Les PHY 100BASE-T1 et 1000BASE-T1 utilisent une seule paire. Ils assurent la liaison physique. Les champs MAC de destination, MAC de source et EtherType se lisent au niveau liaison. Le type de PHY doit être vérifié dans la configuration ou la documentation du matériel.\n\nSur une trame étiquetée, 802.1Q ajoute un tag entre la MAC source et l’EtherType de la charge utile. Le VID indique le VLAN porté par ce tag. Le champ PCP porte une information de priorité. Dans ce cours, on lit l’adresse de destination, l’adresse source, le tag et l’EtherType avant de descendre vers le paquet IPv4 et le datagramme UDP.\n\nPour vérifier la segmentation, associe chaque flux au VLAN attendu au point de mesure. Un tag vu avec un VID différent est un écart par rapport au plan. Un tag absent est un constat sur la capture. Selon le chemin et l’interface de capture, l’étiquette peut ne pas être visible.\n\nMACsec (IEEE 802.1AE) répond à un autre besoin. Il protège les communications au niveau MAC, avec contrôle d’intégrité et, si configurée, confidentialité. Le tag VLAN décrit la segmentation. Sa présence ne démontre pas que la liaison est protégée par MACsec.",
          "keyPoints": [
            "100BASE-T1 et 1000BASE-T1 décrivent des couches physiques sur une paire.",
            "L’EtherType décrit la charge utile. Le VID est un champ du tag VLAN.",
            "Compare le VLAN attendu et le tag observé en tenant compte du point de capture."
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
        "passingScore": 90,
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
          "title": "Passerelles · Distinguer routage, segmentation et filtrage",
          "content": "Une passerelle relie des segments et peut relayer des unités de données entre eux. Une route décrit où une donnée peut être acheminée. Une politique de filtrage précise quels échanges sont permis dans un contexte donné. Les deux décisions doivent être vérifiées pour la plateforme étudiée.\n\nCommence par la matrice de flux. Pour chaque échange, consigne le segment d’origine, le segment de destination, le service, le sens et le mode de fonctionnement. Justifie chaque autorisation. Dans le scénario de cette leçon, tout flux qui ne correspond à aucune autorisation est refusé.\n\nUne politique de passerelle doit être vérifiée au point où le flux franchit la frontière. Repère la décision attendue, la décision enregistrée et ce qui est effectivement visible en sortie.",
          "keyPoints": [
            "Le routage indique une destination. La politique décrit les conditions d’autorisation.",
            "Une autorisation est liée au sens du flux et au contexte.",
            "Le journal et la mesure de sortie répondent à deux questions distinctes."
          ]
        },
        {
          "id": "n1-gw-2",
          "title": "Autoriser un flux selon son contexte, sa fréquence et son format",
          "content": "Une liste d’autorisations borne les flux admissibles. Elle peut prendre en compte le segment d’entrée et de sortie, le service et l’état de fonctionnement. Une limite de fréquence borne le nombre de relais dans une fenêtre définie. Elle ne vérifie ni l’identité de l’émetteur ni la fraîcheur du message.\n\nUne vérification de plausibilité compare la valeur ou le contexte à une exigence du véhicule. Documente l’origine et l’état des informations utilisées par la règle. Prévois le comportement quand l’un de ces états est indisponible ou incohérent.\n\nDans un test, couvre une requête autorisée, la même demande hors contexte et les valeurs proches des limites. Mesure aussi le délai ajouté au trafic acceptable. Les seuils et les conditions sont propres au système testé.",
          "keyPoints": [
            "Les contrôles de direction, de fréquence et de plausibilité répondent à des objectifs distincts.",
            "Les seuils sont justifiés par les exigences du véhicule.",
            "La vérification couvre les acceptations attendues et les refus attendus."
          ]
        },
        {
          "id": "n1-gw-3",
          "title": "Frontières de confiance et preuves de traversée",
          "content": "Trace les segments et les chemins entre eux. Pour chaque frontière, relève les interfaces, les flux nécessaires et leurs conditions. Documente les points de mesure utilisables pour suivre une même observation de l’entrée vers la sortie.\n\nPour comparer un journal et une capture, relève leur horloge, la fenêtre observée et le lien entre les événements. Une décision enregistrée exprime l’état du contrôle à son point d’exécution. Une capture décrit les octets ou événements visibles à son point de mesure.\n\nSi le journal et la capture divergent, consigne d’abord le fait vérifiable. Vérifie ensuite les horloges, l’identifiant de corrélation et le périmètre de capture. Le rapport doit séparer l’observation et l’explication que les preuves permettent de soutenir.",
          "keyPoints": [
            "La segmentation se documente avec les flux, les frontières et leurs contrôles.",
            "Un journal d’autorisation ne confirme pas à lui seul l’acheminement en sortie.",
            "Une incohérence demande une vérification des sources de mesure avant attribution."
          ]
        },
        {
          "id": "n1-gw-4",
          "title": "Valider une passerelle sur un banc SIL ou HIL",
          "content": "Un essai SIL porte sur un logiciel exécuté dans un environnement simulé. Un essai HIL incorpore du matériel dans la boucle et le relie à un environnement de test. Décris ce qui est réellement en boucle et les propriétés que l’essai peut observer.\n\nDéfinis pour chaque scénario une règle de référence et un verdict attendu. Observe la décision et la sortie sur des points identifiés. Consigne l’état initial, la version de la politique et la méthode de corrélation. Compare les délais des flux permis aux exigences lorsqu’un critère temporel existe.\n\nLe banc doit permettre des vérifications répétables. Pour établir la robustesse d’une conclusion, précise le jeu d’essais, les conditions couvertes et les limites de représentation du banc.",
          "keyPoints": [
            "Identifie le logiciel, le matériel et les éléments simulés dans le banc.",
            "Vérifie simultanément les refus attendus et le passage des flux légitimes.",
            "Le verdict est associé à une exigence et à une preuve mesurée."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n1-gw-q1",
            "question": "Quelle règle applique la politique du TP si aucune autorisation ne correspond au flux ?",
            "options": [
              "Autoriser si le protocole est connu.",
              "Refuser le flux par défaut.",
              "Autoriser si la destination figure dans la table de routage.",
              "Autoriser si aucun événement de journal n’est disponible."
            ],
            "correctOption": 1,
            "explanation": "La liste définit les échanges permis dans ce scénario. Tout flux hors de cette liste est refusé."
          },
          {
            "id": "n1-gw-q2",
            "question": "Le journal indique « Autoriser » et aucun événement corrélé n’est visible en sortie. Quel constat peut-on établir ?",
            "options": [
              "L’acheminement est confirmé.",
              "La décision est observée dans le journal, et l’acheminement reste non confirmé.",
              "La passerelle a forcément refusé le flux.",
              "Le capteur de sortie est forcément défaillant."
            ],
            "correctOption": 1,
            "explanation": "Le journal et la capture couvrent des étapes différentes. L’absence d’observation impose de vérifier le point de mesure et la corrélation."
          },
          {
            "id": "n1-gw-q3",
            "question": "À quoi sert une limite de fréquence sur un flux autorisé ?",
            "options": [
              "À authentifier l’émetteur.",
              "À borner le nombre de relais dans une fenêtre mesurée.",
              "À garantir la fraîcheur de chaque message.",
              "À remplacer le contrôle du sens du flux."
            ],
            "correctOption": 1,
            "explanation": "La limite borne le trafic relayé. D’autres mécanismes traitent l’identité, la fraîcheur et la direction."
          },
          {
            "id": "n1-gw-q4",
            "question": "Comment traiter une condition de contexte indisponible lors d’une décision de filtrage ?",
            "options": [
              "Appliquer le comportement défini pour cet état et le tester.",
              "Présumer le mode Maintenance.",
              "Ignorer la condition si l’adresse est connue.",
              "Réutiliser la dernière décision pour toutes les requêtes."
            ],
            "correctOption": 0,
            "explanation": "Le comportement en état indisponible doit être explicite dans la politique et couvert par les essais."
          },
          {
            "id": "n1-gw-q5",
            "question": "Quelles observations utiliser pour valider une règle sur un banc SIL ou HIL ?",
            "options": [
              "Le journal seul.",
              "La décision enregistrée, la sortie observée et l’exigence applicable.",
              "Le nombre d’outils utilisés.",
              "Le type de banc seul."
            ],
            "correctOption": 1,
            "explanation": "Le verdict se rattache à une exigence et à des preuves identifiées, dont les observations qui montrent l’effet de la décision."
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
          "title": "ISO/SAE 21434 · Relier le cycle de vie et les preuves",
          "content": "ISO/SAE 21434 fournit un cadre d’ingénierie pour gérer les risques de cybersécurité des systèmes électriques et électroniques des véhicules. Le périmètre couvre notamment le concept, le développement, la production, l’exploitation, la maintenance et le retrait.\n\nPour une règle de passerelle, conserve une chaîne de références. La TARA justifie le traitement, l’exigence décrit le comportement attendu, et le rapport d’essai confirme les cas observés. Lorsque le logiciel ou sa configuration change, examine si les preuves couvrent encore la nouvelle version.",
          "keyPoints": [
            "Documente la traçabilité du risque jusqu’à la preuve.",
            "Rattache le verdict à une version et à des hypothèses de fonctionnement."
          ]
        },
        {
          "id": "n2-normes-2",
          "title": "Assurance cybersécurité · Définir des preuves suffisantes",
          "content": "Précise d’abord l’affirmation que l’équipe doit démontrer, puis les activités qui peuvent l’étayer. Le plan de vérification indique le périmètre, les versions, les critères, les essais et les limites. Si le projet emploie des niveaux d’assurance, documente le référentiel et la méthode suivie pour définir les activités associées.\n\nPour valider le filtrage de la passerelle, il faut vérifier les refus attendus et le maintien des échanges permis. Consigne les écarts et justifie toute réutilisation de rapports d’une ancienne version. Une couverture démontrée sur le banc du fournisseur se situe dans les conditions documentées de ce banc.",
          "keyPoints": [
            "Le niveau de confiance repose sur les preuves pertinentes et leurs limites.",
            "Vérifie le lien entre les résultats, la configuration et les exigences."
          ]
        },
        {
          "id": "n2-normes-3",
          "title": "Coordonner la sûreté de fonctionnement et la cybersécurité",
          "content": "ISO 26262 traite la sûreté de fonctionnement, notamment la phase de concept et l’analyse des dangers. ISO/SAE 21434 traite le risque de cybersécurité. Ces démarches peuvent examiner le même comportement à partir d’exigences et de preuves différentes.\n\nAvant de modifier un filtrage, vérifie quelles fonctions et quels flux doivent rester disponibles et dans quels modes. Les équipes documentent le comportement de référence et les effets indésirables à éviter. L’état ou le mode dégradé à retenir dépend du système et de ses exigences sûreté.\n\nDans le cas du cours, vérifie que la lecture d’état est refusée en mode Normal et qu’elle reste disponible en Maintenance sur la route étudiée. Associe chaque observation à son exigence et documente les autres conditions à examiner.",
          "keyPoints": [
            "Consigne les effets d’une mesure de cybersécurité sur les fonctions du véhicule.",
            "Vérifie les exigences sûreté et cybersécurité avec les équipes concernées."
          ]
        },
        {
          "id": "n2-normes-4",
          "title": "Constructeur et fournisseur · Rédiger l’accord d’interface",
          "content": "Lorsque des activités de cybersécurité sont réparties entre organisations, décris qui produit chaque livrable, qui le reçoit, le contexte et son critère d’acceptation. Répartis la mise en œuvre, les essais du fournisseur, les essais d’intégration et le suivi des écarts. Le scénario présente une répartition fictive à examiner.\n\nUne nomenclature logicielle, ou SBOM, aide à identifier des composants et leurs versions. Pour qualifier un avis de vulnérabilité, rapproche cette information de la version livrée et du contexte d’emploi. La présence d’un composant ouvre une vérification de l’affectation et des conditions pertinentes.\n\nPour préparer l’acceptation de la passerelle, relie le rapport fournisseur à la version candidate. Documente les résultats du véhicule intégré, les hypothèses qui restent ouvertes et la personne qui prend la décision.",
          "keyPoints": [
            "Relie chaque livrable à sa version, à son responsable et à sa preuve.",
            "Trace les écarts depuis leur signalement jusqu’à la décision de clôture."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-normes-q1",
            "question": "Quel périmètre couvre l’ingénierie de cybersécurité dans ISO/SAE 21434 ?",
            "options": [
              "Uniquement le premier essai du calculateur.",
              "Les activités relatives au risque de cybersécurité au cours du cycle de vie.",
              "Uniquement la configuration du réseau.",
              "Uniquement la mise au rebut."
            ],
            "correctOption": 1,
            "explanation": "Le cadre couvre plusieurs phases, du concept jusqu’aux activités de retrait."
          },
          {
            "id": "n2-normes-q2",
            "question": "Quel élément renforce la confiance dans le résultat de vérification ?",
            "options": [
              "Un verdict sans référence à la livraison.",
              "Des essais reliés à une exigence, une version, un périmètre et des critères.",
              "Le nombre de documents transmis seul.",
              "La seule présence d’une règle de filtrage configurée."
            ],
            "correctOption": 1,
            "explanation": "Les preuves étayent un résultat dans un périmètre documenté. Le lecteur peut vérifier les exigences et le contexte couverts."
          },
          {
            "id": "n2-normes-q3",
            "question": "Avant de modifier un filtrage de passerelle, que vérifient ensemble les équipes de sûreté et de cybersécurité ?",
            "options": [
              "La longueur des intitulés du rapport.",
              "Les flux qui doivent rester disponibles et les effets de la mesure dans les modes concernés.",
              "Le choix d’un même verdict dans toutes les situations.",
              "L’affichage du nom de la version uniquement."
            ],
            "correctOption": 1,
            "explanation": "La mesure doit être examinée par rapport aux fonctions, aux modes du véhicule et aux exigences applicables."
          },
          {
            "id": "n2-normes-q4",
            "question": "Quel document permet de répartir les activités et les livrables de cybersécurité entre constructeur et fournisseur ?",
            "options": [
              "Le journal brut du véhicule.",
              "L’accord d’interface cybersécurité.",
              "Le planning des réunions seul.",
              "L’inventaire des VLAN."
            ],
            "correctOption": 1,
            "explanation": "L’accord précise les activités, les responsabilités, les livrables et les modalités d’acceptation et de suivi."
          },
          {
            "id": "n2-normes-q5",
            "question": "Comment exploiter une SBOM lors de la qualification d’un avis portant sur un composant logiciel ?",
            "options": [
              "En déduisant à elle seule l’impact observé sur le véhicule.",
              "En identifiant les composants et versions de la livraison, puis en vérifiant leur contexte d’emploi.",
              "En remplaçant les rapports d’intégration par la liste des composants.",
              "En considérant que toutes les versions du composant sont concernées."
            ],
            "correctOption": 1,
            "explanation": "La SBOM facilite l’inventaire. La qualification tient aussi compte de la version et de l’utilisation du composant."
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
          "title": "ONU R155 · Distinguer le CSMS et le type de véhicule",
          "content": "Le règlement ONU nº 155 porte sur la cybersécurité des véhicules et le système de management de la cybersécurité, ou CSMS. Dans une revue, distingue les éléments qui démontrent le fonctionnement du CSMS et ceux qui portent sur un type de véhicule particulier.\n\nUne procédure décrit comment l’organisation prévoit de gérer le risque. Des enregistrements et des décisions permettent d’examiner sa mise en œuvre. Pour un type de véhicule, rattache l’analyse de risque, la mesure et le résultat d’essai à la configuration évaluée.\n\nLe certificat de conformité du CSMS relève du système de management. Pour conclure sur l’homologation d’un type, il faut examiner le dossier et la décision qui s’y rapportent.",
          "keyPoints": [
            "Vérifie le périmètre et la version de chaque pièce.",
            "Le dossier du type de véhicule relie les risques aux mesures et aux essais."
          ]
        },
        {
          "id": "n2-unece-2",
          "title": "ONU R155 · Utiliser l’annexe 5 dans une revue de risque",
          "content": "L’annexe 5 recense des menaces et vulnérabilités ainsi que des mesures associées. Elle fournit des éléments à considérer lors de l’évaluation des risques et du choix des mesures. La partie A porte sur les menaces et vulnérabilités. La partie B décrit des mesures visant les types de véhicules, et la partie C des mesures visant des éléments situés hors du véhicule, comme le système d’information distant.\n\nDans un dossier, explique comment les éléments pertinents ont été pris en compte, puis relie chaque décision à une mesure. Pour le cas de la passerelle, conserve le lien entre le risque TARA, l’exigence de séparation et les résultats obtenus dans les modes testés.\n\nIndique les limites de couverture des essais. Une mesure observée sur une route et dans deux modes ne suffit pas à établir son comportement sur d’autres routes.",
          "keyPoints": [
            "Relie la revue de l’annexe 5 au périmètre du type examiné.",
            "Documente la trace entre risque, mesure et résultat d’essai."
          ]
        },
        {
          "id": "n2-unece-3",
          "title": "ONU R156 · Relier la mise à jour à sa version et à sa configuration",
          "content": "Le règlement ONU nº 156 porte sur les mises à jour logicielles et le système de management des mises à jour, ou SUMS. Dans une revue, identifie la version cible et les configurations concernées. Examine les éléments qui étayent leur compatibilité et les effets de la mise à jour.\n\nLe RXSWIN est un identifiant logiciel associé à un règlement d’homologation, lorsqu’il est utilisé dans le périmètre concerné. Pour interpréter un relevé logiciel, vérifie le lien entre l’identifiant, les versions visées et la configuration du véhicule.\n\nLes preuves de mise à jour couvrent notamment les protections d’authenticité et d’intégrité, ainsi que les conditions d’exécution sûres applicables. Si un rapport concerne une version antérieure, demande les éléments qui couvrent la cible ou une justification documentée de sa réutilisation.",
          "keyPoints": [
            "Associe les essais à la version et à la configuration visées.",
            "Distingue l’état logiciel observé des conclusions de compatibilité."
          ]
        },
        {
          "id": "n2-unece-4",
          "title": "R155 et R156 · Construire une revue de preuves",
          "content": "Une analyse conduite avec ISO/SAE 21434 peut fournir des éléments utiles à une revue des risques et mesures. Relie chaque pièce à une affirmation, puis identifie le texte et le périmètre auxquels elle se rapporte. Une mise à jour peut faire l’objet d’une revue R156 et traiter un risque dont le suivi relève de R155.\n\nPour les essais de la passerelle, la fiche TARA fournit l’exigence et le dossier d’essai renseigne la décision enregistrée et la mesure de sortie. Pour le dossier de mise à jour, compare la version du rapport à la version cible et relève l’identifiant de configuration.\n\nRédige un constat précis. Indique ce que la pièce étaye, la limite de l’essai et le complément à demander. Pour un dossier réel, vérifie l’édition du texte et son applicabilité au type et au marché concernés.",
          "keyPoints": [
            "Le dossier relie chaque affirmation à une pièce et à son périmètre.",
            "Une preuve d’essai et une preuve de processus répondent à des questions différentes."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-unece-q1",
            "question": "Quel document relève du système de management de la cybersécurité dans le cadre de l’ONU R155 ?",
            "options": [
              "Le certificat de conformité du CSMS.",
              "Le relevé de version d’un calculateur après une mise à jour.",
              "La liste des adresses réseau du banc.",
              "Le résultat d’un seul essai sur une passerelle."
            ],
            "correctOption": 0,
            "explanation": "Le certificat de conformité porte sur le CSMS. Les pièces du type de véhicule étayent un périmètre distinct."
          },
          {
            "id": "n2-unece-q2",
            "question": "Quel identifiant associe des informations logicielles à un règlement d’homologation, lorsqu’il est utilisé ?",
            "options": [
              "Le VIN.",
              "Le RXSWIN.",
              "Le compteur TEC.",
              "L’identifiant de VLAN."
            ],
            "correctOption": 1,
            "explanation": "Le RXSWIN sert à identifier les informations logicielles liées à un règlement donné dans le périmètre applicable."
          },
          {
            "id": "n2-unece-q3",
            "question": "Quelles preuves sont pertinentes pour examiner une mise à jour à distance au titre de l’ONU R156 ?",
            "options": [
              "La date du téléchargement seule.",
              "Les preuves d’authenticité et d’intégrité, ainsi que les conditions d’exécution sûres applicables.",
              "Le numéro de série de l’outil de lecture seul.",
              "Une liste des versions sans rapport d’essai."
            ],
            "correctOption": 1,
            "explanation": "La revue distingue les protections de la mise à jour, son périmètre et les conditions d’exécution applicables."
          },
          {
            "id": "n2-unece-q4",
            "question": "Quel est le rôle de l’annexe 5 du règlement ONU R155 ?",
            "options": [
              "Définir les commandes du banc d’essai.",
              "Fournir des menaces, des vulnérabilités et des mesures à considérer dans la revue du risque.",
              "Remplacer l’analyse du type de véhicule par une liste unique.",
              "Définir la numérotation des versions logicielles."
            ],
            "correctOption": 1,
            "explanation": "Les éléments de l’annexe 5 alimentent l’évaluation du risque et le choix de mesures pour le périmètre étudié."
          },
          {
            "id": "n2-unece-q5",
            "question": "Comment utiliser une fiche TARA dans une revue R155 et R156 ?",
            "options": [
              "La joindre comme preuve unique pour tous les objectifs.",
              "Relier l’analyse de risque aux preuves pertinentes et vérifier séparément les éléments propres à la version mise à jour.",
              "Étendre un résultat d’essai à toutes les configurations.",
              "Déduire la compatibilité d’une mise à jour à partir du certificat CSMS."
            ],
            "correctOption": 1,
            "explanation": "La fiche apporte un raisonnement de risque. Le dossier de mise à jour doit aussi établir la version, la configuration et les preuves qui lui sont propres."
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
          "title": "TARA · Délimiter le périmètre et identifier les actifs",
          "content": "Décris le système étudié, ses fonctions, ses interfaces et ses dépendances. La définition du périmètre fournit des entrées pour l’analyse. Pour la passerelle de cet exercice, on analyse la lecture d’état entre Atelier et Commande, dans un seul sens et dans deux modes.\n\nUn actif est ce qui a de la valeur dans ce périmètre. Précise la propriété concernée, par exemple la confidentialité, l’intégrité ou la disponibilité. La fiche du TP protège la confidentialité des états internes fournis par un service de lecture.",
          "keyPoints": [
            "Consigne la direction du flux et les hypothèses de fonctionnement.",
            "Identifie la propriété à protéger pour chaque actif."
          ]
        },
        {
          "id": "n2-tara-2",
          "title": "Décrire le dommage et justifier son impact",
          "content": "Le scénario de dommage décrit la conséquence lorsqu’une propriété de cybersécurité est compromise. Pour le cas étudié, le dommage est une divulgation à un destinataire non autorisé. Décris qui subit la conséquence et dans quelles conditions.\n\nLes catégories d’impact abordées dans le module sont la sûreté, les conséquences financières, opérationnelles et sur la vie privée (Safety, Financial, Operational, Privacy). Relie la cotation aux critères applicables dans le projet et conserve les justifications. Lorsqu’un dommage peut toucher la sûreté, coordonne l’évaluation avec l’analyse de sûreté concernée.\n\nUne cotation reste liée au scénario et aux hypothèses utilisées. Vérifie les critères avec la documentation du projet avant de comparer les résultats de deux analyses.",
          "keyPoints": [
            "Le dommage décrit une conséquence pour les parties concernées.",
            "Documente les critères et les hypothèses de chaque impact coté."
          ]
        },
        {
          "id": "n2-tara-3",
          "title": "Formuler le scénario de menace et évaluer sa faisabilité",
          "content": "Le scénario de menace décrit ce qui pourrait compromettre la propriété de l’actif. Dans le TP, c’est le relais hors contexte d’une lecture d’état. La divulgation qui pourrait en résulter est le dommage. La formulation doit rendre ce lien vérifiable.\n\nLa faisabilité s’évalue séparément de l’impact. Une approche fondée sur le potentiel d’attaque examine notamment le temps, l’expertise, la connaissance du système, la fenêtre d’opportunité et l’équipement requis. Dans un rapport, cite l’approche choisie et justifie les hypothèses à partir des interfaces et contrôles documentés.\n\nLorsque les preuves sont insuffisantes, consigne l’incertitude. Précise la vérification qui permettrait de mieux établir la faisabilité plutôt que d’extrapoler à partir d’un seul relevé.",
          "keyPoints": [
            "Le scénario de menace décrit un événement pouvant compromettre l’actif.",
            "La faisabilité et l’impact répondent à des questions distinctes."
          ]
        },
        {
          "id": "n2-tara-4",
          "title": "Relier la décision de traitement à une exigence vérifiable",
          "content": "Utilise les résultats d’impact et de faisabilité pour établir une valeur de risque selon la méthode retenue. Documente le choix de traitement. Les options incluent notamment éviter, réduire, partager ou conserver le risque. Une suppression de la fonction exposée est un exemple d’évitement.\n\nLorsque l’équipe décide de réduire le risque, définis un objectif de cybersécurité de haut niveau et traduis-le en exigences vérifiables. Pour la passerelle, l’exigence doit couvrir le refus de la lecture hors maintenance et le maintien de l’échange prévu pendant la maintenance.\n\nAssocie chaque obligation à un essai et à un verdict. La preuve doit préciser le périmètre couvert, les observations corrélées et les situations qui restent à vérifier.",
          "keyPoints": [
            "Consigne la méthode de cotation et la justification du traitement.",
            "Un objectif se décline en comportement mesurable et en preuves associées."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-tara-q1",
            "question": "Quel travail prépare l’identification des actifs dans le cas de la passerelle étudiée ?",
            "options": [
              "Déployer immédiatement un pare-feu sur le bus LIN",
              "Définir l’item (Item Definition) en délimitant son architecture, ses frontières et ses flux de données",
              "Calculer la somme de contrôle CRC-15",
              "Choisir le verdict du banc avant de définir le périmètre"
            ],
            "correctOption": 1,
            "explanation": "La définition de l’élément étudié fournit le contexte, les interfaces et les flux utiles pour identifier les actifs."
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
            "question": "Quels critères peut-on utiliser dans une évaluation de faisabilité fondée sur le potentiel d’attaque ?",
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
          "title": "VSOC · Qualifier une alerte et rapprocher les observations",
          "content": "Un centre de surveillance de sécurité véhicule peut rapprocher les événements remontés par différents systèmes. Pour une revue, consigne la version du véhicule ou du banc, la source et les conditions de collecte. Le règlement ONU R155 couvre notamment les processus de surveillance, de détection et de réponse du CSMS dans le périmètre applicable.\n\nConstruis une chronologie avec les temps bruts et la référence temporelle. Si deux sources ont des horloges différentes, documente le décalage et son incertitude. La corrélation aide à organiser les observations et les hypothèses à vérifier.\n\nSépare l’alerte initiale, les faits établis et la cause confirmée. Le cas de la passerelle montre un refus enregistré et un événement visible en sortie. Il faut examiner la mesure et le chemin du flux avant d’attribuer l’écart.",
          "keyPoints": [
            "Conserve la provenance et le contexte des observations.",
            "Une alerte ouvre un triage. La cause demande des preuves supplémentaires."
          ]
        },
        {
          "id": "n2-csms-2",
          "title": "PSIRT et réponse aux incidents · Préserver, contenir et reprendre",
          "content": "Définis qui pilote l’incident, qui maintient le produit et qui valide les essais. Un PSIRT se concentre sur les vulnérabilités du produit. Il peut coordonner la qualification et le traitement dans son périmètre. Les responsabilités concrètes doivent être établies dans l’organisation.\n\nPréserve les relevés originaux et leur contexte avant d’agir. Décris la mesure de réduction d’impact, son périmètre, la personne qui l’approuve et son retour arrière. Sur un véhicule ou un banc représentatif, tiens compte des fonctions qui doivent rester disponibles.\n\nPour la reprise, relie la décision à des essais et au suivi prévu. Dans le TP, vérifie les flux refusés et les flux légitimes autorisés dans les modes concernés, ainsi que les observations de sortie.",
          "keyPoints": [
            "Préserve les originaux et documente le traitement réalisé sur les copies.",
            "Fonde la reprise sur des essais et une décision consignée."
          ]
        },
        {
          "id": "n2-csms-3",
          "title": "Dossier cybersécurité · Relier incidents, décisions et preuves",
          "content": "Un dossier d’argumentation cybersécurité relie les affirmations aux preuves sur un périmètre défini. Pour un incident, trace l’observation initiale, les hypothèses, les décisions, la mesure retenue et les essais qui vérifient ses effets.\n\nPour une revue avec recul, demande à un évaluateur suffisamment indépendant d’examiner le raisonnement et les pièces. Consigne les intérêts, les écarts, les limites du banc et les décisions restant ouvertes. Vérifie séparément les exigences d’évaluation applicables à ton projet.\n\nLe suivi CSMS associe toute action retenue à un responsable, à une preuve de clôture et à une vérification ultérieure si nécessaire. Un résultat d’essai porte sur les versions et configurations effectivement couvertes.",
          "keyPoints": [
            "Trace la chaîne allant du constat jusqu’à la preuve de clôture.",
            "La revue examine la cohérence des preuves et le périmètre qu’elles couvrent."
          ]
        },
        {
          "id": "n2-csms-4",
          "title": "Fin de vie · Retirer les accès et traiter les données résiduelles",
          "content": "Lors d’un retrait, d’un transfert ou d’un démantèlement, identifie les relations de confiance du composant et les accès encore reconnus. Planifie les autorisations à retirer et traite les justificatifs d’accès conformément à la politique de l’organisation. Lorsque le retrait d’une identité PKI est prévu, la révocation répond au besoin d’invalider le justificatif concerné.\n\nRecense les données et les supports restants. Adapte l’assainissement au support, à la sensibilité et aux exigences de conservation. Un relevé utile précise la décision autorisée, son exécution et la preuve de vérification. Sépare dans ce processus les pièces à préserver pour le suivi d’incident et les données à retirer.",
          "keyPoints": [
            "Définis les accès à retirer, la personne responsable et la preuve attendue.",
            "La conservation puis l’assainissement des données suivent le périmètre et la politique applicables."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n2-csms-q1",
            "question": "Quel rôle joue un VSOC dans le scénario étudié ?",
            "options": [
              "Décider seul du retour en service.",
              "Surveiller et rapprocher les observations de sécurité avant le triage.",
              "Remplacer les mesures réalisées sur le banc.",
              "Gérer uniquement les versions des documents."
            ],
            "correctOption": 1,
            "explanation": "La surveillance permet de repérer des écarts. Le triage et l’analyse des sources étayent la suite."
          },
          {
            "id": "n2-csms-q2",
            "question": "Quel dossier relie les affirmations de cybersécurité et les preuves qui les soutiennent ?",
            "options": [
              "Un inventaire des adresses réseau.",
              "Le dossier d’argumentation cybersécurité, ou Cybersecurity Case.",
              "La liste des alertes non triées.",
              "Le catalogue des outils de validation."
            ],
            "correctOption": 1,
            "explanation": "Le dossier d’argumentation relie les affirmations, les résultats d’essai et leur périmètre."
          },
          {
            "id": "n2-csms-q3",
            "question": "Quelle pratique aide à prendre du recul lors de la revue des preuves ?",
            "options": [
              "Faire examiner les preuves et leurs limites par un évaluateur suffisamment indépendant.",
              "Faire valider la conclusion avant de collecter les pièces.",
              "Ignorer les écarts encore ouverts.",
              "Confondre les résultats de revue et les observations du banc."
            ],
            "correctOption": 0,
            "explanation": "L’indépendance de la revue aide à examiner les hypothèses, le périmètre et la cohérence des preuves."
          },
          {
            "id": "n2-csms-q4",
            "question": "Quel est le but de la révocation d’un justificatif PKI lorsque l’identité d’un composant est retirée ?",
            "options": [
              "Modifier les horodatages des journaux.",
              "Faire en sorte que le justificatif retiré ne soit plus reconnu selon la politique de confiance.",
              "Effacer automatiquement toutes les données du composant.",
              "Clore les essais de reprise."
            ],
            "correctOption": 1,
            "explanation": "La révocation concerne le justificatif de confiance. Le traitement des données et les preuves de retrait font l’objet d’actions distinctes."
          },
          {
            "id": "n2-csms-q5",
            "question": "Quelle équipe se concentre sur la réception, la qualification et le traitement des vulnérabilités du produit ?",
            "options": [
              "Le PSIRT, Product Security Incident Response Team.",
              "L’équipe responsable du planning de fabrication.",
              "Le support clientèle seul.",
              "L’équipe chargée du matériel de mesure uniquement."
            ],
            "correctOption": 0,
            "explanation": "Le PSIRT se concentre sur les risques liés aux vulnérabilités des produits et coordonne leur traitement dans son périmètre."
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
        description: "Recouper les services, les journaux et les états d’interface pour produire un diagnostic Linux reproductible.",
        estimatedMinutes: 55,
        recommendedPrerequisites: ["n2-tara"],
        lessons: [
          lesson("n3-linux-l1", "Services, interfaces et journaux", "Un relevé d’interface décrit un état à un instant donné. Le journal peut indiquer quelle interface un service a sélectionnée et quand il a ouvert une mesure. La capture décrit le trafic observé sur ce périmètre.\n\nPour comparer les pièces, conserve le nom de l’interface, le démarrage, la base de temps et les filtres. Une interface vcan permet d’observer des échanges CAN virtuels sur un banc sans contrôleur CAN physique. L’absence d’une trame dans un fichier appelle d’abord la vérification du périmètre mesuré.", ["Repère l’interface réellement observée.", "Sépare état instantané, activité du service et trafic capturé.", "Vérifie que les horodatages sont comparables."]),
          lesson("n3-linux-l2", "Permissions et identité du service", "Documente le compte du service et les accès nécessaires aux fichiers, interfaces et journaux. Dans systemd, les paramètres d’exécution peuvent définir l’identité du processus et borner ses privilèges.\n\nAvant de modifier ces droits, reproduis le problème sur le banc et relève les refus d’accès pertinents. Une interface visible dans un relevé système ne prouve pas qu’un service donné l’utilise ou qu’il possède tous les accès requis.", ["Vérifie les droits effectifs du processus.", "Applique le moindre privilège.", "Associe tout refus d’accès à une trace et à une opération précise."]),
          lesson("n3-linux-l3", "Diagnostiquer puis vérifier un changement", "Décris un fait, une hypothèse et une mesure qui permettrait de l’examiner. Dans le scénario, le plan et le journal nomment deux interfaces différentes. Le prochain essai doit observer l’interface attendue pendant une nouvelle exécution documentée.\n\nSi une correction est nécessaire, vérifie sur un banc représentatif que le service remplit toujours ses fonctions. Conserve la configuration initiale, le résultat de l’essai et les conditions de retour arrière.", ["Limite chaque verdict au périmètre mesuré.", "Teste le comportement attendu et les régressions sur le banc.", "Consigne les versions et la prochaine observation."]),
        ],
        quiz: quiz("n3-linux", [
          ["Le journal indique vcan1, tandis que le banc attend le flux sur vcan0. Quel constat est établi ?", ["Le périmètre de la capture diffère du plan.", "Le contrôleur physique est en panne.", "Le flux est absent de tous les réseaux."], 0, "Le journal décrit l’interface sélectionnée. La présence du flux sur vcan0 reste à mesurer."],
          ["Quel principe appliquer au compte du service ?", ["Accorder seulement les droits nécessaires à ses opérations.", "Utiliser un compte partagé pour tous les services.", "Accorder les droits root pour tout diagnostic."], 0, "Le moindre privilège limite les droits aux opérations nécessaires."],
          ["Quelle observation permet de vérifier la présence du flux ?", ["Observer l’interface attendue pendant une nouvelle exécution documentée.", "Relever uniquement son état après le test.", "Relire uniquement la capture de l’autre interface."], 0, "La mesure doit couvrir l’interface, le moment et le flux pertinents."],
        ]),
      },
      {
        id: "n3-socketcan",
        level: 3,
        levelLabel: "Intermédiaire",
        title: "SocketCAN et can-utils",
        description: "Vérifier le périmètre d’une capture CAN sur Linux et expliquer les décisions de filtrage.",
        estimatedMinutes: 60,
        recommendedPrerequisites: ["n3-linux"],
        lessons: [
          lesson("n3-socket-l1", "Délimiter l’observation SocketCAN", "SocketCAN expose les interfaces CAN via la pile réseau de Linux. Une interface vcan permet d’observer des échanges virtuels sur un banc sans contrôleur CAN physique. Pour reproduire la mesure, indique le nom de l’interface et la fenêtre de capture.\n\nVérifie les limites du banc. Une trace virtuelle documente les événements observés par le logiciel. Une conclusion concernant le bus électrique demande des mesures sur le matériel pertinent.", ["Identifie l’interface et le type de banc.", "Distingue échanges virtuels et mesures électriques.", "Documente le début et la fin de la mesure."]),
          lesson("n3-socket-l2", "Comprendre les masques d’identifiant et les indicateurs", "Un filtre SocketCAN compare les bits sélectionnés par son masque. Le masque CAN standard portant sur onze bits peut aussi retenir une trame étendue dont les onze bits de poids faible correspondent.\n\nPour distinguer les deux formats et sélectionner les trames de données, le filtre de cet exercice compare aussi les indicateurs EFF et RTR. Applique ensuite le filtre dans le périmètre temporel et sur l’interface attendue.", ["Compare uniquement les bits désignés par le masque.", "EFF distingue les formats et RTR distingue ici données et requête distante.", "Les bornes temporelles sont une règle distincte du filtre du socket."]),
          lesson("n3-socket-l3", "Tester une sélection hors ligne", "Conserve la capture originale, le plan de mesure et la règle de sélection. Sur une trace d’essai, définis un cas à conserver et un cas à exclure pour chaque critère. Vérifie notamment les bornes de la fenêtre.\n\nDans un rapport, sépare une exclusion par filtre, une autre interface et un temps hors fenêtre. En cas d’absence dans le résultat, remonte à la trace originale et indique les critères qui définissent le périmètre.", ["Documente l’interface, le filtre et les bornes.", "Teste le début inclus et la fin exclue du scénario.", "Préserve la capture originale et justifie les exclusions."]),
        ],
        quiz: quiz("n3-socket", [
          ["Quel périmètre peut couvrir une interface vcan ?", ["Les échanges CAN virtuels du banc.", "Les niveaux électriques du bus physique.", "Les données de toutes les interfaces sans distinction."], 0, "Une interface vcan est virtuelle. L’observation se rapporte à l’interface et au banc concernés."],
          ["Pourquoi inclure les bits EFF et RTR dans le masque strict du TP ?", ["Pour distinguer le format et le type de trame, en plus de l’identifiant.", "Pour choisir une date de fin.", "Pour convertir la charge utile."], 0, "Les bits comparés par le masque permettent d’inclure le format standard et le type données dans la sélection."],
          ["Comment expliquer une trame sur la borne de fin exclue ?", ["Elle est hors fenêtre même si le filtre d’identifiant correspond.", "Elle est retenue si elle porte l’identifiant attendu.", "Elle détermine automatiquement le début de la capture."], 0, "La fenêtre du TP est semi-ouverte. La borne de fin est exclue."],
        ]),
      },
      {
        id: "n3-attacks",
        level: 3,
        levelLabel: "Intermédiaire",
        title: "Analyser les anomalies sur un réseau CAN",
        description: "Établir un constat à partir d’une capture, évaluer les limites de la mesure et choisir la preuve suivante.",
        estimatedMinutes: 75,
        recommendedPrerequisites: ["n3-socketcan"],
        lessons: [
          lesson("n3-attacks-l1", "Mesurer un écart de périodicité", "Commence par une référence écrite pour le mode de fonctionnement observé. Sur un même point de mesure et une même base de temps, soustrais l’horodatage précédent de l’horodatage courant pour le message étudié. Sur un banc fictif, un intervalle de 40 ms dépasse de 18 ms la borne haute d’une exigence de 20 ± 2 ms. Ce calcul porte sur les enregistrements reçus par l’outil. Une perte de capture peut produire le même intervalle visible. Documente l’interface, le filtre, la fenêtre et les éventuels compteurs de pertes avant de rechercher la cause.", ["Expliciter le mode et la tolérance.", "Citer les deux horodatages et montrer le calcul.", "Contrôler les limites de la capture."]),
          lesson("n3-attacks-l2", "Corréler deux points de mesure", "Chaque collecteur produit ses propres enregistrements. Deux lignes peuvent correspondre à une même observation recopiée, à une émission vue en deux points ou à deux émissions distinctes. Commence par identifier les segments, les filtres et la provenance de chaque horodatage. Un horodatage logiciel et un horodatage matériel peuvent correspondre à des instants différents de la chaîne de réception. Pour comparer les instants, établis une base commune et estime son incertitude. Si elle est inconnue, précise quels événements sont ordonnés à l’intérieur de chaque fichier et quelles conclusions restent ouvertes entre fichiers.", ["Tracer l’origine de chaque relevé.", "Vérifier le type d’horodatage et la synchronisation.", "Distinguer une ligne collectée et une émission sur le bus."]),
          lesson("n3-attacks-l3", "Vérifier une valeur et documenter le constat", "Pour une valeur décodée hors plage, relève le signal, son unité et la version du DBC utilisée. Vérifie que la règle de plausibilité s’applique dans le mode observé. Pour évaluer un impact fonctionnel, cherche une mesure indépendante de la fonction ou un journal lié à la même fenêtre. Dans ton compte rendu, indique les pièces exploitées, le constat chiffré, les hypothèses encore ouvertes et la preuve nécessaire pour les départager. Ajoute ce que la nouvelle mesure devrait montrer pour changer ton verdict.", ["Confirmer le mode, le DBC et l’unité.", "Étayer l’impact avec une observation indépendante.", "Formuler une vérification qui peut départager les hypothèses."]),
        ],
        quiz: quiz("n3-attacks", [
          ["Deux enregistrements successifs apparaissent à 20 et 60 ms. La référence est de 20 ± 2 ms. Quel constat est établi ?", ["L’intervalle observé de 40 ms dépasse la limite haute de 22 ms.", "La fonction était indisponible pendant 40 ms.", "L’intervalle observé vaut 20 ms."], 0, "60 − 20 = 40 ms. L’écart est établi dans le relevé utilisé."],
          ["Que faut-il pour comparer précisément les temps de deux collecteurs ?", ["Connaître l’origine des horodatages, leur synchronisation et l’incertitude.", "Vérifier uniquement le nom du fichier.", "Trouver deux lignes contenant le même identifiant."], 0, "La comparaison des instants s’appuie sur une base temporelle commune et une incertitude connue."],
          ["Quelle vérification est pertinente après une valeur décodée hors plage ?", ["Confirmer le mode et le DBC, puis rechercher une mesure indépendante du signal.", "Déduire l’état mécanique de la seule sortie du décodeur.", "Attribuer l’écart à un émetteur à partir de la valeur seule."], 0, "Le contexte et la mesure indépendante aident à distinguer un problème de décodage d’un écart physique."],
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
      "title": "Interfaces de maintenance ECU · UART, JTAG et SWD",
      "description": "Établir une politique d’accès selon l’état du calculateur et vérifier les preuves sur une version candidate.",
      "estimatedMinutes": 75,
      "recommendedPrerequisites": [
        "n1-architecture-ee",
        "n3-linux"
      ],
      "lessons": [
        {
          "id": "n4-if-1",
          "title": "Cartographier les fonctions de maintenance",
          "content": "Commence par l’inventaire du calculateur. Un UART transporte des données série et peut servir à la journalisation ou à une console selon le logiciel. Sur les composants qui les prennent en charge, JTAG et SWD peuvent servir de transports vers le port de débogage CoreSight. Les droits disponibles dépendent du composant, de sa configuration et de son état. Dans l’inventaire, consigne la révision matérielle, la version logicielle, la fonction, le besoin métier et le responsable. Par exemple, une référence au schéma établit la présence d’un port et le rapport de validation documente ses droits effectifs.",
          "keyPoints": [
            "Distinguer le transport, la fonction et le droit accordé.",
            "Relier chaque interface à un besoin documenté.",
            "Identifier précisément le calculateur couvert par la preuve."
          ]
        },
        {
          "id": "n4-if-2",
          "title": "Évaluer la politique d’une liaison UART",
          "content": "Une même liaison série peut transporter des journaux au démarrage et être utilisée par une autre fonction après l’initialisation. Décris séparément ce qui peut sortir du calculateur et ce que le logiciel accepte en entrée, avec les états où chacun de ces comportements s’applique. Dans un scénario de production avec journalisation seule, deux résultats sont attendus. Les journaux prévus sont disponibles et la réception interactive est refusée. Si le rapport ne couvre que les journaux, demande la preuve du deuxième comportement sur la version visée.",
          "keyPoints": [
            "Documenter séparément sortie et entrée.",
            "Couvrir les phases pertinentes du démarrage et du fonctionnement.",
            "Rattacher le résultat à l’état, à la version et à l’exigence."
          ]
        },
        {
          "id": "n4-if-3",
          "title": "Définir les droits JTAG et SWD selon l’état du produit",
          "content": "Pour chaque état, écris une règle d’accès et son critère d’acceptation. Dans un exemple fictif, l’équipe habilitée dispose d’un accès en développement, la production refuse tout débogage et la maintenance ouvre un accès approuvé qui se termine avec la session. Le modèle CoreSight aide à décrire le port de débogage. La documentation de la référence retenue donne les mécanismes effectivement disponibles. STMicroelectronics documente par exemple l’authentification de débogage sur certaines familles STM32, avec des services conditionnés par l’état du produit. Utilise un résultat d’essai pour confirmer chaque droit, notamment après redémarrage et après clôture d’une session.",
          "keyPoints": [
            "Identifier qui peut accéder à quelles fonctions et pendant combien de temps.",
            "Confirmer les mécanismes dans le manuel du composant.",
            "Vérifier les transitions où les droits doivent changer."
          ]
        },
        {
          "id": "n4-if-4",
          "title": "Justifier une décision sur la version candidate",
          "content": "Relis la matrice et vérifie si la preuve couvre le bon état du calculateur, le bon matériel, la bonne version logicielle et tous les comportements exigés. Un rapport qui confirme une règle dans le périmètre prévu permet de la déclarer conforme. Une observation contraire établit un écart. Une version inconnue ou un essai omis laisse la vérification incomplète. Dans le compte rendu, écris une phrase par décision. Nomme le critère et le rapport, précise le comportement constaté, puis indique le propriétaire de la correction ou la mesure à refaire.",
          "keyPoints": [
            "Comparer la cible d’essai à la version candidate.",
            "Distinguer conformité, écart établi et couverture incomplète.",
            "Formuler une décision justifiée et une action de suivi."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n4-if-q1",
            "question": "Quels éléments permettent d’établir les droits effectifs d’une interface ?",
            "options": [
              "Le nom du connecteur.",
              "La politique de l’état visé et une preuve sur la référence et la version mesurées.",
              "La disponibilité d’une sonde dans l’atelier."
            ],
            "correctOption": 1,
            "explanation": "La politique définit les droits attendus et l’essai confirme leur application sur la cible."
          },
          {
            "id": "n4-if-q2",
            "question": "Le rapport ne couvre que la sortie des journaux. Que manque-t-il pour valider une liaison UART prévue pour la journalisation seule ?",
            "options": [
              "Le nombre de lignes affichées.",
              "Une vérification du refus des entrées interactives dans l’état et sur la version attendus.",
              "Une mesure sur une version précédente."
            ],
            "correctOption": 1,
            "explanation": "Le verdict exige une preuve pour les deux directions prévues dans le critère."
          },
          {
            "id": "n4-if-q3",
            "question": "Quelle observation vérifie la fermeture prévue après la maintenance ?",
            "options": [
              "Un refus constaté uniquement avant la session.",
              "Un refus constaté après la clôture de la session sur la version candidate.",
              "Une autorisation durant la session approuvée."
            ],
            "correctOption": 1,
            "explanation": "L’observation après la clôture couvre la transition exigée."
          },
          {
            "id": "n4-if-q4",
            "question": "Une preuve requiert la révision D2. Le rapport ne précise aucune révision. Quel verdict est justifié ?",
            "options": [
              "Écart d’accès établi.",
              "Vérification incomplète.",
              "Conformité de la révision D2."
            ],
            "correctOption": 1,
            "explanation": "La couverture de D2 doit être confirmée par l’identification du matériel ou une nouvelle mesure."
          },
          {
            "id": "n4-if-q5",
            "question": "L’accès reste autorisé après la clôture alors que la règle exige un refus immédiat. Que doit retenir la revue ?",
            "options": [
              "Un écart établi sur la fermeture de l’accès.",
              "Une conformité puisque la session a commencé avec une autorisation.",
              "Une vérification incomplète du comportement de fermeture."
            ],
            "correctOption": 0,
            "explanation": "L’observation après clôture suffit à établir l’écart par rapport au critère."
          }
        ]
      }
    },
    {
      "id": "n4-firmware",
      "level": 4,
      "levelLabel": "Niveau 4",
      "title": "Revue d’une livraison de firmware ECU",
      "description": "Comparer une image, son manifeste et sa SBOM pour prendre une décision sur une livraison.",
      "estimatedMinutes": 85,
      "recommendedPrerequisites": [
        "n4-interfaces"
      ],
      "lessons": [
        {
          "id": "n4-fw-1",
          "title": "Identifier les pièces d’une livraison",
          "content": "Une livraison peut inclure l’image destinée au calculateur, un manifeste associé, des preuves de validation et une nomenclature logicielle. La revue commence par le lien entre les pièces. Relève le nom du fichier, l’identifiant de build, la version de la livraison et la cible matérielle, puis note la provenance de chaque document. Uptane décrit des métadonnées d’image qui peuvent contenir le nom, la taille et les empreintes de l’image. Dans notre exercice, le manifeste simplifié sert de référence pour la comparaison. Si plusieurs fichiers partagent le même nom, conserve leur identifiant de build et leur empreinte pour lever l’ambiguïté.",
          "keyPoints": [
            "Distinguer l’image, le manifeste et les rapports.",
            "Comparer les identifiants entre documents.",
            "Tracer la provenance et la cible de la livraison."
          ]
        },
        {
          "id": "n4-fw-2",
          "title": "Vérifier l’intégrité et l’authenticité",
          "content": "Calcule la taille et le SHA-256 sur les octets du fichier reçu et compare-les aux valeurs déclarées. Une correspondance établit l’accord entre le fichier et la référence utilisée. Pour établir la confiance dans cette référence, vérifie la signature du manifeste avec une clé autorisée pour cette livraison et conserve le résultat de la vérification. Le SSDF du NIST présente les empreintes publiées par un canal protégé et la signature de code comme exemples de mécanismes d’intégrité de livraison. Dans un cas fictif, si taille et empreinte concordent mais que le rapport ne cite aucune clé de confiance, note séparément les deux résultats dans ta décision.",
          "keyPoints": [
            "Mesurer sur le fichier exact, octet par octet.",
            "Fonder la confiance sur une référence vérifiée.",
            "Conserver l’identifiant de la clé et le résultat de vérification."
          ]
        },
        {
          "id": "n4-fw-3",
          "title": "Confirmer la compatibilité avec la cible",
          "content": "Une image correctement identifiée peut être destinée à une autre révision. Compare les cibles approuvées dans les métadonnées de livraison avec l’identifiant matériel du calculateur dans le registre ou le relevé de validation. Rattache cet identifiant à la même cible que celle prévue pour le déploiement. Uptane donne des exemples de contrôle de l’identifiant matériel et de concordance des empreintes et de la taille de l’image. Dans le cas fictif où le manifeste n’autorise que R2 et le parc prévoit R3, suspends la livraison pour R3 et demande une image avec une approbation explicite pour cette révision.",
          "keyPoints": [
            "Citer le relevé qui établit la révision réelle.",
            "Évaluer la compatibilité indépendamment de l’empreinte.",
            "Documenter la révision et l’image dans la décision."
          ]
        },
        {
          "id": "n4-fw-4",
          "title": "Relier la SBOM au build et rendre un avis",
          "content": "Une SBOM est un inventaire structuré des composants. Pour la revue, identifie le build couvert et relève les noms, versions et relations de dépendance disponibles. Compare la portée déclarée à l’image examinée. Si le document joint couvre une autre version, demande l’inventaire correspondant à la livraison. Explique ensuite ce que la SBOM permet de rechercher, par exemple la présence déclarée d’une version de bibliothèque. L’évaluation de l’exposition à une vulnérabilité requiert une analyse complémentaire. Termine ta revue en listant les critères vérifiés, les écarts établis et les preuves manquantes, puis indique à quelles conditions le dossier pourra être réexaminé.",
          "keyPoints": [
            "Rattacher l’inventaire à l’image examinée.",
            "Identifier les limites de couverture.",
            "Énoncer une décision et ses conditions de réexamen."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n4-fw-q1",
            "question": "Quelle pièce indique la taille et l’empreinte attendues de l’image dans ce scénario ?",
            "options": [
              "Le registre des révisions matérielles.",
              "Le manifeste associé à la livraison.",
              "Le journal de démarrage."
            ],
            "correctOption": 1,
            "explanation": "Ces valeurs se comparent aux mesures prises sur le fichier livré."
          },
          {
            "id": "n4-fw-q2",
            "question": "Le SHA-256 mesuré correspond. Quelle preuve reste nécessaire pour vérifier l’authenticité du manifeste signé ?",
            "options": [
              "Un deuxième calcul du même hash.",
              "Le résultat de vérification de la signature avec une clé autorisée.",
              "Le nom du répertoire de téléchargement."
            ],
            "correctOption": 1,
            "explanation": "Le contrôle de la signature rattache le manifeste à une clé de confiance définie par la politique."
          },
          {
            "id": "n4-fw-q3",
            "question": "Le manifeste autorise R2 et le calculateur visé est R3. Quel verdict est justifié ?",
            "options": [
              "La cible est hors du périmètre approuvé.",
              "Le SHA-256 suffit pour accepter R3.",
              "R2 et R3 sont équivalentes si le nom du fichier est identique."
            ],
            "correctOption": 0,
            "explanation": "Les métadonnées de livraison doivent couvrir la révision de la cible."
          },
          {
            "id": "n4-fw-q4",
            "question": "La seule SBOM jointe couvre 2.4.0 et le firmware candidat est 2.4.1. Quelle action faut-il mener ?",
            "options": [
              "Valider car les deux versions sont proches.",
              "Demander la SBOM rattachée à 2.4.1.",
              "Utiliser la taille du fichier comme inventaire."
            ],
            "correctOption": 1,
            "explanation": "Il faut établir la couverture de la version précisément examinée."
          },
          {
            "id": "n4-fw-q5",
            "question": "Quel avis rend une revue si l’empreinte concorde mais que la cible est incompatible ?",
            "options": [
              "Autoriser toute installation.",
              "Suspendre la livraison pour cette cible et demander une image approuvée.",
              "Effacer le résultat du contrôle d’empreinte."
            ],
            "correctOption": 1,
            "explanation": "L’intégrité et la compatibilité répondent à deux critères de décision distincts."
          }
        ]
      }
    },
    {
      "id": "n4-secureboot",
      "level": 4,
      "levelLabel": "Niveau 4",
      "title": "Démarrage sécurisé ECU · Vérification et récupération",
      "description": "Lire les preuves de démarrage, de refus et de récupération pour vérifier la politique d’un calculateur.",
      "estimatedMinutes": 75,
      "recommendedPrerequisites": [
        "n4-firmware"
      ],
      "lessons": [
        {
          "id": "n4-sb-1",
          "title": "Expliquer la racine de confiance et la chaîne de démarrage",
          "content": "Au démarrage, la racine de confiance fournit le point de départ des vérifications. Selon la conception, elle s’appuie par exemple sur du code protégé et une référence de clé incorporée à la plateforme. Avant de lui transférer l’exécution, un étage vérifie le suivant conformément à sa politique. Pour lire cette chaîne, nomme le vérificateur, l’image vérifiée, la source de la clé de confiance et la décision prise en cas d’échec. Une mesure ou une ligne de journal peut documenter ce qui s’est passé. Pour établir que le contrôle bloque l’exécution, il faut aussi une preuve du comportement observé en cas de refus.",
          "keyPoints": [
            "Identifier le premier vérificateur et la source de confiance.",
            "Décrire les vérifications avant le transfert d’exécution.",
            "Chercher une preuve d’application de la décision."
          ]
        },
        {
          "id": "n4-sb-2",
          "title": "Lire une décision de validation d’image",
          "content": "Dans le scénario pédagogique, le chargeur vérifie la signature de l’image avec une clé autorisée, puis applique les autres règles de démarrage. La vérification porte sur les données couvertes par le format signé. Lors de la revue, cote séparément l’identité de l’image, le résultat de signature et l’issue du démarrage. Un résultat valide confirme la vérification de signature dans le périmètre indiqué. Une décision d’exécuter l’image suppose encore que les autres contrôles requis aient réussi. Pour comparer deux essais, conserve la version du chargeur ainsi que les identifiants de l’image et du calculateur.",
          "keyPoints": [
            "Identifier les données couvertes par la signature.",
            "Comparer validation et transfert d’exécution.",
            "Rattacher chaque résultat à la bonne image."
          ]
        },
        {
          "id": "n4-sb-3",
          "title": "Interpréter un compteur anti-retour",
          "content": "Une politique anti-retour peut refuser une image signée dont le compteur de sécurité est inférieur au minimum conservé par le calculateur. La documentation MCUboot présente ce mécanisme comme une option de validation qui utilise un stockage de confiance non volatil fourni par la plateforme. Le compteur de sécurité peut être indépendant de la version commerciale. Dans le scénario du TP, le minimum vaut 8, donc 6 échoue et 8 satisfait ce contrôle. Pour établir le motif du refus, compare les valeurs journalisées et le résultat de signature. Conserve comme hypothèse toute cause qui ne figure pas dans les éléments disponibles.",
          "keyPoints": [
            "Distinguer compteur de sécurité et numéro de version.",
            "Comparer la valeur de l’image au minimum de confiance.",
            "Citer le contrôle qui a motivé la décision."
          ]
        },
        {
          "id": "n4-sb-4",
          "title": "Vérifier la récupération et conclure à partir des journaux",
          "content": "Le NIST structure la résilience du firmware autour de la protection, de la détection et de la récupération. Dans le scénario du TP, l’image de récupération suit sa propre validation. Si aucune image n’est admissible, la politique exige un arrêt contrôlé. Pour chaque essai, relève l’image principale, la raison du refus éventuel, les résultats concernant la récupération et l’issue observée. Un extrait qui s’arrête à l’ouverture de la tentative ne démontre pas son résultat. Si un journal atteste un transfert d’exécution après un refus, documente l’écart et demande une investigation sur le même matériel et la même version.",
          "keyPoints": [
            "Vérifier les résultats propres à l’image de récupération.",
            "Distinguer tentative, transfert effectif et arrêt.",
            "Expliquer la limite d’un extrait tronqué."
          ]
        }
      ],
      "quiz": {
        "passingScore": 90,
        "questions": [
          {
            "id": "n4-sb-q1",
            "question": "Quel est le rôle de la racine de confiance au démarrage ?",
            "options": [
              "Transférer tous les journaux au serveur de collecte.",
              "Fournir un point de départ protégé pour les vérifications.",
              "Fixer la version commerciale du firmware."
            ],
            "correctOption": 1,
            "explanation": "La chaîne de vérification s’appuie sur une source initiale de confiance."
          },
          {
            "id": "n4-sb-q2",
            "question": "La signature de l’image est valide. Quel constat est établi par cette ligne ?",
            "options": [
              "La signature satisfait le contrôle indiqué pour cette image.",
              "Le compteur a forcément été accepté.",
              "L’exécution a forcément été transférée à cette image."
            ],
            "correctOption": 0,
            "explanation": "Les critères restants et le transfert d’exécution possèdent leurs propres résultats."
          },
          {
            "id": "n4-sb-q3",
            "question": "Une image signée affiche un compteur de 6 pour un seuil de 8. Que prévoit le scénario ?",
            "options": [
              "Démarrer l’image car la signature est valide.",
              "Refuser l’image au contrôle du compteur.",
              "Accepter l’image si son numéro commercial est plus élevé."
            ],
            "correctOption": 1,
            "explanation": "La valeur est inférieure au minimum de confiance."
          },
          {
            "id": "n4-sb-q4",
            "question": "Le journal s’arrête après l’ouverture de la tentative de récupération. Quel verdict est justifié ?",
            "options": [
              "L’issue de la récupération reste à vérifier.",
              "La récupération a réussi.",
              "Un arrêt définitif est établi."
            ],
            "correctOption": 0,
            "explanation": "Une tentative ne documente pas son issue."
          },
          {
            "id": "n4-sb-q5",
            "question": "Les deux images sont refusées mais le journal atteste un transfert à l’image de récupération. Le scénario exigeait un arrêt. Quel constat faut-il consigner ?",
            "options": [
              "Un écart au critère d’arrêt contrôlé.",
              "Un démarrage conforme grâce au refus initial.",
              "Une absence de preuve du transfert."
            ],
            "correctOption": 0,
            "explanation": "Le transfert observé contredit le critère."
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
        title: "AUTOSAR SecOC · Vérifier la réception",
        description: "Interpréter les résultats d’authentification, de fraîcheur et de réception applicative.",
        estimatedMinutes: 85,
        recommendedPrerequisites: ["n4-secureboot"],
        lessons: [
          lesson("n5-secoc-l1", "Identifier ce que SecOC vérifie", "Dans AUTOSAR, SecOC protège des échanges basés sur des unités de données de protocole. Le module émetteur associe à l’unité de données d’origine un authentificateur, par exemple un code d’authentification de message (MAC). La valeur de fraîcheur contribue au calcul de l’authentificateur, même lorsqu’elle n’est pas transmise dans l’unité sécurisée. Côté réception, le contrôle s’appuie sur la valeur fournie par la gestion de la fraîcheur. Pour expliquer la protection, nomme la donnée applicative, l’information d’authentification et le rôle de la fraîcheur. La confidentialité relève d’un mécanisme distinct.", ["Distinguer l’unité d’origine de l’unité sécurisée.", "Expliquer le rôle de l’authentificateur et de la fraîcheur.", "Identifier le périmètre de protection prévu."]),
          lesson("n5-secoc-l2", "Distinguer les résultats de réception", "La spécification AUTOSAR Classic distingue une erreur signalée par la fonction de fraîcheur et un échec de vérification de l’authentificateur. Une valeur disponible signifie que cette étape a fourni une valeur. La vérification qui suit doit encore aboutir. Pour diagnostiquer un rejet, cite la première étape en échec établie par le journal et conserve le contexte de la réception. Par exemple, lorsque la fonction de fraîcheur signale une erreur, relève son état et la fenêtre de mesure avant de chercher une cause. Si l’authentificateur échoue, le journal de réception identifie le résultat du contrôle. Les éléments nécessaires pour en établir la cause peuvent se trouver ailleurs.", ["Identifier l’étape qui a signalé le problème.", "Documenter la décision observée et la référence de la réception.", "Distinguer l’étape en échec et la cause racine."]),
          lesson("n5-secoc-l3", "Établir la preuve de réception applicative", "Le statut de vérification est produit par SecOC. La réception par la fonction applicative se vérifie au point d’observation qui couvre cette fonction. Dans le TP, un identifiant de trace permet de relier les événements provenant des différents points. Dans un dossier réel, explique comment la corrélation est obtenue, quelle fenêtre est couverte et à quel point les événements sont enregistrés. Si une réception vérifiée apparaît dans un journal SecOC alors que le journal applicatif n’en contient pas la preuve, conclus sur le contrôle SecOC et indique l’observation nécessaire pour établir la réception applicative.", ["Suivre la même réception entre couches.", "Vérifier la portée de chaque journal.", "Indiquer la preuve à recueillir pour conclure."]),
        ],
        quiz: quiz("n5-secoc", [
          ["Quel rôle joue la valeur de fraîcheur lorsque la configuration ne la transmet pas dans l’unité sécurisée ?", ["Elle contribue toujours au calcul de l’authentificateur.", "Elle disparaît de tous les contrôles.", "Elle chiffre la donnée applicative."], 0, "La valeur contribue à l’authentificateur même si elle ne figure pas dans l’unité transmise."],
          ["La fonction de fraîcheur indique une erreur avant la vérification. Quel constat est établi ?", ["La gestion de la fraîcheur a échoué pour cette réception.", "L’authentificateur a été vérifié et refusé.", "L’application a reçu la donnée."], 0, "Le journal établit quelle étape a échoué."],
          ["SecOC indique une réussite pour 04 et le journal applicatif confirme 05. Quelle conclusion est justifiée pour 04 ?", ["La vérification est réussie et la réception applicative reste à établir.", "La réception applicative est confirmée par 05.", "L’authentificateur a échoué sur 04."], 0, "Les événements doivent se rattacher à la même réception."],
        ]),
      },
      {
        id: "n5-ids",
        level: 5,
        levelLabel: "Expert",
        title: "IDS/IPS CAN · Évaluer la détection",
        description: "Comparer deux réglages avec une référence documentée et justifier un choix de validation.",
        estimatedMinutes: 80,
        recommendedPrerequisites: ["n5-secoc"],
        lessons: [
          lesson("n5-ids-l1", "Définir le périmètre et la référence d’un IDS", "Un IDS peut rechercher des signatures connues ou des écarts de comportement. Pour évaluer son résultat, définis au préalable l’unité de mesure. Ici, c’est une fenêtre de 100 ms, classée normale ou anormale à partir d’une référence indépendante des alertes. Sur un banc, consigne le mode de fonctionnement, la version du détecteur et l’origine de chaque étiquette. Une trace normale doit aussi représenter les variations légitimes prévues, par exemple les transitions de mode retenues dans le plan d’essai. Un seuil s’évalue sur les mêmes fenêtres que l’autre configuration. Documente les modes absents du jeu avant d’étendre la conclusion.", ["Définir l’unité et la fenêtre d’observation.", "Établir la référence indépendamment de l’IDS.", "Documenter le périmètre du résultat."]),
          lesson("n5-ids-l2", "Relier les alertes à une décision opérationnelle", "Une alerte signale une observation à qualifier. Une action automatique de prévention peut modifier le service et doit être évaluée avec les responsables de la sûreté et de la fonction. Avant toute réaction automatique, documente le contexte, les conséquences potentielles d’une fausse alerte et les conditions d’un retour au fonctionnement nominal. Dans une revue, sépare le résultat de détection et celui de la réponse. Pour la détection, conserve les journaux qui permettent de reconstituer l’événement. Pour la réponse, définis une exigence dédiée et vérifie ses effets sur les fonctions concernées.", ["Tracer l’alerte et son contexte.", "Évaluer séparément la réaction automatique.", "Consigner les critères de retour au fonctionnement nominal."]),
          lesson("n5-ids-l3", "Mesurer le rappel, les fausses alertes et le délai", "Croise l’étiquette de référence et la présence d’une alerte pour compter les vrais positifs, les faux positifs, les vrais négatifs et les faux négatifs. Le rappel rapporte les vrais positifs à toutes les anomalies de référence. La précision rapporte les vrais positifs à toutes les alertes. Le taux de faux positifs rapporte les fausses alertes à toutes les fenêtres normales. Indique les dénominateurs avec ton résultat. Le délai de détection se mesure jusqu’à la première alerte associée à l’anomalie. Rapporte séparément les événements manqués, qui n’ont pas de délai observé. Dans le TP, le rappel, le nombre de fausses alertes et le délai maximal doivent satisfaire ensemble les critères.", ["Utiliser le bon dénominateur.", "Distinguer délai observé et événement manqué.", "Consigner les critères et vérifier le choix sur un jeu indépendant."]),
        ],
        quiz: quiz("n5-ids", [
          ["Quelle pièce permet de classer les fenêtres indépendamment du détecteur ?", ["Des étiquettes établies à partir du plan et des observations de référence.", "La liste brute des alertes, utilisée comme vérité de référence.", "Le nombre de versions du détecteur."], 0, "La référence doit être établie sans prendre les sorties de l’IDS pour les résultats attendus."],
          ["Pourquoi faut-il évaluer séparément la réaction automatique après une alerte ?", ["Une fausse alerte peut déclencher une réaction qui perturbe la fonction surveillée.", "Une alerte correcte suffit à établir les effets de la réaction.", "La prévention ne produit aucun changement lié à la fonction."], 0, "Le résultat de détection et les effets de la réponse nécessitent leurs propres preuves."],
          ["Quel dénominateur faut-il utiliser pour calculer le rappel ?", ["Toutes les anomalies de référence.", "Toutes les alertes émises.", "Toutes les fenêtres normales."], 0, "Le rappel mesure la fraction des anomalies de référence que l’IDS a détectées."],
        ]),
      },
      {
        id: "n5-validation",
        level: 5,
        levelLabel: "Expert",
        title: "Validation cyber-physique SIL et Desk-HIL",
        description: "Documenter une preuve SIL et préparer sa vérification sur un banc matériel.",
        estimatedMinutes: 90,
        recommendedPrerequisites: ["n5-ids"],
        lessons: [
          lesson("n5-val-l1", "Établir une preuve sur un banc SIL", "En software-in-the-loop, le logiciel sous test s’exécute dans un environnement où les entrées et les interactions utiles sont simulées. Fixe les versions du logiciel et du modèle, l’état initial et les données de référence pour pouvoir répéter l’essai. Dans le TP 11, tu examines dix observations synthétiques et compares trois seuils. L’oracle, c’est-à-dire la règle qui produit le verdict, compare les faux positifs et les faux négatifs aux limites du scénario. Le rapport du TP documente ces critères sur le jeu fourni. Pour vérifier un délai physique de bout en bout, il faut identifier les éléments matériels concernés et disposer d’une mesure sur le banc approprié.", ["Définir la partie du système qui est simulée.", "Conserver le jeu de référence, le seuil et les critères.", "Limiter le verdict aux propriétés effectivement évaluées."]),
          lesson("n5-val-l2", "Préparer le transfert vers un banc Desk-HIL", "Dans ce module, Desk-HIL désigne un banc de table avec une cible physique et un environnement simulé pour la fonction examinée. Conserve l’objectif et l’identifiant de l’exigence lors du transfert. Documente les différences de version et rattache les signaux logiques aux entrées et sorties observées sur le banc. Pour mesurer un délai physique, précise le point de départ, le point d’arrivée et la méthode de corrélation des horloges. Vérifie la résolution de mesure et répète le test depuis un état initial défini. ASAM XIL standardise l’interface entre des outils d’automatisation et des bancs. Le rattachement des signaux et la validité des mesures restent à établir pour chaque montage.", ["Délimiter les éléments réels et simulés.", "Associer les signaux, les unités et les points de mesure.", "Vérifier la base de temps et les conditions de répétition."]),
          lesson("n5-val-l3", "Passer d’une exigence à un verdict défendable", "Écris une exigence qui nomme l’événement déclencheur, le résultat attendu et sa limite. Avant le test, définis le critère d’acceptation et la façon de traiter les données manquantes ou l’incertitude. Dans ton dossier, lie chaque verdict à l’exigence, à la configuration et à la trace qui porte l’observation. Pour l’exercice final, réalise le TP 11, conserve son rapport, puis prépare le cas de test Desk-HIL qui mesurerait le délai jusqu’à l’alerte sur la cible. Déclare le test matériel à réaliser tant qu’aucune mesure correspondante n’est disponible. Termine en résumant à l’oral ce qui a été démontré, le périmètre du verdict et la prochaine mesure nécessaire.", ["Écrire le critère et l’oracle avant la mesure.", "Citer la configuration et la preuve associées.", "Distinguer le verdict SIL et le statut du test matériel."]),
        ],
        quiz: quiz("n5-validation", [
          ["Que permet d’établir une matrice de confusion calculée sur le TP 11 ?", ["Le résultat de classification sur les observations synthétiques du scénario.", "Le délai maximal de la cible physique.", "Le comportement sur tous les profils de déploiement."], 0, "La matrice documente les observations évaluées pour la configuration choisie."],
          ["Que faut-il vérifier de nouveau pour comparer un délai sur un banc Desk-HIL ?", ["Les points de mesure physiques, la base de temps et l’incertitude.", "Uniquement le nombre de lignes du rapport SIL.", "Uniquement l’identifiant de l’exigence."], 0, "Le délai physique dépend de la méthode de mesure utilisée sur le nouveau banc."],
          ["Le dossier contient le rapport SIL et un protocole Desk-HIL sans mesure. Quel statut est justifié pour le test matériel ?", ["À réaliser, en conservant le protocole et la preuve SIL séparément.", "Conforme grâce au rapport SIL.", "Non conforme sur la seule absence de mesure."], 0, "Un protocole décrit une mesure future. Le verdict matériel doit s’appuyer sur les observations requises."],
        ]),
      },
    ],
  },
];

export const curriculumModules = curriculum.flatMap((level) => level.modules);

export function getCurriculumModule(id: string) {
  return curriculumModules.find((module) => module.id === id);
}
