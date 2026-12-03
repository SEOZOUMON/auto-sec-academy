import { linuxBench } from "./linuxTriage";

const targetId = Number(linuxBench.expectedId);
const canSffMask = 0x7ff;
const canEffFlag = 0x80000000;
const canRtrFlag = 0x40000000;

export const socketcanScope = {
  interface: linuxBench.expectedInterface,
  idLabel: linuxBench.expectedId,
  startMs: Math.round(Number(linuxBench.captureStart) * 1000),
  stopMs: Math.round(Number(linuxBench.captureStop) * 1000),
} as const;

export const socketcanMasks = {
  idOnly: canSffMask,
  standardData: (canSffMask | canEffFlag | canRtrFlag) >>> 0,
} as const;

type AuditFrame = {
  label: string;
  ms: number;
  interface: string;
  id: number;
  extended?: boolean;
  remote?: boolean;
  data: string;
};

export const socketcanFrames: readonly AuditFrame[] = [
  { label: "A", ms: 11999, interface: "vcan0", id: targetId, data: "0010" },
  { label: "B", ms: 12000, interface: "vcan0", id: targetId, data: "0011" },
  { label: "C", ms: 13000, interface: "vcan0", id: 0x1351, extended: true, data: "0012" },
  { label: "D", ms: 14000, interface: "vcan0", id: targetId, remote: true, data: "" },
  { label: "E", ms: 15000, interface: "vcan1", id: targetId, data: "0013" },
  { label: "F", ms: 16000, interface: "vcan0", id: 0x482, data: "0014" },
  { label: "G", ms: 18000, interface: "vcan0", id: targetId, data: "0015" },
];

export function socketcanMaskMatches(frame: AuditFrame, mask: number) {
  const encoded = frame.id | (frame.extended ? canEffFlag : 0) | (frame.remote ? canRtrFlag : 0);
  return (encoded & mask) === (targetId & mask);
}

export function socketcanVerdict(frame: AuditFrame, mask: number = socketcanMasks.standardData) {
  if (frame.interface !== socketcanScope.interface) return "interface";
  if (frame.ms < socketcanScope.startMs || frame.ms >= socketcanScope.stopMs) return "window";
  return socketcanMaskMatches(frame, mask) ? "keep" : "filter";
}

export function socketcanId(frame: AuditFrame) {
  return frame.id.toString(16).toUpperCase().padStart(frame.extended ? 8 : 3, "0");
}

export function socketcanFormat(frame: AuditFrame) {
  return `${frame.extended ? "Étendu" : "Standard"} · ${frame.remote ? "Distante" : "Données"}`;
}

export const socketcanLog = socketcanFrames.map((frame) =>
  `(${(frame.ms / 1000).toFixed(6)}) ${frame.interface} ${socketcanId(frame)}#${frame.remote ? "R" : frame.data}`,
).join("\n") + "\n";
