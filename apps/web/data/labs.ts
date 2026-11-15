export type LabDifficulty = "Débutant" | "Intermédiaire" | "Avancé" | "Expert";
export type LabCategory =
  | "Pentest CAN"
  | "Diagnostic UDS"
  | "GRC & TARA"
  | "Reverse Engineering"
  | "Validation SIL/HIL";
export type LabEngine = "icsim" | "uds" | "tara" | "reverse" | "sil_hil";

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
    recommendedCommands: ["ip link show vcan0", "candump vcan0", "cansniffer -c vcan0", "cansend vcan0 19B#0000000F"],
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
    recommendedCommands: ["candump vcan0,244:7FF", "cansniffer -c vcan0", "cansend vcan0 244#00004650"],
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
    recommendedCommands: ["candump vcan0", "cansend vcan0 000#FFFFFFFFFFFFFFFF"],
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
    recommendedCommands: ["candump vcan0,7E0:7FF", "cansend vcan0 7E0#0210030000000000"],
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
    recommendedCommands: ["cansend vcan0 7E0#0210030000000000", "cansend vcan0 7E0#0322F19000000000", "cansend vcan0 7E0#0227010000000000"],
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
    recommendedCommands: ["STRIDE", "TARA", "AUTOSAR SecOC", "IDS CAN"],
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
    recommendedCommands: ["file ecu_brake_v2.bin", "binwalk ecu_brake_v2.bin", "strings -a ecu_brake_v2.bin", "arm-none-eabi-objdump -d ecu_brake_v2.bin", "hexdump -C ecu_brake_v2.bin"],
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
    recommendedCommands: ["python ids_parser.py --dt 10", "SocketCAN 0x0B0", "Renode RTOS", "ISO 26262"],
  },
];

export function getLab(id: string | number) {
  return labs.find((lab) => lab.id === Number(id));
}
