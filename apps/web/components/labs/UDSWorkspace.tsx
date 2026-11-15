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
  const [seed, setSeed] = useState("1234");
  const [key, setKey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [command, setCommand] = useState("");

  function send(raw: string) {
    const clean = raw.replace(/[^0-9A-F]/gi, "").toUpperCase();
    let response = "7F 00 12";
    let meaning = "Service non reconnu";
    if (clean.includes("1003")) {
      response = "50 03 00 32 00 00";
      meaning = "Session Diagnostic étendue active";
    } else if (clean.includes("22F190")) {
      response = "62 F1 90 57 56 41 55 54 4F 53 45 43";
      meaning = "VIN simulé : VWAUTOSEC";
    } else if (clean.includes("2701")) {
      response = `67 01 ${seed.slice(0, 4).match(/.{1,2}/g)?.join(" ") ?? "12 34"}`;
      meaning = "Seed ECU reçu";
    } else if (clean.includes("2702")) {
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
    setHistory((current) => [...current, { request: clean.match(/.{1,2}/g)?.join(" ") ?? clean, response, meaning }]);
  }

  function calculateKey() {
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
            <label>Seed hex<input value={seed} onChange={(event) => setSeed(event.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 4))} /></label>
            <button className="secondaryButton" onClick={calculateKey} type="button">Calculer Key = Seed XOR A55A</button>
            {key && <code className="calculatedKey">Key : {key}</code>}
            {key && <button className="primaryButton" onClick={() => send(`7E0#022702${key}`)} type="button">Déverrouiller 27 02</button>}
          </div>
          <p className={unlocked ? "feedback success" : "feedback"}>{unlocked ? `ECU déverrouillé · ${lab.flagLabel}` : "Objectif : session étendue, VIN, Seed puis clé correcte."}</p>
        </div>
      </div>
    </section>
  );
}
