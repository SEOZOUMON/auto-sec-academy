"use client";

import { useEffect, useState } from "react";
import type { LabDefinition } from "../../data/labs";

export default function SilHilWorkspace({ lab, onValidated }: { lab: LabDefinition; onValidated: () => void }) {
  const [running, setRunning] = useState(false);
  const [frequency, setFrequency] = useState(50);
  const [plausibility, setPlausibility] = useState(25);
  const [blocked, setBlocked] = useState(false);
  const [angle, setAngle] = useState(0);
  const [alerts, setAlerts] = useState<string[]>(["ids_parser.py · attente d’un flux 0x0B0"]);

  useEffect(() => {
    if (!running || blocked) return;
    const timer = window.setInterval(() => {
      setAngle((current) => Math.min(45, current + 4));
      setAlerts((current) => [...current.slice(-7), `0x0B0 · fréquence 1000 Hz · dérive angle ${Math.min(45, angle + 4)}° · ISO 26262 VIOLATION`]);
    }, 120);
    return () => window.clearInterval(timer);
  }, [blocked, running]);

  const safe = blocked && frequency <= 10 && plausibility <= 5;

  function configure() {
    if (running && frequency <= 10 && plausibility <= 5) {
      setBlocked(true);
      setRunning(false);
      setAlerts((current) => [...current.slice(-7), "ids_parser.py · seuils respectés · injection bloquée · état SAFE"]);
      onValidated();
    } else {
      setAlerts((current) => [...current.slice(-7), "ids_parser.py · configuration refusée : attaque inactive ou seuils trop permissifs"]);
    }
  }

  return (
    <section className="specializedWorkspace silWorkspace">
      <div className="workspaceIntro"><p className="level">SIL / DESK-HIL · ECU 0x0B0</p><h2>Co-simulation Steer-by-Wire & IDS temporel</h2><p>Période nominale : 10 ms. Lance l’attaque haute fréquence, observe la dérive, puis règle `ids_parser.py`.</p></div>
      <div className="silStatusGrid"><div><span>RTOS</span><strong className="statusOnline">● RUNNING</strong></div><div><span>ECU STEER-BY-WIRE</span><strong className="statusOnline">● CONNECTED</strong></div><div><span>ISO 26262</span><strong className={safe ? "statusOnline" : "statusRisk"}>{safe ? "SAFE" : "VIOLATION"}</strong></div></div>
      <div className="silGraph"><div className="graphLegend"><span>Consigne angle (°)</span><span>Fréquence 0x0B0 : {running ? 1000 : 10} Hz</span></div><svg aria-label="Graphique de dérive de braquage" viewBox="0 0 600 180" role="img"><path className="graphAxis" d="M30 20V150H580" /><path className="graphLine" d={running && !blocked ? "M30 130 C130 125 170 120 230 105 S340 60 410 42 S510 25 580 18" : "M30 130 C180 130 350 130 580 130"} /><text x="35" y="170">0 ms</text><text x="520" y="170">1000 ms</text></svg><strong>Angle actuel : {angle}°</strong></div>
      <div className="silControls"><button className="primaryButton" onClick={() => { setRunning(true); setBlocked(false); setAngle(0); setAlerts((current) => [...current.slice(-7), "Injection active · 0x0B0 à 1000 Hz"]); }} type="button">Lancer injection haute fréquence</button><label>Δt fenêtre : {frequency} ms<input max="100" min="1" onChange={(event) => setFrequency(Number(event.target.value))} type="range" value={frequency} /></label><label>Plausibilité angle : {plausibility}°<input max="30" min="1" onChange={(event) => setPlausibility(Number(event.target.value))} type="range" value={plausibility} /></label><button className="secondaryButton" onClick={configure} type="button">Appliquer ids_parser.py</button></div>
      <div className="idsLog"><p className="level">JOURNAL IDS_PARSER.PY</p>{alerts.map((alert, index) => <code key={`${alert}-${index}`}>{alert}</code>)}</div>
      <p className={safe ? "feedback success" : "feedback"}>{safe ? `Attaque bloquée · ${lab.flagLabel}` : "Réduis la fenêtre Δt à 10 ms ou moins et la tolérance de plausibilité à 5° ou moins."}</p>
    </section>
  );
}
