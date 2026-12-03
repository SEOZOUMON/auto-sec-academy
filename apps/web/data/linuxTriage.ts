export const linuxBench = {
  expectedInterface: "vcan0",
  captureInterface: "vcan1",
  expectedId: "0x351",
  captureStart: "12.000",
  captureStop: "18.000",
} as const;

export const linuxObservations = [
  {
    id: "interfaces",
    label: "État de l’interface",
    source: "Relevé ip link à t = 20 s",
    text: "vcan0: <NOARP,UP,LOWER_UP> mtu 72 state UNKNOWN\n    link/can\nvcan1: <NOARP,UP,LOWER_UP> mtu 72 state UNKNOWN\n    link/can",
    reading: "Le drapeau UP indique que les interfaces sont activées administrativement à l’instant du relevé. Il ne documente pas leur trafic pendant la capture précédente.",
  },
  {
    id: "journal",
    label: "Journal du service",
    source: "Extrait synthétique du démarrage courant",
    text: `[ 11.000000] autosec-monitor: interface=${linuxBench.captureInterface} filtre=aucun\n[ 12.000000] autosec-monitor: capture_ouverte\n[ 18.000000] autosec-monitor: capture_fermee`,
    reading: "Le journal indique le choix du service et le moment de collecte. Compare cette interface à celle que le plan du banc demande d’observer.",
  },
  {
    id: "capture",
    label: "Capture CAN",
    source: `Interface ${linuxBench.captureInterface}, fenêtre t = ${linuxBench.captureStart} à ${linuxBench.captureStop} s, aucun filtre d’identifiant`,
    text: `t=13.250 s ${linuxBench.captureInterface} 482#0173\nt=14.750 s ${linuxBench.captureInterface} 482#0174`,
    reading: "Le relevé montre des trames 0x482 sur l’interface capturée. L’absence de 0x351 dans ce fichier renseigne uniquement sur son périmètre.",
  },
] as const;

export const linuxTriageQuestions = [
  { id: "scope", prompt: "Quel écart est établi par le journal et le plan du banc ?", options: [
    "Le message 0x351 n’a jamais été émis.",
    "La capture porte sur vcan1 alors que le flux recherché est attendu sur vcan0.",
    "vcan0 était désactivée pendant toute la mesure.",
  ], correct: 1, feedback: "Le plan et le journal nomment deux interfaces différentes." },
  { id: "snapshot", prompt: "Que permet de conclure le relevé de 20 s ?", options: [
    "Les interfaces étaient aussi actives entre 12 s et 18 s.",
    "Le flux 0x351 était présent sur vcan0.",
    "Les deux interfaces portaient le drapeau UP au moment du relevé.",
  ], correct: 2, feedback: "Le relevé décrit un état à 20 s. Il ne reconstitue ni l’état antérieur ni le trafic." },
  { id: "capture", prompt: "Quel constat est justifié par la capture ?", options: [
    "Le fichier contient des trames 0x482 sur vcan1. Il ne couvre pas vcan0.",
    "La capture confirme l’absence de 0x351 sur toutes les interfaces.",
    "Le journal et la capture démontrent une défaillance physique.",
  ], correct: 0, feedback: "Une trace établit ce qui est visible sur son interface et pendant sa fenêtre." },
  { id: "verify", prompt: "Quelle mesure permet de vérifier la présence du flux recherché ?", options: [
    "Refaire uniquement ip link après le test.",
    "Observer vcan0 pendant une nouvelle exécution du même scénario et consigner la fenêtre et les filtres.",
    "Relire seulement les trames 0x482.",
  ], correct: 1, feedback: "La prochaine mesure doit couvrir la bonne interface au moment où le stimulus de test est présent." },
] as const;

export const linuxTriageReport = [
  "AUTOSECACADEMY — RELEVE LINUX SYNTHETIQUE",
  `Plan du banc : flux ${linuxBench.expectedId} attendu sur ${linuxBench.expectedInterface} pendant le scénario.`,
  "",
  ...linuxObservations.flatMap(({ label, source, text }) => [label, source, text, ""]),
  "Compte rendu à compléter : constat établi, hypothèses et mesure suivante.",
].join("\n") + "\n";
