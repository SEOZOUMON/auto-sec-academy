export type LabDifficulty = "Débutant" | "Intermédiaire" | "Avancé" | "Expert";
export type LabCategory =
  | "Pentest CAN"
  | "Diagnostic UDS"
  | "GRC & TARA"
  | "Reverse Engineering"
  | "Validation SIL/HIL";
export type LabEngine = "icsim" | "uds" | "tara" | "reverse" | "sil_hil" | "secoc_ota";

export type LabDefinition = {
  id: number;
  slug: string;
  title: string;
  description: string;
  objectives: string;
  difficulty: LabDifficulty;
  estimatedMinutes: number;
  scenarioType: string;
  category: LabCategory;
  engine: LabEngine;
  flag: string;
  flagLabel: string;
  points: number;
  recommendedCommands: string[];
  hints: string[];
};

export const labs: LabDefinition[] = [
  {
    id: 1,
    slug: "icsim-recon",
    title: "ICSim : Rétro-ingénierie du combiné d’instruments",
    description: "Observe vcan0, identifie les signaux du combiné virtuel et injecte une trame de déverrouillage contrôlée.",
    objectives: "Identifier les IDs des clignotants et du verrouillage, puis déverrouiller les quatre portes dans le simulateur.",
    difficulty: "Débutant",
    estimatedMinutes: 30,
    scenarioType: "icsim_recon",
    category: "Pentest CAN",
    engine: "icsim",
    flag: "FLAG{icsim_recon_unlock}",
    flagLabel: "Déverrouillage des portes",
    points: 100,
    recommendedCommands: ["ip link show vcan0", "candump vcan0", "cansniffer -c vcan0", "candump -l vcan0", "canplayer -I candump.log"],
    hints: ["Observe le trafic pendant une action connue du conducteur.", "Compare les octets qui changent entre les IDs 188 et 19B.", "Le déverrouillage utilise l’ID 19B et un payload commençant par 0000000F."],
  },
  {
    id: 2,
    slug: "icsim-spoofing",
    title: "Spoofing & Replay sur le compteur de vitesse",
    description: "Isole la trame de vitesse dans un trafic réaliste, puis rejoue une valeur supérieure à 180 km/h sur le combiné.",
    objectives: "Comprendre le rôle de l’ID 0x244 et démontrer l’impact d’une injection de vitesse dans un environnement isolé.",
    difficulty: "Intermédiaire",
    estimatedMinutes: 35,
    scenarioType: "icsim_spoofing",
    category: "Pentest CAN",
    engine: "icsim",
    flag: "FLAG{icsim_speed_spoof_180}",
    flagLabel: "Vitesse spoofée supérieure à 180 km/h",
    points: 150,
    recommendedCommands: ["candump vcan0,244:7FF", "cansniffer -c vcan0", "candump -l vcan0", "canplayer -I candump.log"],
    hints: ["Filtre le bus sur un seul Arbitration ID et compare plusieurs vitesses.", "Le compteur encode la vitesse dans deux octets de la trame 244.", "Une valeur hexadécimale correspondant à plus de 180 km/h doit être rejouée dans le lab."],
  },
  {
    id: 3,
    slug: "icsim-dos",
    title: "Déni de Service (DoS) par priorité d’arbitrage CAN",
    description: "Sature le bus avec l’identifiant dominant 0x000 et observe la perte de communication des ECU légitimes.",
    objectives: "Relier la priorité d’arbitrage CAN à la disponibilité et activer l’alerte Bus Flood/DoS du combiné.",
    difficulty: "Intermédiaire",
    estimatedMinutes: 30,
    scenarioType: "icsim_dos",
    category: "Pentest CAN",
    engine: "icsim",
    flag: "FLAG{icsim_can_flood_000}",
    flagLabel: "Saturation CAN détectée",
    points: 175,
    recommendedCommands: ["candump vcan0", "canbusload vcan0@500000", "candump -l vcan0"],
    hints: ["Mesure d’abord la charge nominale du bus.", "En CAN, un ID numérique faible gagne l’arbitrage.", "Observe l’effet d’une saturation par l’ID 000 dans le simulateur, sans l’essayer sur un véhicule réel."],
  },
  {
    id: 4,
    slug: "uds-diagnostic",
    title: "Diagnostic UDS (ISO 14229) & Session Étendue",
    description: "Prépare une session de diagnostic étendue avec les IDs fonctionnels 0x7E0 et 0x7E8.",
    objectives: "Observer la requête DiagnosticSessionControl et interpréter la réponse positive de l’ECU virtuel.",
    difficulty: "Avancé",
    estimatedMinutes: 40,
    scenarioType: "uds_diag",
    category: "Diagnostic UDS",
    engine: "uds",
    flag: "FLAG{uds_extended_session}",
    flagLabel: "Session UDS étendue",
    points: 200,
    recommendedCommands: ["candump vcan0,7E0:7FF", "isotpdump -s 7E0 -d 7E8 vcan0", "candump -l vcan0"],
    hints: ["Les requêtes du testeur utilisent 7E0 et les réponses ECU 7E8.", "Le service 10 avec le sous-service 03 ouvre la session étendue.", "Vérifie la réponse positive 50 03 après avoir observé les octets ISO-TP."],
  },
  {
    id: 5,
    slug: "uds-security-access",
    title: "Exploitation Diagnostic UDS (ISO 14229) & SecurityAccess",
    description: "Interroge un ECU moteur, ouvre une session étendue, récupère un Seed et calcule la clé de déverrouillage.",
    objectives: "Exécuter 10 03, lire le VIN avec 22 F1 90, calculer Key = Seed XOR 0xA55A puis réussir 27 02.",
    difficulty: "Intermédiaire",
    estimatedMinutes: 45,
    scenarioType: "uds_security_access",
    category: "Diagnostic UDS",
    engine: "uds",
    flag: "FLAG{uds_security_access_a55a}",
    flagLabel: "SecurityAccess ECU déverrouillé",
    points: 225,
    recommendedCommands: ["candump vcan0,7E0:7FF", "isotpdump -s 7E0 -d 7E8 vcan0", "candump -l vcan0"],
    hints: ["Une session étendue est nécessaire avant SecurityAccess.", "27 01 demande un seed ; 27 02 présente ensuite la clé calculée.", "La clé pédagogique est obtenue par XOR du seed 16 bits avec A55A."],
  },
  {
    id: 6,
    slug: "tara-gateway-steer-by-wire",
    title: "Atelier TARA ISO/SAE 21434 : Sécurisation d’une Passerelle & ECU Steer-by-Wire",
    description: "Analyse des actifs, menaces STRIDE, impacts et faisabilité avant de sélectionner les contre-mesures adaptées.",
    objectives: "Évaluer les risques du Bus CAN critique, de la TCU et du firmware, puis appliquer SecOC, pare-feu gateway et IDS.",
    difficulty: "Intermédiaire",
    estimatedMinutes: 50,
    scenarioType: "tara_gateway",
    category: "GRC & TARA",
    engine: "tara",
    flag: "FLAG{tara_gateway_secoc_ids}",
    flagLabel: "TARA et contre-mesures validées",
    points: 250,
    recommendedCommands: ["ip link show vcan0", "candump vcan0", "canbusload vcan0@500000"],
    hints: ["Commence par identifier l’actif et son impact safety ou opérationnel.", "Une menace crédible doit être reliée à une voie d’attaque et à une faisabilité.", "Sélectionne des contrôles qui apportent authenticité, filtrage, détection et confiance firmware."],
  },
  {
    id: 7,
    slug: "reverse-ecu-firmware",
    title: "Reverse Engineering d’un Firmware ECU ARM Cortex-M",
    description: "Analyse un dump firmware simulé avec binwalk, strings, désassemblage ARM et extraction hexadécimale.",
    objectives: "Repérer un bootloader UART non sécurisé et extraire la clé AES codée en dur depuis .rodata.",
    difficulty: "Avancé",
    estimatedMinutes: 55,
    scenarioType: "reverse_firmware",
    category: "Reverse Engineering",
    engine: "reverse",
    flag: "FLAG{ecu_uart_aes_deadbeef}",
    flagLabel: "Firmware ECU analysé",
    points: 300,
    recommendedCommands: ["file ecu_brake_v2.bin", "binwalk ecu_brake_v2.bin", "strings -a ecu_brake_v2.bin", "readelf -S ecu_brake_v2.bin", "xxd -s 0x30000 -l 64 ecu_brake_v2.bin"],
    hints: ["Cartographie d’abord les sections et signatures avant de chercher un secret.", "Les chaînes UART et les offsets .rodata donnent deux pistes indépendantes.", "La clé attendue est une séquence hexadécimale de 8 caractères dans la zone 0x30000."],
  },
  {
    id: 8,
    slug: "sil-hil-steer-by-wire",
    title: "Projet Fil Rouge SIL/HIL : Co-simulation Steer-by-Wire & IDS Temporel",
    description: "Lance une injection haute fréquence sur un ECU Steer-by-Wire et configure un IDS temporel pour la neutraliser.",
    objectives: "Observer la dérive de l’angle 0x0B0, régler Δt et la plausibilité, puis bloquer l’attaque sans violer ISO 26262.",
    difficulty: "Expert",
    estimatedMinutes: 70,
    scenarioType: "sil_hil",
    category: "Validation SIL/HIL",
    engine: "sil_hil",
    flag: "FLAG{sil_hil_temporal_ids_safe}",
    flagLabel: "Attaque neutralisée en SIL/HIL",
    points: 350,
    recommendedCommands: ["candump vcan0,0B0:7FF", "canbusload vcan0@500000", "candump -l vcan0"],
    hints: ["La trame 0x0B0 devrait arriver toutes les 10 ms.", "Lance l’injection avant de modifier les seuils IDS.", "Une fenêtre Δt de 10 ms ou moins et une plausibilité de 5° ou moins doivent bloquer l’attaque."],
  },
  {
    id: 9,
    slug: "canfd-secoc-ota",
    title: "Audit CAN-FD, AUTOSAR SecOC & Mises à jour OTA (UNECE R156)",
    description: "Analyse une trame CAN-FD authentifiée et un lot de paquets OTA afin de détecter les rejeux, altérations et downgrades.",
    objectives: "Recalculer un CMAC pédagogique avec la fraîcheur courante, rejeter les paquets vulnérables et approuver la mise à jour signée.",
    difficulty: "Expert",
    estimatedMinutes: 75,
    scenarioType: "secoc_ota",
    category: "Validation SIL/HIL",
    engine: "secoc_ota",
    flag: "FLAG{secoc_cmac_ota_verified}",
    flagLabel: "SecOC et OTA vérifiés",
    points: 400,
    recommendedCommands: ["candump vcan0,0B0:7FF", "candump -l vcan0", "sha256sum ecu_gateway_v3.4_signed.pkg"],
    hints: ["Un ancien Freshness Value ne peut pas authentifier un rejeu, même si le payload est identique.", "Compare l’empreinte et la version avant de faire confiance à une signature affichée.", "La trame valide utilise la FV courante et le paquet 3.4 signé ; les versions modifiée et rétrogradée doivent être rejetées."],
  },
];

export function getLab(id: string | number) {
  return labs.find((lab) => lab.id === Number(id));
}
