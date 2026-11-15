export type LabDifficulty = "Débutant" | "Intermédiaire" | "Avancé" | "Expert";

export type LabDefinition = {
  id: number;
  slug: string;
  title: string;
  description: string;
  objectives: string;
  difficulty: LabDifficulty;
  estimatedMinutes: number;
  scenarioType: "icsim_recon" | "icsim_spoofing" | "icsim_dos" | "uds_diag";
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
    flag: "FLAG{uds_extended_session}",
    flagLabel: "Session UDS étendue",
    points: 200,
    recommendedCommands: ["candump vcan0,7E0:7FF", "cansend vcan0 7E0#0210030000000000"],
  },
];

export function getLab(id: string | number) {
  return labs.find((lab) => lab.id === Number(id));
}
