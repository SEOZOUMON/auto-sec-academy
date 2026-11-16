"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  saveValidatedFlag,
  syncLabFlag,
} from "../../lib/storage";
import type { LabDefinition } from "../../data/labs";

type Frame = { id: string; data: string; source: string };
type DoorState = [boolean, boolean, boolean, boolean];
const snifferIds = ["102", "188", "19B", "244", "320", "410"];

const backgroundFrames: Frame[] = [
  { id: "102", data: "18 00 00 00 00 00 00 00", source: "powertrain" },
  { id: "320", data: "2F 80 10 00 00 00 00 00", source: "body" },
  { id: "410", data: "04 1A 00 7C 00 00 00 00", source: "gateway" },
  { id: "102", data: "19 00 00 00 00 00 00 00", source: "powertrain" },
  { id: "320", data: "30 80 10 00 00 00 00 00", source: "body" },
];

function frameText(frame: Frame) {
  return `vcan0  ${frame.id}   [${frame.data.split(" ").length}]  ${frame.data}`;
}

function normalizeHex(value: string) {
  return value.replace(/^0x/i, "").toUpperCase().padStart(3, "0");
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
  const [blink, setBlink] = useState<"left" | "right" | null>(null);
  const [doors, setDoors] = useState<DoorState>([true, true, true, true]);
  const [dos, setDos] = useState(false);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [command, setCommand] = useState("");
  const [terminal, setTerminal] = useState<string[]>([
    "AutoSec Linux embarqué · environnement vcan0 prêt.",
    "Tape « help » pour afficher les commandes disponibles.",
  ]);
  const [running, setRunning] = useState(false);
  const [sniffer, setSniffer] = useState(false);
  const [captureLog, setCaptureLog] = useState<Frame[]>([]);
  const [filterId, setFilterId] = useState<string | null>(null);
  const [snifferRows, setSnifferRows] = useState<Record<string, string>>({});
  const [highlightedBytes, setHighlightedBytes] = useState<Record<string, number[]>>({});
  const [changedIds, setChangedIds] = useState<string[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  const append = useCallback((lines: string | string[]) => {
    setTerminal((current) => [...current, ...(Array.isArray(lines) ? lines : [lines])].slice(-180));
  }, []);

  useEffect(() => {
    if (running) {
      timerRef.current = window.setInterval(() => {
        const frame = dos
          ? { id: "000", data: "FF FF FF FF FF FF FF FF", source: "flood" }
          : backgroundFrames[Math.floor(Math.random() * backgroundFrames.length)];
        setFrames((current) => [...current.slice(-70), frame]);
        setCaptureLog((current) => [...current.slice(-199), frame]);
        setSnifferRows((current) => ({ ...current, [frame.id]: frame.data }));
      }, 520);
    } else if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [dos, running]);

  useEffect(() => {
    terminalRef.current?.scrollTo({ top: terminalRef.current.scrollHeight });
  }, [terminal]);

  const emit = useCallback((id: string, data: string, source = "student") => {
    const frame = { id: normalizeHex(id), data: data.toUpperCase().match(/.{1,2}/g)?.join(" ") ?? data, source };
    setFrames((current) => [...current.slice(-70), frame]);
    setCaptureLog((current) => [...current.slice(-199), frame]);
    setChangedIds((current) => [...new Set([...current, frame.id])]);
    const previous = snifferRows[frame.id]?.split(" ") ?? [];
    const currentBytes = frame.data.split(" ");
    const changed = currentBytes.flatMap((byte, index) => byte !== previous[index] ? [index] : []);
    setSnifferRows((current) => ({ ...current, [frame.id]: frame.data }));
    setHighlightedBytes((current) => ({ ...current, [frame.id]: changed }));
    window.setTimeout(() => setHighlightedBytes((current) => ({ ...current, [frame.id]: [] })), 2000);
    return frame;
  }, [snifferRows]);

  const resetVehicle = useCallback(() => {
    setSpeed(0);
    setRpm(850);
    setBlink(null);
    setDoors([true, true, true, true]);
    setDos(false);
    setFilterId(null);
    append("ECU reset : vitesse 0, portes verrouillées, alerte DoS effacée.");
  }, [append]);

  const validate = useCallback(() => {
    saveValidatedFlag(lab.flag);
    void syncLabFlag(lab.id, lab.flag);
    append(`✓ Objectif atteint : ${lab.flag} (+${lab.points} points)`);
    onValidated();
  }, [append, lab, onValidated]);

  const applyFrame = useCallback((id: string, data: string) => {
    const normalized = normalizeHex(id);
    const clean = data.replace(/[^0-9A-F]/gi, "").toUpperCase();
    if (normalized === "188" && clean.startsWith("01")) setBlink("left");
    if (normalized === "188" && clean.startsWith("02")) setBlink("right");
    if (normalized === "188" && clean.startsWith("00")) setBlink(null);
    if (normalized === "19B" && clean.startsWith("0000000F")) setDoors([false, false, false, false]);
    if (normalized === "19B" && clean.startsWith("00000000")) setDoors([true, true, true, true]);
    if (normalized === "244" && clean.length >= 8) {
      const value = Number.parseInt(clean.slice(4, 8), 16);
      if (Number.isFinite(value)) setSpeed(Math.min(240, Math.round(value / 100)));
    }
    if (normalized === "000") setDos(true);
    if (normalized === "7E0" && clean.includes("1003")) {
      window.setTimeout(() => emit("7E8", "5003000000000000", "ecu"), 180);
    }
  }, [emit]);

  const processCommand = useCallback((raw: string) => {
    const input = raw.trim();
    if (!input) return;
    append(`root@icsim:~# ${input}`);
    const [verb, ...args] = input.split(/\s+/);
    if (verb === "help") {
      append([
        "help · ip link show vcan0 · ifconfig vcan0",
        "candump vcan0[,ID:MASK] · cansniffer -c vcan0 · cansend vcan0 ID#DATA",
        "clear · stop",
      ]);
      return;
    }
    if (verb === "clear") {
      setTerminal([]);
      return;
    }
    if (verb === "stop" || input === "\\u0003") {
      setRunning(false);
      setSniffer(false);
      append("Capture arrêtée.");
      return;
    }
    if (input === "ip link show vcan0" || input === "ifconfig vcan0") {
      append(["3: vcan0: <NOARP,UP,LOWER_UP> mtu 72 qdisc pfifo_fast state UNKNOWN", "    link/can"]);
      return;
    }
    if (verb === "candump") {
      setRunning(true);
      setSniffer(false);
      const filter = input.match(/vcan0,([0-9A-Fa-f]+):7FF/i);
      setFilterId(filter ? normalizeHex(filter[1]) : null);
      if (input.includes("-l")) {
        setCaptureLog([]);
        append("Capture avec journalisation active : candump.log");
      }
      append("Capture active sur vcan0. Utilise « stop » pour arrêter.");
      return;
    }
    if (verb === "cansniffer") {
      setRunning(true);
      setSniffer(true);
      setFilterId(null);
      append("cansniffer actif · les octets modifiés sont signalés par ●.");
      return;
    }
    if (verb === "canplayer") {
      if (!captureLog.length) {
        append("canplayer: candump.log est vide.");
        return;
      }
      captureLog.forEach((frame) => {
        emit(frame.id, frame.data.replaceAll(" ", ""), "replay");
        applyFrame(frame.id, frame.data);
      });
      append(`Replay de ${captureLog.length} trames depuis candump.log sur vcan0.`);
      return;
    }
    if (verb === "cansend") {
      const payload = args.join("").match(/vcan0\s+([0-9A-Fa-f]+)#([0-9A-Fa-f]+)/i);
      if (!payload) {
        append("Syntaxe : cansend vcan0 <ID>#<DATA>");
        return;
      }
      const [, id, data] = payload;
      emit(id, data);
      applyFrame(id, data);
      checkObjective(id, data);
      return;
    }
    append(`Commande inconnue : ${verb}. Tape « help ».`);
  }, [append, applyFrame, emit]);

  const checkObjective = useCallback((id: string, data: string) => {
    const normalized = normalizeHex(id);
    const clean = data.replace(/[^0-9A-F]/gi, "").toUpperCase();
    if (lab.scenarioType === "icsim_recon" && normalized === "19B" && clean.startsWith("0000000F")) validate();
    if (lab.scenarioType === "icsim_spoofing" && normalized === "244" && Number.parseInt(clean.slice(4, 8), 16) / 100 > 180) validate();
    if (lab.scenarioType === "icsim_dos" && normalized === "000") validate();
    if (lab.scenarioType === "uds_diag" && normalized === "7E0" && clean.includes("1003")) validate();
  }, [lab, validate]);

  const runDriver = (action: string) => {
    if (action === "accelerate") {
      const next = Math.min(240, speed + 20);
      setSpeed(next);
      setRpm(850 + next * 28);
      emit("244", `0000${Math.round(next * 100).toString(16).padStart(4, "0")}`);
      return;
    }
    if (action === "left" || action === "right") {
      setBlink(action);
      emit("188", action === "left" ? "01000000" : "02000000");
      return;
    }
    const nextLocked = doors.some(Boolean);
    setDoors([!nextLocked, !nextLocked, !nextLocked, !nextLocked]);
    emit("19B", nextLocked ? "0000000F" : "00000000");
  };

  const visibleFrames = useMemo(() => frames.slice(-32), [frames]);

  return (
    <section className="icsimWorkspace">
      <div className="icsimPanel dashboardPanel">
        <div className="icsimPanelHeader"><span>ICSim · COMBINÉ VIRTUEL</span><span className="liveDot">● vcan0</span><button className="terminalStop" onClick={resetVehicle} type="button">Réinitialiser l’ECU / Véhicule</button></div>
        <div className="instrumentCluster">
          <div className="gauge speedGauge"><span className="gaugeLabel">VITESSE</span><strong>{speed}</strong><small>km/h</small><div className="gaugeArc" /></div>
          <div className="gauge rpmGauge"><span className="gaugeLabel">RPM</span><strong>{Math.round(rpm / 100) / 10}k</strong><small>tr/min</small><div className="gaugeArc" /></div>
        </div>
        <div className="indicators">
          <span className={blink === "left" ? "indicator activeBlink" : "indicator"}>◀ CLIGNOTANT</span>
          <span className={blink === "right" ? "indicator activeBlink" : "indicator"}>CLIGNOTANT ▶</span>
        </div>
        <div className="dashboardSection"><p className="level">PORTIÈRES</p><div className="doorsGrid">{doors.map((locked, index) => <span className={locked ? "door lockedDoor" : "door unlockedDoor"} key={index}>▣ {["AV G", "AV D", "AR G", "AR D"][index]}<small>{locked ? "VERROUILLÉE" : "DÉVERROUILLÉE"}</small></span>)}</div></div>
        <div className="warningLights"><span className="warning activeWarning">ABS</span><span className="warning">CHECK ENGINE</span><span className={dos ? "warning dangerWarning" : "warning"}>BUS FLOOD / DoS</span></div>
        <div className="driverControls">
          <p className="level">SIMULATEUR CONDUCTEUR</p>
          <div className="controlGrid">
            <button onClick={() => runDriver("accelerate")} type="button">▲ Accélérer</button>
            <button onClick={() => runDriver("left")} type="button">◀ Clignotant gauche</button>
            <button onClick={() => runDriver("right")} type="button">Clignotant droit ▶</button>
            <button onClick={() => runDriver("doors")} type="button">▣ Verrouiller / déverrouiller</button>
          </div>
        </div>
      </div>
      <div className="icsimPanel terminalPanel">
        <div className="icsimPanelHeader"><span>TERMINAL LINUX EMBARQUÉ</span><button className="terminalStop" onClick={() => { setRunning(false); setSniffer(false); }} type="button">■ Stop</button></div>
        <div className="terminalOutput" ref={terminalRef}>
          {terminal.map((line, index) => <div key={`${line}-${index}`}>{line}</div>)}
          {running && sniffer ? (
            <div className="snifferTable">
              <div className="snifferHeader"><span>ID</span><span>DATA</span><span>CHANGEMENTS</span></div>
              {snifferIds.map((id) => {
                const data = snifferRows[id] ?? "-- -- -- -- -- -- -- --";
                const changed = highlightedBytes[id] ?? [];
                return <div className="snifferRow" key={id}><strong>{id}</strong><code>{data.split(" ").map((byte, index) => <span className={changed.includes(index) ? "byteChanged" : ""} key={`${id}-${index}`}>{byte} </span>)}</code><small>{changed.length ? `● ${changed.map((index) => `octet ${index}`).join(", ")}` : "—"}</small></div>;
              })}
            </div>
          ) : running && visibleFrames.filter((frame) => !filterId || frame.id === filterId).map((frame, index) => (
            <div className={changedIds.includes(frame.id) ? "terminalFrame changedFrame" : "terminalFrame"} key={`${frame.id}-${index}`}>
              {frameText(frame)}
            </div>
          ))}
        </div>
        <form className="terminalForm" onSubmit={(event) => { event.preventDefault(); processCommand(command); setCommand(""); }}>
          <span>root@icsim:~#</span>
          <input
            aria-label="Commande Linux vcan0"
            autoComplete="off"
            onChange={(event) => setCommand(event.target.value)}
            onKeyDown={(event) => {
              if (event.ctrlKey && event.key.toLowerCase() === "c") {
                event.preventDefault();
                setRunning(false);
                setSniffer(false);
                append("^C\nCapture arrêtée.");
              }
            }}
            placeholder="candump vcan0"
            value={command}
          />
        </form>
        <div className="terminalHints">{lab.recommendedCommands.map((item) => <button key={item} onClick={() => { setCommand(item); processCommand(item); }} type="button">{item}</button>)}</div>
      </div>
    </section>
  );
}
