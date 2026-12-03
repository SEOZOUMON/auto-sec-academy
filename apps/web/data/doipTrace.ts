import { diagnosticTraces, hex, reassembleDiagnosticResponse } from "./diagnosticTrace";

const earlierResponse = reassembleDiagnosticResponse(diagnosticTraces[0].frames);
if (earlierResponse.status !== "complete") {
  throw new Error("Le relevé ISO-TP de référence doit contenir une réponse complète");
}

const diagnosticReplyBytes = [
  0x02, 0xfd, 0x80, 0x01, 0x00, 0x00, 0x00, 0x04 + earlierResponse.payload.length,
  0x12, 0x34, 0x0e, 0x01, ...earlierResponse.payload,
];

export const doipHeaders = [
  { name: "Version", count: 1, offset: 0, detail: "Indique la version de protocole portée par le message. Le scénario utilise la valeur 02 comme exemple." },
  { name: "Version inversée", count: 1, offset: 1, detail: "Contient le complément bit à bit de la version. Dans cet exemple, FD est le complément de 02." },
  { name: "Type de charge", count: 2, offset: 2, detail: "Indique quels champs suivre après l’en-tête. Ici 8001 désigne un message de diagnostic." },
  { name: "Longueur de charge", count: 4, offset: 4, detail: "Donne le nombre d’octets qui suivent les huit octets d’en-tête, en ordre réseau. Les adresses logiques font partie de la charge." },
] as const;

export const doipSamples = [
  { id: "A", bytes: [0x02, 0xfd, 0x80, 0x02, 0, 0, 0, 5, 0x12, 0x34, 0x0e, 0x01, 0x00] },
  { id: "B", bytes: diagnosticReplyBytes },
  { id: "C", bytes: diagnosticReplyBytes.slice(0, -4) },
] as const;

export function inspectDoip(bytes: readonly number[]) {
  if (bytes.length < 8) return { status: "incomplete" } as const;
  const view = new DataView(Uint8Array.from(bytes).buffer);
  const version = view.getUint8(0);
  const inverse = view.getUint8(1);
  const type = view.getUint16(2);
  const payloadLength = view.getUint32(4);
  const header = { version, inverse, type, payloadLength };
  if ((version ^ inverse) !== 0xff) return { status: "invalid_header", header } as const;
  if (bytes.length < 8 + payloadLength) return { status: "incomplete", header } as const;
  const payload = bytes.slice(8, 8 + payloadLength);
  if (type === 0x8002 && payload.length >= 5 && payload[4] === 0) {
    return { status: "transport_ack", header, payload } as const;
  }
  if (type === 0x8001 && payload.length >= 7 && payload[4] === 0x62) {
    return { status: "uds_response", header, payload } as const;
  }
  return { status: "other", header, payload } as const;
}

export const doipTraceText = [
  "DOIP ENTRAINEMENT - OCTETS EXTRAITS D'UN FLUX TCP SYNTHETIQUE",
  "Chaque ligne de donnees commence au premier octet de l'en-tete DoIP.",
  ...doipSamples.map(({ id, bytes }) => `${id} | ${bytes.map(hex).join(" ")}`),
].join("\n") + "\n";
