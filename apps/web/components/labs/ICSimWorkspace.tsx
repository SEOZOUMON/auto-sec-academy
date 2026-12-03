"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveValidatedFlag, syncLabFlag } from "../../lib/storage";
import type { LabDefinition } from "../../data/labs";

type Frame = { id: string; data: string; source: string };
type DoorState = [boolean, boolean, boolean, boolean];
type BlinkState = "left" | "right" | "hazard" | null;
type CaptureMode = "candump" | "sniffer" | null;
type ScriptState = {
  name: string;
  code: string;
  reader: boolean;
  sender: boolean;
  remaining: number | null;
  count: number;
};
type CleanupAction =
  | { type: "send"; id: string; data: string }
  | { type: "print"; text: string };
type DbcSignal = {
  name: string;
  id: string;
  startBit: number;
  length: number;
  endian: "@1+" | "@0+";
  factor: number;
  offset: number;
  min: number;
  max: number;
  unit: string;
};

const snifferIds = ["102", "188", "19B", "244", "320", "410"];
const doorNames = ["AV G", "AV D", "AR G", "AR D"];
const backgroundFrames: Frame[] = [
  { id: "102", data: "18 00 00 00 00 00 00 00", source: "powertrain" },
  { id: "320", data: "2F 80 10 00 00 00 00 00", source: "body" },
  { id: "410", data: "04 1A 00 7C 00 00 00 00", source: "gateway" },
];

const initialFiles: Record<string, string> = {
  "monitor_can.py": `import can

bus = can.interface.Bus(channel="vcan0", interface="socketcan")
last_id = None
for msg in bus:
    if msg.arbitration_id != last_id:
        print(f"[MONITOR] ID changed: 0x{msg.arbitration_id:03X} {msg.data.hex(" ")}")
        last_id = msg.arbitration_id`,
  "attack_loop.py": `import can
import time

bus = can.interface.Bus(channel="vcan0", interface="socketcan")
while True:
    bus.send(can.Message(arbitration_id=0x188, data=[0x01, 0, 0, 0, 0, 0, 0, 0]))
    print("[ATTACK] clignotant gauche injecté")
    time.sleep(0.2)`,
  "ids_watch.py": `import can
import time
from collections import Counter

bus = can.interface.Bus(channel="vcan0", interface="socketcan")
counts = Counter()
window = time.time()
for msg in bus:
    counts[msg.arbitration_id] += 1
    if time.time() - window >= 1:
        for can_id, count in counts.items():
            if count > 5:
                print(f"[IDS ALERT] 0x{can_id:03X}: {count} trames/s")
        counts.clear()
        window = time.time()`,
};

function normalizeHex(value: string) {
  return value.replace(/^0x/i, "").toUpperCase().padStart(3, "0");
}

function formatFrame(frame: Frame) {
  return `vcan0  ${frame.id}   [${frame.data.split(" ").length}]  ${frame.data}`;
}

function parseData(value: string) {
  const numbers = value.split(",").map((part) => part.trim()).filter(Boolean);
  return numbers.map((part) => {
    const parsed = Number(part);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(255, parsed)) : Number.parseInt(part, 16) || 0;
  });
}

