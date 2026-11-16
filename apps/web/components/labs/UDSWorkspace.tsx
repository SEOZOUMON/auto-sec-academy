"use client";

import { useState } from "react";
import type { LabDefinition } from "../../data/labs";

type Exchange = { request: string; response: string; meaning: string };

export default function UDSWorkspace({
  lab,
  onValidated,
}: {
  lab: LabDefinition;
  onValidated: () => void;
}) {
  const [history, setHistory] = useState<Exchange[]>([]);
  const [session, setSession] = useState<"default" | "extended">("default");
  const [seed, setSeed] = useState("");
  const [key, setKey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [command, setCommand] = useState("");

  function send(raw: string) {
    const clean = raw.split("#").pop()?.replace(/[^0-9A-F]/gi, "").toUpperCase() ?? "";
    let response = "7F 00 12";
    let meaning = "Service non reconnu";
    if (clean.includes("1003")) {
      response = "50 03 00 32 00 00";
      meaning = "Session Diagnostic étendue active";
      setSession("extended");
      if (lab.scenarioType === "uds_diag") {
        setUnlocked(true);
        onValidated();
      }
    } else if (clean.includes("22F190")) {
      response = "62 F1 90 57 56 41 55 54 4F 53 45 43";
      meaning = "VIN simulé : VWAUTOSEC";
    } else if (clean.includes("2701")) {
      if (session !== "extended") {
        response = "7F 27 7F";
        meaning = "ServiceNotSupportedInActiveSession · active d’abord 10 03";
      } else {
        const nextSeed = Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0").toUpperCase();
        setSeed(nextSeed);
        setKey("");
        response = `67 01 ${nextSeed.match(/.{1,2}/g)?.join(" ")}`;
        meaning = "Seed ECU aléatoire reçu";
      }
    } else if (clean.includes("2702")) {
      if (session !== "extended") {
        response = "7F 27 7F";
        meaning = "ServiceNotSupportedInActiveSession · active d’abord 10 03";
      } else if (!seed) {
        response = "7F 27 24";
        meaning = "RequestSequenceError · demande d’abord 27 01";
      } else {
        const expected = (Number.parseInt(seed, 16) ^ 0xA55A).toString(16).padStart(4, "0").toUpperCase();
        if (clean.endsWith(expected)) {
        response = "67 02";
        meaning = "SecurityAccess accepté";
        setUnlocked(true);
        onValidated();
        } else {
          response = "7F 27 35";
          meaning = "Invalid Key";
        }
      }
    }
    setHistory((current) => [...current, { request: clean.match(/.{1,2}/g)?.join(" ") ?? clean, response, meaning }]);
  }

  function calculateKey() {
    if (!/^[0-9A-Fa-f]{4}$/.test(seed)) return;
    const calculated = (Number.parseInt(seed, 16) ^ 0xA55A).toString(16).padStart(4, "0").toUpperCase();
    setKey(calculated);
  }

  return (
    <section className="specializedWorkspace udsWorkspace">
      <div className="workspaceIntro">
        <p className="level">ECU MOTEUR · 0x7E0 / 0x7E8</p>
        <h2>Console UDS ISO 14229</h2>
        <p>Travaille dans une session de diagnostic simulée. Les réponses négatives utilisent le format <code>7F SID NRC</code>.</p>
      </div>
      <div className="udsGrid">
        <div className="udsConsole">
          <div className="consoleHeader">HISTORIQUE REQUÊTES / RÉPONSES</div>
          <div className="udsHistory">
            {history.length === 0 && <span className="mutedLine">Aucun échange. Commence par 10 03.</span>}
            {history.map((item, index) => (
              <div className="udsExchange" key={`${item.request}-${index}`}>
                <code className="requestLine">7E0# {item.request}</code>
                <code className={item.response.startsWith("7F") ? "negativeResponse" : "positiveResponse"}>7E8# {item.response}</code>
                <span>{item.meaning}</span>
              </div>
            ))}
          </div>
          <form className="udsCommand" onSubmit={(event) => { event.preventDefault(); send(command); setCommand(""); }}>
            <span>cansend vcan0</span>
            <input value={command} onChange={(event) => setCommand(event.target.value)} placeholder="7E0#0210030000000000" />
            <button className="primaryButton" type="submit">Envoyer</button>
          </form>
          <div className="quickCommands">
            {["7E0#0210030000000000", "7E0#0322F19000000000", "7E0#0227010000000000"].map((item) => (
              <button key={item} onClick={() => send(item)} type="button">{item}</button>
            ))}
          </div>
        </div>
        <div className="udsSidePanel">
          <p className="level">DÉCODEUR UDS</p>
          <div className="decoderCard"><strong>PCI</strong><span>02 / 03 · longueur ISO-TP</span></div>
          <div className="decoderCard"><strong>SID</strong><span>10 · 22 · 27 · service demandé</span></div>
          <div className="decoderCard"><strong>NRC</strong><span><code>7F 27 33</code> · Security Access Denied</span></div>
          <div className="seedKeyCard">
            <p className="level">CALCULATEUR SEED → KEY</p>
            <p className="sessionBadge">Session ECU : <strong>{session === "extended" ? "Extended (03)" : "Default"}</strong></p>
            <label>Seed hex<input value={seed} onChange={(event) => setSeed(event.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 4).toUpperCase())} placeholder="ex. 4B92" /></label>
            <button className="secondaryButton" onClick={calculateKey} type="button">Calculer Key = Seed XOR A55A</button>
            {key && <code className="calculatedKey">Key : {key}</code>}
            <p className="drawerSummary">Envoie toi-même : <code>7E0#042702{key || "KEY"}</code></p>
          </div>
          <p className={unlocked ? "feedback success" : "feedback"}>{unlocked ? `ECU déverrouillé · ${lab.flagLabel}` : "Objectif : session étendue, VIN, Seed puis clé correcte."}</p>
        </div>
      </div>
    </section>
  );
}
