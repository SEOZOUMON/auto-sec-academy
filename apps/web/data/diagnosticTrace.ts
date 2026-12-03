const clientId = 0x641;
const serverId = 0x649;

export type DiagnosticFrame = { ms: number; id: number; bytes: readonly number[] };

const request = { ms: 0, id: clientId, bytes: [0x03, 0x22, 0x01, 0x23] };
const first = { ms: 4, id: serverId, bytes: [0x10, 0x0a, 0x62, 0x01, 0x23, 0x56, 0x31, 0x2e] };
const flow = { ms: 5, id: clientId, bytes: [0x30, 0x00, 0x00] };
const final = { ms: 7, id: serverId, bytes: [0x21, 0x30, 0x2e, 0x33, 0x41] };

export const diagnosticTraces = [
  { id: "A", frames: [request, first, flow, final] },
  { id: "B", frames: [request, first, flow] },
  { id: "C", frames: [request, first, flow, { ...final, bytes: [0x22, ...final.bytes.slice(1)] }] },
  { id: "D", frames: [request, { ms: 4, id: serverId, bytes: [0x03, 0x7f, 0x22, 0x31] }] },
] as const;

export function hex(value: number) {
  return value.toString(16).toUpperCase().padStart(2, "0");
}

export const diagnosticLog = diagnosticTraces[0].frames.map(({ ms, id, bytes }) =>
  `(${(ms / 1000).toFixed(6)}) vcan0 ${hex(id)}#${bytes.map(hex).join("")}`,
).join("\n") + "\n";

type Reassembly =
  | { status: "complete"; payload: number[] }
  | { status: "incomplete" | "sequence_error" | "invalid"; payload?: never };

// Analyse une seule réponse des traces de cet exercice : CAN classique, adressage normal.
export function reassembleDiagnosticResponse(frames: readonly DiagnosticFrame[]): Reassembly {
  const responses = frames.filter(({ id }) => id === serverId);
  if (!responses.length) return { status: "incomplete" };
  const [start, ...following] = responses;
  const type = start.bytes[0] >> 4;
  if (type === 0) {
    const length = start.bytes[0] & 0xf;
    return length >= 1 && length <= 7 && start.bytes.length >= length + 1 && !following.length
      ? { status: "complete", payload: start.bytes.slice(1, length + 1) }
      : { status: "invalid" };
  }
  if (type !== 1 || start.bytes.length !== 8) return { status: "invalid" };
  const length = ((start.bytes[0] & 0xf) << 8) | start.bytes[1];
  if (length <= 7) return { status: "invalid" };

  const payload = start.bytes.slice(2);
  for (const [index, { bytes }] of following.entries()) {
    if (payload.length >= length || bytes.length < 2 || bytes.length > 8 || (bytes[0] >> 4) !== 2) return { status: "invalid" };
    if ((bytes[0] & 0xf) !== (index + 1) % 16) return { status: "sequence_error" };
    payload.push(...bytes.slice(1, 1 + length - payload.length));
  }
  return payload.length === length ? { status: "complete", payload } : { status: "incomplete" };
}