function extractCanSends(code: string) {
  const sends: Array<{ id: string; data: string }> = [];
  const pattern = /bus\.send\s*\(\s*can\.Message\s*\(\s*arbitration_id\s*=\s*(0x[0-9a-f]+|\d+)\s*,\s*data\s*=\s*\[([^\]]*)\]/gi;
  let match = pattern.exec(code);
  while (match) {
    const id = normalizeHex(Number(match[1]).toString(16));
    const data = parseData(match[2]).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    sends.push({ id, data });
    match = pattern.exec(code);
  }
  return sends;
}

function extractPrints(code: string) {
  return [...code.matchAll(/print\s*\(\s*["'`](.*?)["'`]\s*\)/g)].map((match) => match[1]);
}

function extractCleanupActions(code: string): CleanupAction[] {
  const lines = code.split(/\r?\n/);
  const actions: Array<CleanupAction & { order: number }> = [];

  lines.forEach((line, index) => {
    const block = line.match(/^(\s*)(?:finally|except\s+KeyboardInterrupt)\s*:/i);
    if (!block) return;
    const blockIndent = block[1].length;
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const current = lines[cursor];
      if (current.trim() && current.search(/\S/) <= blockIndent) break;
      const sends = extractCanSends(current);
      sends.forEach((send) => actions.push({ ...send, type: "send", order: cursor }));
      extractPrints(current).forEach((text) => actions.push({ type: "print", text, order: cursor }));
    }
  });

  return actions.sort((left, right) => left.order - right.order).map(({ order: _order, ...action }) => action);
}

function parseCandumpLog(text: string): Frame[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const compact = line.match(/(?:\(\S+\)\s+)?(?:\S+\s+)?([0-9A-Fa-f]+)#([0-9A-Fa-f]+)/);
    if (compact) return [{ id: normalizeHex(compact[1]), data: compact[2].match(/.{1,2}/g)?.join(" ") ?? "", source: "import" }];
    const spaced = line.match(/(?:\S+\s+)?([0-9A-Fa-f]+)\s+\[\d+\]\s+((?:[0-9A-Fa-f]{2}\s*)+)/);
    if (spaced) return [{ id: normalizeHex(spaced[1]), data: spaced[2].trim().toUpperCase(), source: "import" }];
    return [];
  });
}

function extractRawBits(data: string, startBit: number, length: number, endian: DbcSignal["endian"]) {
  const bytes = data.split(" ").map((byte) => Number.parseInt(byte, 16) || 0);
  let value = 0;
  if (endian === "@1+") {
    for (let bit = 0; bit < length; bit += 1) value |= ((bytes[Math.floor((startBit + bit) / 8)] ?? 0) >> ((startBit + bit) % 8) & 1) << bit;
  } else {
    let byteIndex = Math.floor(startBit / 8);
    let bitIndex = startBit % 8;
    for (let bit = 0; bit < length; bit += 1) {
      value = (value << 1) | ((bytes[byteIndex] ?? 0) >> bitIndex & 1);
      if (bitIndex === 0) {
        byteIndex -= 1;
        bitIndex = 7;
      } else {
        bitIndex -= 1;
      }
    }
  }
  return value;
}

function decodeSignal(frame: Frame, signal: DbcSignal) {
  const raw = extractRawBits(frame.data, signal.startBit, signal.length, signal.endian);
  return Math.min(signal.max, Math.max(signal.min, raw * signal.factor + signal.offset));
}

function signalCoversBit(bit: number, signal: DbcSignal) {
  if (signal.endian === "@1+") return bit >= signal.startBit && bit < signal.startBit + signal.length;
  let byteIndex = Math.floor(signal.startBit / 8);
  let bitIndex = signal.startBit % 8;
  for (let index = 0; index < signal.length; index += 1) {
    if (byteIndex * 8 + bitIndex === bit) return true;
    if (bitIndex === 0) {
      byteIndex -= 1;
      bitIndex = 7;
    } else {
      bitIndex -= 1;
    }
  }
  return false;
}

function decodeFrame(frame: Frame, signals: DbcSignal[]) {
  const decoded = signals
    .filter((signal) => normalizeHex(signal.id) === frame.id)
    .map((signal) => `${signal.name}: ${decodeSignal(frame, signal).toFixed(2)} ${signal.unit}`.trim())
    .join(" · ");
  return decoded ? `  -->  ${decoded}` : "";
}

function parseDbc(text: string): DbcSignal[] {
  const signals: DbcSignal[] = [];
  let currentId = "";
  text.split(/\r?\n/).forEach((line) => {
    const message = line.match(/^\s*BO_\s+(\d+)\s+/);
    if (message) {
      currentId = normalizeHex(Number(message[1]).toString(16));
      return;
    }
    const signal = line.match(/^\s*SG_\s+([A-Za-z_][\w]*)\s*:\s*(\d+)\|(\d+)@([01])([+-])\s*\(([-+0-9.eE]+),([-+0-9.eE]+)\)\s*\[([-+0-9.eE]+)\|([-+0-9.eE]+)\]\s*"([^"]*)"/);
    if (signal && currentId) {
      signals.push({
        name: signal[1],
        id: currentId,
        startBit: Number(signal[2]),
        length: Number(signal[3]),
        endian: signal[4] === "1" ? "@1+" : "@0+",
        factor: Number(signal[6]),
        offset: Number(signal[7]),
        min: Number(signal[8]),
        max: Number(signal[9]),
        unit: signal[10],
      });
    }
  });
  return signals;
}

function dbcText(signals: DbcSignal[]) {
  const messages = new Map<string, DbcSignal[]>();
  signals.forEach((signal) => messages.set(signal.id, [...(messages.get(signal.id) ?? []), signal]));
  const lines = ['VERSION ""', "", "NS_ :", "    NS_DESC_", "BS_:", "BU_: ECU_GATEWAY CLUSTER", ""];
  messages.forEach((items, id) => {
    const numericId = Number.parseInt(id, 16) || 0;
    lines.push(`BO_ ${numericId} Msg_${id}: 8 ECU_GATEWAY`);
    items.forEach((signal) => lines.push(` SG_ ${signal.name} : ${signal.startBit}|${signal.length}${signal.endian} (${signal.factor},${signal.offset}) [${signal.min}|${signal.max}] "${signal.unit}" CLUSTER`));
  });
  return `${lines.join("\n")}\n`;
}

const IDLE_RPM = 850;

export default function ICSimWorkspace({
  lab,
  onValidated,
  onFlagReady,
}: {
  lab: LabDefinition;
  onValidated: () => void;
  onFlagReady?: (flag: string) => void;
}) {
  const initialRpm = lab.id === 1 ? 0 : IDLE_RPM;
  const [speed, setSpeed] = useState(0);
  const [rpm, setRpm] = useState(initialRpm);
  const [blink, setBlink] = useState<BlinkState>(null);
  const [doors, setDoors] = useState<DoorState>([false, false, false, false]);
  const [dos, setDos] = useState(false);
  const [terminalLines, setTerminalLines] = useState<string[]>([
    "Console CAN simulée · bus virtuel prêt.",
    "Tapez « help » pour afficher les commandes disponibles.",
  ]);
  const [command, setCommand] = useState("");
  const [captureMode, setCaptureMode] = useState<CaptureMode>(null);
  const [filterId, setFilterId] = useState<string | null>(null);
  const [captureLog, setCaptureLog] = useState<Frame[]>([]);
  const [snifferRows, setSnifferRows] = useState<Record<string, string>>({});
  const [highlightedBytes, setHighlightedBytes] = useState<Record<string, number[]>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [files, setFiles] = useState<Record<string, string>>(initialFiles);
  const [editorFile, setEditorFile] = useState<string | null>(null);
  const [editorValue, setEditorValue] = useState("");
  const [scriptName, setScriptName] = useState<string | null>(null);
  const [readerActive, setReaderActive] = useState(false);
  const [scriptActive, setScriptActive] = useState(false);
  const [bashActive, setBashActive] = useState(false);
  const [progress, setProgress] = useState({ observed: false, injected: false, objective: false });
  const [validated, setValidated] = useState(false);
  const [leftTab, setLeftTab] = useState<"cluster" | "dbc">("cluster");
  const [dbcSignals, setDbcSignals] = useState<DbcSignal[]>([]);
  const [dbcDraft, setDbcDraft] = useState<DbcSignal>({ name: "VitesseVehicule", id: "0x244", startBit: 16, length: 16, endian: "@0+", factor: 0.01, offset: 0, min: 0, max: 250, unit: "km/h" });
  const [importedFile, setImportedFile] = useState("");
  const [bridgeState, setBridgeState] = useState<"disconnected" | "connected">("disconnected");
  const [dbcDump, setDbcDump] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const scriptTimerRef = useRef<number | null>(null);
  const snifferRowsRef = useRef<Record<string, string>>({});
  const scriptRef = useRef<ScriptState | null>(null);
  const validatedRef = useRef(false);
  const terminalSelectionRef = useRef<HTMLDivElement>(null);
  const bridgeRef = useRef<WebSocket | null>(null);
  const dbcSignalsRef = useRef<DbcSignal[]>([]);
  const dbcDumpRef = useRef(false);
  const lastAttack188Ref = useRef(0);
  const attackBlinkActiveRef = useRef(false);

  const append = useCallback((lines: string | string[]) => {
    setTerminalLines((current) => [...current, ...(Array.isArray(lines) ? lines : [lines])]);
  }, []);

  const markObservation = useCallback(() => {
    if (captureMode) setProgress((current) => ({ ...current, observed: true }));
  }, [captureMode]);

  const validate = useCallback(() => {
    if (validatedRef.current) return;
    validatedRef.current = true;
    setValidated(true);
    setProgress((current) => ({ ...current, objective: true }));
    saveValidatedFlag(lab.flag);
    void syncLabFlag(lab.id, lab.flag);
    append(`✓ Objectif atteint : ${lab.flag} (+${lab.points} points)`);
    onValidated();
  }, [append, lab, onValidated]);

  const checkObjective = useCallback((id: string, data: string) => {
    const clean = data.replace(/[^0-9A-F]/gi, "").toUpperCase();
    const normalized = normalizeHex(id);
    if (lab.scenarioType === "icsim_recon" && normalized === "19B" && clean.endsWith("0F")) validate();
    if (lab.scenarioType === "icsim_spoofing" && normalized === "244" && Number.parseInt(clean.slice(4, 8), 16) / 100 > 180) validate();
    if (lab.scenarioType === "icsim_dos" && normalized === "000") validate();
  }, [lab.scenarioType, validate]);

  const handleReaderFrame = useCallback((frame: Frame) => {
    const script = scriptRef.current;
    if (!script?.reader) return;
    if (script.name === "monitor_can.py") {
      const previous = snifferRowsRef.current.__monitor;
      if (previous !== frame.id) {
        append(`[MONITOR] ID changed: 0x${frame.id} ${frame.data.toLowerCase()}`);
        snifferRowsRef.current.__monitor = frame.id;
      }
    } else if (script.name === "ids_watch.py") {
      const key = `__count_${frame.id}`;
      const count = Number(snifferRowsRef.current[key] ?? "0") + 1;
      snifferRowsRef.current[key] = String(count);
      if (count === 6) append(`[IDS ALERT] 0x${frame.id}: plus de 5 trames/s`);
    } else {
      append(`[PYTHON] trame reçue: ${formatFrame(frame)}`);
    }
  }, [append]);

  const recordFrame = useCallback((frame: Frame, highlight = false, persist = true) => {
    const previous = snifferRowsRef.current[frame.id]?.split(" ") ?? [];
    const bytes = frame.data.split(" ");
    const changed = bytes.flatMap((byte, index) => byte !== previous[index] ? [index] : []);
    snifferRowsRef.current[frame.id] = frame.data;
    setSnifferRows((current) => ({ ...current, [frame.id]: frame.data }));
    setCaptureLog((current) => [...current, frame]);
    if (persist) setTerminalLines((current) => [...current, `${formatFrame(frame)}${dbcDumpRef.current ? decodeFrame(frame, dbcSignalsRef.current) : ""}`]);
    if (highlight) {
      setHighlightedBytes((current) => ({ ...current, [frame.id]: changed }));
      window.setTimeout(() => setHighlightedBytes((current) => ({ ...current, [frame.id]: [] })), 2000);
    }
    handleReaderFrame(frame);
  }, [handleReaderFrame]);

  useEffect(() => {
    dbcSignalsRef.current = dbcSignals;
  }, [dbcSignals]);

  useEffect(() => {
    dbcDumpRef.current = dbcDump;
  }, [dbcDump]);

  const applyFrame = useCallback((id: string, rawData: string) => {
    const normalized = normalizeHex(id);
    const clean = rawData.replace(/[^0-9A-F]/gi, "").toUpperCase();
    if (normalized === "188") {
      const mode = clean.slice(0, 2);
      setBlink(mode === "01" ? "left" : mode === "02" ? "right" : mode === "03" ? "hazard" : null);
    }
    if (normalized === "19B") {
      const mask = Number.parseInt(clean.slice(-2), 16);
      if (Number.isFinite(mask)) setDoors([0, 1, 2, 3].map((bit) => Boolean(mask & (1 << bit))) as DoorState);
    }
    if (normalized === "244" && clean.length >= 8) {
      const value = Number.parseInt(clean.slice(4, 8), 16);
      if (Number.isFinite(value)) {
        const nextSpeed = Math.min(240, Math.round(value / 100));
        setSpeed(nextSpeed);
        setRpm((current) => current === 0 && nextSpeed === 0 ? 0 : IDLE_RPM + nextSpeed * 28);
      }
    }
    if (normalized === "000") setDos(true);
  }, []);

  const emit = useCallback((id: string, data: string, source = "student", injection = false) => {
    const frame: Frame = {
      id: normalizeHex(id),
      data: data.toUpperCase().match(/.{1,2}/g)?.join(" ") ?? data.toUpperCase(),
      source,
    };
    if (frame.id === "188") {
      const mode = frame.data.replace(/\s/g, "").slice(0, 2);
      const attackSource = source === "student" || source === "python" || source === "bash" || source === "replay";
      if (attackSource) {
        attackBlinkActiveRef.current = mode !== "00";
        lastAttack188Ref.current = Date.now();
      } else if (source === "driver" && mode === "00") {
        attackBlinkActiveRef.current = false;
      }
    }
    applyFrame(frame.id, frame.data);
    recordFrame(frame, source === "student" || source === "replay" || source === "python", true);
    if (bridgeRef.current?.readyState === WebSocket.OPEN && source !== "bridge" && source !== "import") {
      bridgeRef.current.send(JSON.stringify({ id: frame.id, data: frame.data.replaceAll(" ", "") }));
    }
    if (injection) {
      setProgress((current) => ({ ...current, injected: true }));
      checkObjective(frame.id, frame.data);
    }
    return frame;
  }, [applyFrame, checkObjective, recordFrame]);

  const toggleBridge = () => {
    if (bridgeRef.current) {
      bridgeRef.current.close();
      bridgeRef.current = null;
      setBridgeState("disconnected");
      append("Pont WebSocket déconnecté.");
      return;
    }
    const socket = new WebSocket("ws://127.0.0.1:8765");
    bridgeRef.current = socket;
    socket.onopen = () => {
      setBridgeState("connected");
      append("Pont connecté à vcan0 local via WebSocket.");
    };
    socket.onmessage = (event) => {
      try {
        const frame = JSON.parse(event.data) as { id: string; data: string };
        if (frame.id && frame.data) emit(frame.id, frame.data, "bridge", false);
      } catch {
        append("Pont WebSocket : message JSON ignoré.");
      }
    };
    socket.onerror = () => append("Pont WebSocket indisponible : lancez scripts/vcan_bridge.py.");
    socket.onclose = () => {
      bridgeRef.current = null;
      setBridgeState("disconnected");
    };
  };

  useEffect(() => () => bridgeRef.current?.close(), []);

  const stopProcess = useCallback((showInterrupt = true) => {
    const activeScript = scriptRef.current;
    if (activeScript) {
      const cleanup = extractCleanupActions(activeScript.code);
      cleanup.forEach((action) => {
        if (action.type === "send") emit(action.id, action.data, "python", false);
        else append(action.text);
      });
      if (cleanup.length) append(`[python3] nettoyage d’interruption exécuté pour ${activeScript.name}`);
    }
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (scriptTimerRef.current !== null) window.clearInterval(scriptTimerRef.current);
    timerRef.current = null;
    scriptTimerRef.current = null;
    setCaptureMode(null);
    setDbcDump(false);
    setReaderActive(false);
    setScriptActive(false);
    setBashActive(false);
    setScriptName(null);
    scriptRef.current = null;
    if (showInterrupt) append("^C");
  }, [append, emit]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!attackBlinkActiveRef.current || Date.now() - lastAttack188Ref.current <= 1500) return;
      attackBlinkActiveRef.current = false;
      append("[BCM] aucune trame 0x188 depuis 1,5 s · reprise du contrôle légitime");
      emit("188", "00000000", "bcm", false);
    }, 100);
    return () => window.clearInterval(timer);
  }, [append, emit]);

  useEffect(() => {
    if (!captureMode && !readerActive) return;
    timerRef.current = window.setInterval(() => {
      const frame = dos
        ? { id: "000", data: "FF FF FF FF FF FF FF FF", source: "flood" }
        : backgroundFrames[Math.floor(Math.random() * backgroundFrames.length)];
      recordFrame(frame, false, true);
    }, 520);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [captureMode, dos, readerActive, recordFrame]);

  useEffect(() => {
    terminalRef.current?.scrollTo({ top: terminalRef.current.scrollHeight });
  }, [terminalLines, snifferRows]);

  const openEditor = useCallback((name = "monitor_can.py") => {
    const normalized = name.endsWith(".py") ? name : `${name}.py`;
    setEditorFile(normalized);
    setEditorValue(files[normalized] ?? "");
  }, [files]);

  const saveEditor = () => {
    if (!editorFile) return;
    setFiles((current) => ({ ...current, [editorFile]: editorValue }));
    append(`[nano] ${editorFile} enregistré (${editorValue.length} octets).`);
    setEditorFile(null);
  };

  const runPython = useCallback((code: string, name: string) => {
    const sends = extractCanSends(code);
    const reader = /for\s+msg\s+in\s+bus|bus\.recv\s*\(/.test(code);
    const continuous = /while\s+True|while\s+true/.test(code);
    const rangeMatch = code.match(/range\s*\(\s*(\d+)\s*\)/);
    const remaining = rangeMatch ? Number(rangeMatch[1]) : continuous ? null : sends.length;
    const prints = extractPrints(code);
    setScriptName(name);
    setScriptActive(true);
    setReaderActive(reader);
    scriptRef.current = { name, code, reader, sender: sends.length > 0, remaining, count: 0 };
    append(`python3: exécution de ${name}${continuous || reader ? " (processus continu)" : ""}`);
    if (prints.length) append(prints);
    if (!sends.length && !reader) {
      setScriptActive(false);
      setScriptName(null);
      scriptRef.current = null;
      append("python3: script terminé.");
      return;
    }
    const tick = () => {
      const active = scriptRef.current;
      if (!active) return;
      active.count += 1;
      sends.forEach((frame) => emit(frame.id, frame.data, "python", true));
      if (active.remaining !== null) {
        active.remaining -= 1;
        if (active.remaining <= 0) {
          if (scriptTimerRef.current !== null) window.clearInterval(scriptTimerRef.current);
          scriptTimerRef.current = null;
          setScriptActive(false);
          setScriptName(null);
          setReaderActive(false);
          scriptRef.current = null;
          append("python3: script terminé.");
        }
      }
    };
    if (sends.length && (continuous || (remaining ?? 0) > 1)) {
      scriptTimerRef.current = window.setInterval(tick, 200);
    } else {
      tick();
    }
  }, [append, emit]);

  const runBashLoop = useCallback((input: string) => {
    const match = input.match(/cansend\s+vcan0\s+([0-9A-Fa-f]+)#([0-9A-Fa-f]+).*sleep\s+([0-9.]+)/i);
    if (!match) {
      append("bash: boucle attendue: while true; do cansend vcan0 ID#DATA; sleep 0.2; done");
      return;
    }
    const delay = Math.max(50, Number(match[3]) * 1000);
    setBashActive(true);
    append("bash: boucle continue démarrée (Ctrl+C ou stop pour interrompre)");
    const tick = () => emit(match[1], match[2], "bash", true);
    tick();
    scriptTimerRef.current = window.setInterval(tick, delay);
  }, [append, emit]);

  const processCommand = useCallback((raw: string) => {
    const input = raw.trim();
    if (!input) return;
    setHistory((current) => [...current.filter((item) => item !== input), input].slice(-40));
    setHistoryIndex(-1);
    append(`root@icsim:~# ${input}`);
    const parts = input.split(/\s+/);
    const verb = parts[0];
    if (verb === "help") {
      append([
        "ip link show vcan0 · candump [-l] vcan0[,ID:7FF] · cansniffer -c vcan0",
        "cansend vcan0 <ID>#<DATA> · canplayer -I candump.log",
        "ls · pwd · cat <fichier> · rm <fichier> · echo \"...\" > <fichier>",
        "nano <fichier.py> · python3 <fichier.py> · python3 -c \"...\"",
        "stop · clear",
      ]);
      return;
    }
    if (verb === "clear") {
      setTerminalLines([]);
      return;
    }
    if (verb === "stop" || input === "\u0003") {
      stopProcess();
      return;
    }
    if (/^while\s+(true|true;)\s+do\s+/i.test(input)) {
      runBashLoop(input);
      return;
    }
    if (/^(ip link show|ifconfig)\s+\S+$/i.test(input)) {
      const device = parts[parts[0] === "ip" ? 3 : 1];
      append(device === "vcan0"
        ? ["3: vcan0: <NOARP,UP,LOWER_UP> mtu 72 qdisc pfifo_fast state UNKNOWN", "    link/can"]
        : `Cannot find device "${device}" (utilisez l'interface virtuelle vcan0)`);
      return;
    }
    if (verb === "pwd") {
      append("/home/student");
      return;
    }
    if (verb === "ls") {
      append(Object.keys(files).sort().join("  "));
      return;
    }
    if (verb === "cat") {
      const name = parts[1];
      append(name && files[name] !== undefined ? files[name] : `cat: ${name ?? ""}: Aucun fichier ou dossier de ce type`);
      return;
    }
    if (verb === "rm") {
      const name = parts[1];
      if (!name || files[name] === undefined) append(`rm: impossible de supprimer '${name ?? ""}': Aucun fichier ou dossier de ce type`);
      else {
        setFiles((current) => {
          const next = { ...current };
          delete next[name];
          return next;
        });
        append(`rm: ${name} supprimé`);
      }
      return;
    }
    if (verb === "echo") {
      const redirect = input.match(/^echo\s+(["'])([\s\S]*)\1\s*>\s*(\S+)$/i);
      if (!redirect) {
        append("Usage: echo \"texte\" > fichier");
        return;
      }
      setFiles((current) => ({ ...current, [redirect[3]]: redirect[2] }));
      append(`[fs] ${redirect[3]} écrit.`);
      return;
    }
    if (verb === "nano") {
      openEditor(parts[1] ?? "monitor_can.py");
      return;
    }
    if (verb === "python3") {
      const inline = input.match(/^python3\s+-c\s+(["'])([\s\S]*)\1$/i);
      if (inline) {
        runPython(inline[2], "one-liner.py");
        return;
      }
      const name = parts[1];
      if (!name || files[name] === undefined) {
        append(`python3: can't open file '${name ?? ""}': Aucun fichier ou dossier de ce type`);
        return;
      }
      runPython(files[name], name);
      return;
    }
    if (verb === "candump") {
      const device = parts.find((part) => /^v?can\d+(?:,[0-9A-Fa-f]+:7FF)?$|^eth\d+$/i.test(part));
      if (device && !device.toLowerCase().startsWith("vcan0")) {
        append(`Cannot find device "${device}" (utilisez l'interface virtuelle vcan0)`);
        return;
      }
      if (!device) {
        append("candump: interface vcan0 manquante. Exemple: candump vcan0");
        return;
      }
      const match = input.match(/vcan0,([0-9A-Fa-f]+):7FF/i);
      setFilterId(match ? normalizeHex(match[1]) : null);
      setDbcDump(/\s--dbc(?:\s|$)/i.test(input));
      setCaptureMode("candump");
      setReaderActive(false);
      append(input.includes("-l") ? "Capture active avec journalisation dans candump.log." : "Capture active sur vcan0.");
      append("Utilisez « stop » ou Ctrl+C pour arrêter.");
      return;
    }
    if (verb === "cansniffer") {
      if (!/^cansniffer\s+-c\s+vcan0$/i.test(input)) {
        append("Usage: cansniffer -c vcan0");
        return;
      }
      setCaptureMode("sniffer");
      setDbcDump(false);
      setFilterId(null);
      append("cansniffer actif · les octets modifiés restent en surbrillance 2 secondes.");
      return;
    }
    if (verb === "canplayer") {
      const requested = input.match(/^canplayer\s+-I\s+(\S+)$/i)?.[1];
      const replay = requested && files[requested] ? parseCandumpLog(files[requested]) : requested === "candump.log" ? captureLog : [];
      if (!requested || !replay.length) {
        append("canplayer: usage canplayer -I <fichier.log> (journal vide ou syntaxe incorrecte)");
        return;
      }
      replay.forEach((frame) => emit(frame.id, frame.data.replaceAll(" ", ""), "replay", true));
      append(`Replay de ${replay.length} trames depuis ${requested} sur vcan0.`);
      return;
    }
    if (verb === "cansend") {
      const match = input.match(/^cansend\s+(\S+)\s+([0-9A-Fa-f]+)#([0-9A-Fa-f]*)$/i);
      const device = parts[1];
      if (device !== "vcan0") {
        append(`Cannot find device "${device ?? ""}" (utilisez l'interface virtuelle vcan0)`);
        return;
      }
      if (!match || match[2].length > 3 || match[3].length % 2 !== 0 || match[3].length > 16) {
        append("Usage: cansend <device> <can_id>#{data} — Exemple: cansend vcan0 188#01000000");
        return;
      }
      emit(match[2], match[3], "student", true);
      return;
    }
    append(`${verb} · commande indisponible dans la console simulée. Tape « help » pour le Lab ou utilise ton terminal Linux local.`);
  }, [append, captureLog, emit, files, openEditor, runBashLoop, runPython, stopProcess]);

  const runDriver = (action: string) => {
    markObservation();
    if (action === "accelerate" || action === "brake") {
      const next = Math.max(0, Math.min(240, speed + (action === "accelerate" ? 20 : -20)));
      emit("244", `0000${Math.round(next * 100).toString(16).padStart(4, "0")}`, "driver");
      return;
    }
    if (action === "left" || action === "right") {
      const next = blink === action ? null : action;
      emit("188", next === "left" ? "01000000" : next === "right" ? "02000000" : "00000000", "driver");
      return;
    }
    if (action === "hazard") emit("188", blink === "hazard" ? "00000000" : "03000000", "driver");
    if (action === "stopBlink") emit("188", "00000000", "driver");
    if (action === "lockAll") emit("19B", "00000000", "driver");
    if (action === "unlockAll") emit("19B", "0000000F", "driver");
  };

  const toggleDoor = (index: number) => {
    markObservation();
    const next = [...doors] as DoorState;
    next[index] = !next[index];
    const mask = next.reduce((value, unlocked, bit) => value | (unlocked ? 1 << bit : 0), 0);
    emit("19B", `000000${mask.toString(16).padStart(2, "0")}`, "driver");
  };

  const resetVehicle = () => {
    setSpeed(0);
    setRpm(initialRpm);
    setBlink(null);
    setDoors([false, false, false, false]);
    setDos(false);
    append("ECU reset : vitesse 0, portes verrouillées, alerte DoS effacée.");
  };

  const handleTerminalMouseDown = () => {
    if (window.getSelection()?.toString().length === 0) inputRef.current?.focus();
  };

  const handleTerminalKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === "c" || event.key === "C") && event.ctrlKey) {
      if (window.getSelection()?.toString().length) return;
      event.preventDefault();
      stopProcess();
      return;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const next = event.key === "ArrowUp" ? Math.min(historyIndex + 1, history.length - 1) : Math.max(historyIndex - 1, -1);
      setHistoryIndex(next);
      setCommand(next < 0 ? "" : history[history.length - 1 - next]);
    }
  };

  const copyLogs = async () => {
    await navigator.clipboard.writeText(terminalLines.join("\n"));
    append("✓ Logs copiés dans le presse-papiers.");
  };

  const exportDbc = () => {
    const signals = dbcSignals.length ? dbcSignals : addDraftSignal();
    if (!signals.length) return;
    const blob = new Blob([dbcText(signals)], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "autosec-signals.dbc";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importDbc = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const imported = parseDbc(await file.text());
    setDbcSignals(imported);
    append(`[import] ${file.name}: ${imported.length} signal(s) DBC chargé(s).`);
    event.target.value = "";
  };

  const importLog = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    const imported = parseCandumpLog(content);
    setFiles((current) => ({ ...current, [file.name]: content }));
    setImportedFile(file.name);
    imported.forEach((frame) => {
      applyFrame(frame.id, frame.data);
      recordFrame(frame, false, false);
    });
    append(`[import] ${file.name}: ${imported.length} trames chargées. Utilisez cat ${file.name} ou canplayer -I ${file.name}.`);
    event.target.value = "";
  };

  const addDraftSignal = () => {
    const name = dbcDraft.name.trim().replace(/\s+/g, "_").replace(/[^A-Za-z0-9_]/g, "_").replace(/^[^A-Za-z_]+/, "");
    if (!name || dbcDraft.startBit < 0 || dbcDraft.startBit > 63 || dbcDraft.length < 1 || dbcDraft.length > 32) return [];
    const signal = { ...dbcDraft, name, id: normalizeHex(dbcDraft.id) };
    setDbcSignals((current) => {
      const existing = current.findIndex((item) => item.id === signal.id && item.name === signal.name);
      if (existing < 0) return [...current, signal];
      return current.map((item, index) => index === existing ? signal : item);
    });
    setDbcDraft({
      name: "VitesseVehicule",
      id: "0x244",
      startBit: 16,
      length: 16,
      endian: "@0+",
      factor: 0.01,
      offset: 0,
      min: 0,
      max: 250,
      unit: "km/h",
    });
    return [signal];
  };

  const addDbcSignal = () => {
    addDraftSignal();
  };

  const decodedSignals = dbcSignals.map((signal) => {
    const frame = [...captureLog].reverse().find((item) => item.id === normalizeHex(signal.id));
    if (!frame) return { signal, value: null };
    return { signal, value: decodeSignal(frame, signal) };
  });

  const selectedFrame = [...captureLog].reverse().find((frame) => frame.id === normalizeHex(dbcDraft.id));
  const selectedBytes = (selectedFrame?.data ?? "").split(" ").map((byte) => Number.parseInt(byte, 16) || 0);

  const steps = useMemo(() => {
    const objective = lab.scenarioType === "icsim_recon"
      ? "Déverrouiller les 4 portes"
      : lab.scenarioType === "icsim_spoofing"
        ? "Injecter une vitesse > 180 km/h"
        : "Déclencher le flood CAN sur l’ID 000";
    return [
      { label: "Observation", detail: "Capturer le bus et actionner un contrôle", done: progress.observed },
      { label: "Premier test d’injection", detail: "Piloter un signal avec cansend ou Python", done: progress.injected },
      { label: "Objectif final", detail: objective, done: progress.objective },
    ];
  }, [lab.scenarioType, progress]);

  return (
    <section className="icsimWorkspace">
      <div className="icsimPanel dashboardPanel">
        <div className="icsimPanelHeader icsimTabsHeader">
          <div className="icsimTabs">
            <button className={leftTab === "cluster" ? "icsimTab active" : "icsimTab"} onClick={() => setLeftTab("cluster")} type="button">Combiné Virtuel</button>
            <button className={leftTab === "dbc" ? "icsimTab active" : "icsimTab"} onClick={() => setLeftTab("dbc")} type="button">Éditeur DBC &amp; Logs</button>
          </div>
          <span className="liveDot">● vcan0</span>
        </div>
        {leftTab === "cluster" ? <>
        <div className="icsimPanelHeader icsimSubHeader">
          <span>ICSim · COMBINÉ VIRTUEL</span>
          <button className="terminalStop" onClick={resetVehicle} type="button">Réinitialiser l’ECU / Véhicule</button>
        </div>
        <div className="instrumentCluster">
          <div className="gauge"><span className="gaugeLabel">VITESSE</span><strong>{speed}</strong><small>km/h</small><div className="gaugeArc" /></div>
          <div className="gauge"><span className="gaugeLabel">RPM</span><strong>{rpm === 0 ? "0" : `${Math.round(rpm / 100) / 10}k`}</strong><small>tr/min</small><div className="gaugeArc" /></div>
        </div>
        <div className="indicators">
          <span className={blink === "left" || blink === "hazard" ? "indicator activeBlink" : "indicator"}>◀ CLIGNOTANT</span>
          <span className={blink === "right" || blink === "hazard" ? "indicator activeBlink" : "indicator"}>CLIGNOTANT ▶</span>
        </div>
        <div className="dashboardSection"><p className="level">PORTIÈRES · cliquer pour basculer</p><div className="doorsGrid">{doors.map((unlocked, index) => <button className={unlocked ? "door unlockedDoor" : "door lockedDoor"} key={index} onClick={() => toggleDoor(index)} type="button">▣ {doorNames[index]}<small>{unlocked ? "DÉVERROUILLÉE" : "VERROUILLÉE"}</small></button>)}</div></div>
        <div className="warningLights"><span className="warning activeWarning">ABS</span><span className="warning">CHECK ENGINE</span><span className={dos ? "warning dangerWarning" : "warning"}>BUS FLOOD / DoS</span></div>
        <div className="driverControls"><p className="level">SIMULATEUR CONDUCTEUR</p><div className="controlGrid">
          <button onClick={() => runDriver("accelerate")} type="button">▲ Accélérer</button><button onClick={() => runDriver("brake")} type="button">▼ Freiner / Décélérer</button>
          <button onClick={() => runDriver("left")} type="button">◀ Clignotant gauche</button><button onClick={() => runDriver("right")} type="button">Clignotant droit ▶</button>
          <button onClick={() => runDriver("hazard")} type="button">⚠ Feux de détresse</button><button onClick={() => runDriver("stopBlink")} type="button">■ Arrêter clignotants</button>
          <button onClick={() => runDriver("lockAll")} type="button">🔒 Tout verrouiller</button><button onClick={() => runDriver("unlockAll")} type="button">🔓 Tout déverrouiller</button>
        </div></div>
        </> : <div className="dbcEditor">
          <div className="dbcToolbar">
            <strong>Définitions de signaux CAN</strong>
            <label className="dbcImportButton">Importer .dbc
              <input accept=".dbc" onChange={(event) => void importDbc(event)} type="file" />
            </label>
            <button className="secondaryButton" onClick={exportDbc} type="button">Exporter fichier .dbc</button>
          </div>
          <div className="dbcForm">
            {(["name", "id", "startBit", "length", "factor", "offset", "min", "max", "unit"] as const).map((field) => (
              <label key={field}>{{ name: "Nom du signal", id: "ID CAN (Hex)", startBit: "Bit de départ (0-63)", length: "Longueur (bits)", factor: "Facteur (Scale)", offset: "Décalage (Offset)", min: "Min", max: "Max", unit: "Unité" }[field]}
                <input value={dbcDraft[field]} onChange={(event) => setDbcDraft((current) => ({ ...current, [field]: ["startBit", "length"].includes(field) ? Number(event.target.value) : ["factor", "offset", "min", "max"].includes(field) ? Number(event.target.value) : event.target.value }))} />
              </label>
            ))}
            <label>Format (Endianness)<select value={dbcDraft.endian} onChange={(event) => setDbcDraft((current) => ({ ...current, endian: event.target.value as DbcSignal["endian"] }))}><option value="@0+">@0+ Big-Endian (Motorola)</option><option value="@1+">@1+ Little-Endian (Intel)</option></select></label>
            <button className="primaryButton" onClick={addDbcSignal} type="button">Ajouter le signal</button>
          </div>
          <div className="dbcSignalList">{dbcSignals.map((signal, index) => <div className="dbcSignal" key={`${signal.name}-${index}`}><code>{signal.name}</code><span>0x{signal.id} · {signal.startBit}|{signal.length}{signal.endian} · ({signal.factor},{signal.offset}) · {signal.unit || "sans unité"}</span><button className="terminalStop" onClick={() => setDbcSignals((current) => current.filter((_, itemIndex) => itemIndex !== index))} type="button">Retirer</button></div>)}</div>
          <div className="dbcDecode"><strong>Aperçu de décodage temps réel</strong>{decodedSignals.map(({ signal, value }, index) => <p key={`${signal.id}-${signal.name}-${index}`}><code>{signal.name}</code> = {value === null ? "— aucune trame" : `${value.toFixed(2)} ${signal.unit}`}</p>)}</div>
          <div className="dbcBitMatrix">
            <strong>Matrice de la dernière trame · ID {normalizeHex(dbcDraft.id)}</strong>
            <div className="dbcByteHeaders"><span aria-hidden="true" />{Array.from({ length: 8 }, (_, index) => <span key={index}>Octet {index}</span>)}</div>
            <div className="dbcBitGrid">
              {Array.from({ length: 8 }, (_, rowIndex) => (
                <div className="dbcBitRow" key={`row-${rowIndex}`}>
                  <span className="dbcBitLabel">Bit {7 - rowIndex}</span>
                  {Array.from({ length: 8 }, (_, octetIndex) => {
                    const bitIndex = octetIndex * 8 + (7 - rowIndex);
                    const covered = signalCoversBit(bitIndex, dbcDraft);
                    const value = (selectedBytes[octetIndex] ?? 0) >> (7 - rowIndex) & 1;
                    return <span className={covered ? "dbcBit covered" : "dbcBit"} key={`bit-${bitIndex}`}>{value}</span>;
                  })}
                </div>
              ))}
            </div>
            <small>Bits couverts par le signal : {dbcDraft.startBit} à {dbcDraft.startBit + dbcDraft.length - 1} · valeur brute et physique affichées ci-dessus.</small>
          </div>
          <label className="logImport">Importer candump.log
            <input accept=".log,.txt,.asc" onChange={(event) => void importLog(event)} type="file" />
          </label>
          {importedFile && <p className="terminalHelp">Capture virtuelle disponible : <code>{importedFile}</code></p>}
        </div>}
      </div>
      <div className="icsimPanel terminalPanel" onMouseDown={handleTerminalMouseDown}>
        <div className="icsimPanelHeader terminalHeader">
          <span>CONSOLE CAN SIMULÉE</span>
          <div className="terminalHeaderActions">
            <button className="terminalCopy" onClick={toggleBridge} type="button">{bridgeState === "connected" ? "Déconnecter" : "Pont Kali vcan0 (WS)"}</button>
            <span className={bridgeState === "connected" ? "bridgeStatus connected" : "bridgeStatus"}>{bridgeState === "connected" ? "Connecté à vcan0 local" : "Déconnecté"}</span>
            <button className="terminalCopy" onClick={() => openEditor()} type="button">Éditeur Python</button>
            <button className="terminalCopy" onClick={() => void copyLogs()} type="button">Copier logs</button>
            <button className="terminalStop" onClick={() => stopProcess()} type="button">■ Stop</button>
          </div>
        </div>
        <div className="terminalOutput" ref={(node) => { terminalRef.current = node; terminalSelectionRef.current = node; }} style={{ userSelect: "text", cursor: "text" }}>
          {captureMode === "sniffer" && <div className="snifferTable terminalSnifferSticky"><div className="snifferHeader"><span>ID</span><span>DATA</span><span>CHANGEMENTS</span></div>{snifferIds.map((id) => { const data = snifferRows[id] ?? "-- -- -- -- -- -- -- --"; const changed = highlightedBytes[id] ?? []; return <div className="snifferRow" key={id}><strong>{id}</strong><code>{data.split(" ").map((byte, index) => <span className={changed.includes(index) ? "byteChanged" : ""} key={`${id}-${index}`}>{byte} </span>)}</code><small>{changed.length ? `● octet ${changed.join(", ")}` : "—"}</small></div>; })}</div>}
          {terminalLines.map((line, index) => <div className={line.startsWith("vcan0") ? "terminalFrame terminalLine" : "terminalLine"} key={`${index}-${line}`}>{line}</div>)}
        </div>
        <form className="terminalForm" onSubmit={(event) => { event.preventDefault(); processCommand(command); setCommand(""); }}>
          <span>root@icsim:~#</span><input ref={inputRef} aria-label="Commande de la console CAN simulée" autoComplete="off" onChange={(event) => setCommand(event.target.value)} onKeyDown={handleTerminalKeyDown} placeholder="help" value={command} />
        </form>
        <p className="terminalHelp">Tapez <code>help</code> pour les commandes du Lab. Pour les commandes système comme <code>sudo apt update</code>, ouvrez le terminal de votre machine Linux, par exemple Kali dans VirtualBox.</p>
        {editorFile && <div className="terminalEditorBackdrop"><div className="terminalEditor"><div className="terminalEditorHeader"><strong>GNU nano · {editorFile}</strong><button className="terminalStop" onClick={() => setEditorFile(null)} type="button">Fermer</button></div><textarea aria-label={`Éditeur ${editorFile}`} className="terminalEditorTextarea" onChange={(event) => setEditorValue(event.target.value)} value={editorValue} /><div className="terminalEditorActions"><button className="primaryButton" onClick={saveEditor} type="button">Enregistrer</button><span>Ctrl+O simulé · modifications conservées en mémoire</span></div></div></div>}
      </div>
      <div className="icsimSteps"><strong>Étapes de validation · {lab.title}</strong>{steps.map((step, index) => <span className={`icsimStep ${step.done ? "completed" : index === steps.findIndex((item) => !item.done) ? "current" : ""}`} key={step.label}><b>{step.done ? "✓ Terminée" : index === steps.findIndex((item) => !item.done) ? "● En cours" : "○ À faire"}</b> Étape {index + 1} · {step.label}<small>{step.detail}</small></span>)}</div>
      {validated && <div className="icsimSuccess"><strong>Mission réussie · {lab.flag}</strong><span>Le scénario est validé localement.</span>{onFlagReady && <button className="primaryButton" onClick={() => onFlagReady(lab.flag)} type="button">Envoyer ce Flag vers la validation</button>}</div>}
      {scriptName && <p className="pythonStatus">Processus actif : <code>{scriptName}</code> · tapez <code>stop</code> ou utilisez Ctrl+C.</p>}
    </section>
  );
}
