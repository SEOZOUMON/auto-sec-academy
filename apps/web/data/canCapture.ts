const messageId = "0x351";
export const angleSignal = { factor: 0.5, offset: 2, unit: "deg" } as const;

export const captureRequirements = {
  referenceTimeMs: 40,
  nominalPeriodMs: 20,
  toleranceMs: 2,
};

export const captureDbc = [
  'VERSION "AutoSecAcademy CAN capture v1"',
  "",
  "NS_ :",
  "BS_:",
  "BU_: Sensor Logger",
  "",
  `BO_ ${Number(messageId)} SensorStatus: 2 Sensor`,
  ` SG_ DeltaAngle : 7|16@0- (${angleSignal.factor},${angleSignal.offset}) [-16382|16385.5] "${angleSignal.unit}" Logger`,
].join("\n");

export const captureFrames = [
  { timeMs: 0, id: messageId, bytes: [0x00, 0x08] },
  { timeMs: 12, id: "0x482", bytes: [0x01, 0x73] },
  { timeMs: 20, id: messageId, bytes: [0x00, 0x0c] },
  { timeMs: 40, id: messageId, bytes: [0xff, 0xe2] },
  { timeMs: 60, id: messageId, bytes: [0xff, 0xec] },
  { timeMs: 75, id: "0x482", bytes: [0x01, 0x74] },
  { timeMs: 95, id: "0x482", bytes: [0x01, 0x75] },
  { timeMs: 100, id: messageId, bytes: [0x00, 0x12] },
  { timeMs: 120, id: messageId, bytes: [0x00, 0x10] },
  { timeMs: 140, id: messageId, bytes: [0x00, 0x0e] },
] as const;

type CaptureFrame = (typeof captureFrames)[number];

export function inspectAngle(frame: CaptureFrame) {
  if (frame.id !== messageId) return null;

  const bytes = Uint8Array.from(frame.bytes);
  const view = new DataView(bytes.buffer);
  const signed = view.getInt16(0, false);
  return {
    unsigned: view.getUint16(0, false),
    signed,
    physical: signed * angleSignal.factor + angleSignal.offset,
  };
}

export function decodeAngle(frame: CaptureFrame) {
  return inspectAngle(frame)?.physical ?? null;
}

const signalFrames = captureFrames.filter((frame) => frame.id === messageId);
export const practiceFrames = signalFrames.filter(({ timeMs }) => timeMs !== captureRequirements.referenceTimeMs);
export function captureHex(bytes: readonly number[]) {
  return bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, "0"));
}

export const practiceCaptureLog = practiceFrames.map(({ timeMs, id, bytes }) =>
  `(${(timeMs / 1000).toFixed(6)}) vcan0 ${id.slice(2)}#${captureHex(bytes).join("")}`,
).join("\n") + "\n";

const intervals = signalFrames.slice(1).map((frame, index) => {
  const startMs = signalFrames[index].timeMs;
  return { startMs, endMs: frame.timeMs, durationMs: frame.timeMs - startMs };
});
const longestInterval = intervals.reduce((longest, interval) =>
  interval.durationMs > longest.durationMs ? interval : longest,
);
const referenceFrame = signalFrames.find((frame) => frame.timeMs === captureRequirements.referenceTimeMs);

export const captureFindings = {
  referenceAngle: referenceFrame ? decodeAngle(referenceFrame) : null,
  longestInterval,
  outsideTolerance: intervals.filter(({ durationMs }) =>
    Math.abs(durationMs - captureRequirements.nominalPeriodMs) > captureRequirements.toleranceMs,
  ),
};
