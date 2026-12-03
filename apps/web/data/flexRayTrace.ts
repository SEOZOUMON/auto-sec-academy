type Channel = "A" | "B";

const schedule = [
  { slot: 1, label: "État logique", channels: ["A", "B"], baseCycle: 0, repetition: 1 },
  { slot: 2, label: "Statut de mesure", channels: ["A"], baseCycle: 0, repetition: 2 },
] as const;

export const flexRayCycles = [0, 1] as const;
const observed: Readonly<Record<string, readonly Channel[]>> = {
  "0:1": ["A", "B"],
  "0:2": ["A"],
  "1:1": ["A"],
};

export const flexRayRows = flexRayCycles.flatMap((cycle) => schedule.map((entry) => {
  const key = `${cycle}:${entry.slot}`;
  const active = cycle % entry.repetition === entry.baseCycle;
  const seen = observed[key] ?? [];
  const expected: readonly Channel[] = active ? entry.channels : [];
  return { ...entry, key, cycle, seen, expected };
}));

export type FlexRayRow = (typeof flexRayRows)[number];

export function summarizeFlexRayRow({ expected, seen }: FlexRayRow) {
  if (seen.some((channel) => !expected.includes(channel))) return "unexpected_channel";
  if (expected.some((channel) => !seen.includes(channel))) return "missing_channel";
  return expected.length ? "matches" : "not_scheduled";
}

export function formatFlexRayChannels(channels: readonly Channel[]) {
  return channels.join(" + ") || "—";
}

export const flexRayCsv = [
  "cycle,slot,cycle_base,repetition,canal_a_attendu,canal_b_attendu,canal_a_observe,canal_b_observe",
  ...flexRayRows.map(({ cycle, slot, baseCycle, repetition, expected, seen }) =>
    [cycle, slot, baseCycle, repetition, Number(expected.includes("A")), Number(expected.includes("B")),
      Number(seen.includes("A")), Number(seen.includes("B"))].join(",")),
].join("\n") + "\n";
