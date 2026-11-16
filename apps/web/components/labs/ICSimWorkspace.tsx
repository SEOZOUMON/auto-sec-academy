"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveValidatedFlag, syncLabFlag } from "../../lib/storage";
import type { LabDefinition } from "../../data/labs";

type Frame = { id: string; data: string; source: string };
type DoorState = [boolean, boolean, boolean, boolean];

const snifferIds = ["102", "188", "19B", "244", "320", "410"];
const backgroundFrames: Frame[] = [
  { id: "102", data: "18 00 00 00 00 00 00 00", source: "powertrain" },
  { id: "320", data: "2F 80 10 00 00 00 00 00", source: "body" },
  { id: "410", data: "04 1A 00 7C 00 00 00 00", source: "gateway" },
];

function normalizeHex(value: string) {
  return value.replace(/^0x/i, "").toUpperCase().padStart(3, "0");
}

function formatFrame(frame: Frame) {
  return `vcan0  ${frame.id}   [${frame.data.split(" ").length}]  ${frame.data}`;
}

export default function ICSimWorkspace({
  lab,
  onValidated,
}: {
  lab: LabDefinition;
  onValidated: () => void;
}) {
  const [speed, setSpeed] = useState(0);
  const [rpm, setRpm] = useState(850);
  const [blink, setBlink] = useState<"left" | "right" | "hazard" | null>(null);
  const [doors, setDoors] = useState<DoorState>([false, false, false, false]);
  const [dos, setDos] = useState(false);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [terminal, setTerminal] = useState<string[]>([
    "AutoSec Linux embarqué · environnement vcan0 prêt.",
    "Tapez « help » pour afficher les commandes disponibles.",
  ]);
  const [command, setCommand] = useState("");
  const [running, setRunning] = useState(false);
  const [sniffer, setSniffer] = useState(false);
  const [filterId, setFilterId] = useState<string | null>(null);
  const [captureLog, setCaptureLog] = useState<Frame[]>([]);
  const [snifferRows, setSnifferRows] = useState<Record<string, string>>({});
  const [highlightedBytes, setHighlightedBytes] = useState<Record<string, number[]>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  const append = useCallback((lines: string | string[]) => {
    setTerminal((current) => [...current, ...(Array.isArray(lines) ? lines : [lines])].slice(-180));
  }, []);

  const recordFrame = useCallback((frame: Frame, highlight = false) => {
    setFrames((current) => [...current.slice(-70), frame]);
    setCaptureLog((current) => [...current.slice(-199), frame]);
    const previous = snifferRows[frame.id]?.split(" ") ?? [];
    const bytes = frame.data.split(" ");
    const changed = bytes.flatMap((byte, index) => byte !== previous[index] ? [index] : []);
    setSnifferRows((current) => ({ ...current, [frame.id]: frame.data }));
    if (highlight) {
      setHighlightedBytes((current) => ({ ...current, [frame.id]: changed }));
      window.setTimeout(() => setHighlightedBytes((current) => ({ ...current, [frame.id]: [] })), 2000);
    }
  }, [snifferRows]);

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => {
      const frame = dos
        ? { id: "000", data: "FF FF FF FF FF FF FF FF", source: "flood" }
        : backgroundFrames[Math.floor(Math.random() * backgroundFrames.length)];
      recordFrame(frame);
    }, 520);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [dos, recordFrame, running]);

  useEffect(() => {
    terminalRef.current?.scrollTo({ top: terminalRef.current.scrollHeight });
  }, [terminal]);

  const validate = useCallback(() => {
    saveValidatedFlag(lab.flag);
    void syncLabFlag(lab.id, lab.flag);
    append(`✓ Objectif atteint : ${lab.flag} (+${lab.points} points)`);
    onValidated();
  }, [append, lab, onValidated]);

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
        setRpm(850 + nextSpeed * 28);
      }
    }
    if (normalized === "000") setDos(true);
  }, []);

  const emit = useCallback((id: string, data: string, source = "student") => {
    const frame = {
      id: normalizeHex(id),
      data: data.toUpperCase().match(/.{1,2}/g)?.join(" ") ?? data.toUpperCase(),
      source,
    };
    recordFrame(frame, source === "student" || source === "replay");
    applyFrame(frame.id, frame.data);
    return frame;
  }, [applyFrame, recordFrame]);

  const checkObjective = useCallback((id: string, data: string) => {
    const clean = data.replace(/[^0-9A-F]/gi, "").toUpperCase();
    const normalized = normalizeHex(id);
    if (lab.scenarioType === "icsim_recon" && normalized === "19B" && clean.endsWith("0F")) validate();
    if (lab.scenarioType === "icsim_spoofing" && normalized === "244" && Number.parseInt(clean.slice(4, 8), 16) / 100 > 180) validate();
    if (lab.scenarioType === "icsim_dos" && normalized === "000") validate();
  }, [lab.scenarioType, validate]);

  const processCommand = useCallback((raw: string) => {
    const input = raw.trim();
    if (!input) return;
    setHistory((current) => [...current.filter((item) => item !== input), input].slice(-40));
    setHistoryIndex(-1);
    append(`root@icsim:~# ${input}`);
    const parts = input.split(/\s+/);
    const verb = parts[0];
    if (verb === "help") {
      append(["ip link show vcan0 · ifconfig vcan0", "candump [-l] vcan0[,ID:7FF]", "cansniffer -c vcan0", "cansend vcan0 <ID>#<DATA>", "canplayer -I candump.log · clear · stop"]);
      return;
    }
    if (verb === "clear") {
      setTerminal([]);
      return;
    }
    if (verb === "stop" || input === "\u0003") {
      setRunning(false);
      setSniffer(false);
      append("Capture arrêtée.");
      return;
    }
    if (/^(ip link show|ifconfig)\s+\S+$/i.test(input)) {
      const device = parts[parts[0] === "ip" ? 3 : 1];
      if (device !== "vcan0") {
        append(`Cannot find device "${device}" (utilisez l'interface virtuelle vcan0)`);
        return;
      }
      append(["3: vcan0: <NOARP,UP,LOWER_UP> mtu 72 qdisc pfifo_fast state UNKNOWN", "    link/can"]);
      return;
    }
    if (verb === "candump") {
      const device = parts.find((part) => /^v?can\d+$|^eth\d+$/i.test(part));
      if (device && !device.startsWith("vcan0")) {
        append(`Cannot find device "${device}" (utilisez l'interface virtuelle vcan0)`);
        return;
      }
      if (!device) {
        append("candump: interface vcan0 manquante. Exemple: candump vcan0");
        return;
      }
      const match = input.match(/vcan0,([0-9A-Fa-f]+):7FF/i);
      setFilterId(match ? normalizeHex(match[1]) : null);
      setRunning(true);
      setSniffer(false);
      if (input.includes("-l")) {
        setCaptureLog([]);
        append("Capture avec journalisation active : candump.log");
      }
      append("Capture active sur vcan0. Utilisez « stop » ou Ctrl+C pour arrêter.");
      return;
    }
    if (verb === "cansniffer") {
      if (!input.match(/cansniffer\s+-c\s+vcan0$/i)) {
        append("Usage: cansniffer -c vcan0");
        return;
      }
      setRunning(true);
      setSniffer(true);
      setFilterId(null);
      append("cansniffer actif · les octets modifiés restent en surbrillance 2 secondes.");
      return;
    }
    if (verb === "canplayer") {
      if (!input.match(/^canplayer\s+-I\s+candump\.log$/i) || !captureLog.length) {
        append("canplayer: usage canplayer -I candump.log (journal vide ou syntaxe incorrecte)");
        return;
      }
      captureLog.forEach((frame) => emit(frame.id, frame.data.replaceAll(" ", ""), "replay"));
      append(`Replay de ${captureLog.length} trames depuis candump.log sur vcan0.`);
      return;
    }
    if (verb === "cansend") {
      const match = input.match(/^cansend\s+(\S+)\s+([0-9A-Fa-f]+)#([0-9A-Fa-f]*)$/i);
      const device = parts[1];
      if (device !== "vcan0") {
        append(`Cannot find device "${device ?? ""}" (utilisez l'interface virtuelle vcan0)`);
        return;
      }
      if (!match || match[2].length > 3 || match[3].length % 2 !== 0 || match[3].length > 16 || !/^[0-9A-Fa-f]+$/.test(match?.[2] ?? "")) {
        append("Usage: cansend <device> <can_id>#{data} — Exemple: cansend vcan0 188#01000000");
        return;
      }
      emit(match[2], match[3]);
      checkObjective(match[2], match[3]);
      return;
    }
    append(`bash: ${verb}: command not found. Tape 'help' pour voir les commandes can-utils disponibles.`);
  }, [append, captureLog, checkObjective, emit]);

  const runDriver = (action: string) => {
    if (action === "accelerate" || action === "brake") {
      const next = Math.max(0, Math.min(240, speed + (action === "accelerate" ? 20 : -20)));
      emit("244", `0000${Math.round(next * 100).toString(16).padStart(4, "0")}`);
      return;
    }
    if (action === "left" || action === "right") {
      const next = blink === action ? null : action;
      emit("188", next === "left" ? "01000000" : next === "right" ? "02000000" : "00000000");
      return;
    }
    if (action === "hazard") {
      emit("188", blink === "hazard" ? "00000000" : "03000000");
      return;
    }
    if (action === "stopBlink") {
      emit("188", "00000000");
      return;
    }
    if (action === "lockAll") {
      emit("19B", "00000000");
      return;
    }
    if (action === "unlockAll") {
      emit("19B", "0000000F");
    }
  };

  const toggleDoor = (index: number) => {
    const next = [...doors] as DoorState;
    next[index] = !next[index];
    const mask = next.reduce((value, unlocked, bit) => value | (unlocked ? 1 << bit : 0), 0);
    emit("19B", `000000${mask.toString(16).padStart(2, "0")}`);
  };

  const resetVehicle = () => {
    setSpeed(0);
    setRpm(850);
    setBlink(null);
    setDoors([false, false, false, false]);
    setDos(false);
    append("ECU reset : vitesse 0, portes verrouillées, alerte DoS effacée.");
  };

  const visibleFrames = useMemo(() => frames.slice(-32), [frames]);
  const focusTerminal = () => inputRef.current?.focus();

  return (
    <section className="icsimWorkspace">
      <div className="icsimPanel dashboardPanel">
        <div className="icsimPanelHeader">
          <span>ICSim · COMBINÉ VIRTUEL</span><span className="liveDot">● vcan0</span>
          <button className="terminalStop" onClick={resetVehicle} type="button">Réinitialiser l’ECU / Véhicule</button>
        </div>
        <div className="instrumentCluster">
          <div className="gauge"><span className="gaugeLabel">VITESSE</span><strong>{speed}</strong><small>km/h</small><div className="gaugeArc" /></div>
          <div className="gauge"><span className="gaugeLabel">RPM</span><strong>{Math.round(rpm / 100) / 10}k</strong><small>tr/min</small><div className="gaugeArc" /></div>
        </div>
        <div className="indicators">
          <span className={blink === "left" || blink === "hazard" ? "indicator activeBlink" : "indicator"}>◀ CLIGNOTANT</span>
          <span className={blink === "right" || blink === "hazard" ? "indicator activeBlink" : "indicator"}>CLIGNOTANT ▶</span>
        </div>
        <div className="dashboardSection"><p className="level">PORTIÈRES · cliquer pour basculer</p><div className="doorsGrid">{doors.map((unlocked, index) => <button className={unlocked ? "door unlockedDoor" : "door lockedDoor"} key={index} onClick={() => toggleDoor(index)} type="button">▣ {["AV G", "AV D", "AR G", "AR D"][index]}<small>{unlocked ? "DÉVERROUILLÉE" : "VERROUILLÉE"}</small></button>)}</div></div>
        <div className="warningLights"><span className="warning activeWarning">ABS</span><span className="warning">CHECK ENGINE</span><span className={dos ? "warning dangerWarning" : "warning"}>BUS FLOOD / DoS</span></div>
        <div className="driverControls"><p className="level">SIMULATEUR CONDUCTEUR</p><div className="controlGrid">
          <button onClick={() => runDriver("accelerate")} type="button">▲ Accélérer</button><button onClick={() => runDriver("brake")} type="button">▼ Freiner / Décélérer</button>
          <button onClick={() => runDriver("left")} type="button">◀ Clignotant gauche</button><button onClick={() => runDriver("right")} type="button">Clignotant droit ▶</button>
          <button onClick={() => runDriver("hazard")} type="button">⚠ Feux de détresse</button><button onClick={() => runDriver("stopBlink")} type="button">■ Arrêter clignotants</button>
          <button onClick={() => runDriver("lockAll")} type="button">🔒 Tout verrouiller</button><button onClick={() => runDriver("unlockAll")} type="button">🔓 Tout déverrouiller</button>
        </div></div>
      </div>
      <div className="icsimPanel terminalPanel" onMouseDown={focusTerminal}>
        <div className="icsimPanelHeader"><span>TERMINAL LINUX EMBARQUÉ</span><button className="terminalStop" onClick={() => { setRunning(false); setSniffer(false); }} type="button">■ Stop</button></div>
        <div className="terminalOutput" ref={terminalRef}>
          {terminal.map((line, index) => <div key={`${line}-${index}`}>{line}</div>)}
          {running && sniffer ? <div className="snifferTable"><div className="snifferHeader"><span>ID</span><span>DATA</span><span>CHANGEMENTS</span></div>{snifferIds.map((id) => { const data = snifferRows[id] ?? "-- -- -- -- -- -- -- --"; const changed = highlightedBytes[id] ?? []; return <div className="snifferRow" key={id}><strong>{id}</strong><code>{data.split(" ").map((byte, index) => <span className={changed.includes(index) ? "byteChanged" : ""} key={`${id}-${index}`}>{byte} </span>)}</code><small>{changed.length ? `● octet ${changed.join(", ")}` : "—"}</small></div>; })}</div> : running && visibleFrames.filter((frame) => !filterId || frame.id === filterId).map((frame, index) => <div className="terminalFrame" key={`${frame.id}-${index}`}>{formatFrame(frame)}</div>)}
        </div>
        <form className="terminalForm" onSubmit={(event) => { event.preventDefault(); processCommand(command); setCommand(""); }}>
          <span>root@icsim:~#</span><input ref={inputRef} aria-label="Commande Linux vcan0" autoComplete="off" onChange={(event) => setCommand(event.target.value)} onKeyDown={(event) => { if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); const next = event.key === "ArrowUp" ? Math.min(historyIndex + 1, history.length - 1) : Math.max(historyIndex - 1, -1); setHistoryIndex(next); setCommand(next < 0 ? "" : history[history.length - 1 - next]); } if (event.ctrlKey && event.key.toLowerCase() === "c") { event.preventDefault(); processCommand("\u0003"); } }} placeholder="candump vcan0" value={command} />
        </form>
        <p className="terminalHelp">Aide de saisie : tapez les commandes vous-même. Exemples neutres : <code>candump vcan0</code> · <code>cansniffer -c vcan0</code> · <code>ip link show vcan0</code></p>
      </div>
      <div className="icsimSteps"><strong>Étapes de validation</strong><span>1 · Observer le bus</span><span>2 · Tester un signal via cansend</span><span>3 · Déverrouiller les 4 portes via cansend pour obtenir le FLAG</span></div>
    </section>
  );
}
