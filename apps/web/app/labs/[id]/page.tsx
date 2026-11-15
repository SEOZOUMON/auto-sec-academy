"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";

type Lab = {
  id: number;
  title: string;
  description: string;
  objectives: string;
  difficulty: string;
  estimated_minutes: number;
  scenario_type: string;
};

type Frame = {
  timestamp: string;
  id: string;
  data: string;
  signal: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const scenarioLabels: Record<string, string> = {
  can_observation: "Observation CAN",
  can_replay: "Replay contrôlé",
  can_spoofing: "Spoofing simulé",
  can_fuzzing: "Fuzzing encadré d’un ECU virtuel",
};
const scenarioFrames: Record<string, Frame[]> = {
  can_observation: [
    { timestamp: "00:00.120", id: "0x180", data: "00 32 00 00 00 00 00 00", signal: "Vitesse véhicule" },
    { timestamp: "00:00.180", id: "0x2A0", data: "01 00 00 00 00 00 00 00", signal: "État porte" },
    { timestamp: "00:00.240", id: "0x310", data: "2F 80 10 00 00 00 00 00", signal: "Température" },
    { timestamp: "00:00.300", id: "0x180", data: "00 34 00 00 00 00 00 00", signal: "Vitesse véhicule" },
    { timestamp: "00:00.360", id: "0x2A0", data: "01 00 00 00 00 00 00 00", signal: "État porte" },
  ],
  can_replay: [
    { timestamp: "00:00.120", id: "0x2A0", data: "01 00 00 00 00 00 00 00", signal: "État porte" },
    { timestamp: "00:00.180", id: "0x180", data: "00 32 00 00 00 00 00 00", signal: "Vitesse" },
    { timestamp: "00:00.240", id: "0x2A0", data: "01 00 00 00 00 00 00 00", signal: "Répétition" },
    { timestamp: "00:00.300", id: "0x310", data: "2F 80 10 00 00 00 00 00", signal: "Température" },
    { timestamp: "00:00.360", id: "0x2A0", data: "01 00 00 00 00 00 00 00", signal: "Répétition" },
  ],
  can_spoofing: [
    { timestamp: "00:00.120", id: "0x180", data: "00 32 00 00 00 00 00 00", signal: "Vitesse cohérente" },
    { timestamp: "00:00.180", id: "0x310", data: "2F 80 10 00 00 00 00 00", signal: "Température" },
    { timestamp: "00:00.240", id: "0x310", data: "FF FF FF FF 00 00 00 00", signal: "Signal incohérent" },
    { timestamp: "00:00.300", id: "0x180", data: "00 34 00 00 00 00 00 00", signal: "Vitesse cohérente" },
  ],
  can_fuzzing: [
    { timestamp: "00:00.120", id: "0x7E0", data: "10 03 00 00 00 00 00 00", signal: "Requête acceptée" },
    { timestamp: "00:00.180", id: "0x7E0", data: "FF FF FF FF FF FF FF FF", signal: "Entrée invalide" },
    { timestamp: "00:00.240", id: "0x7E8", data: "7F 10 31 00 00 00 00 00", signal: "Réponse négative" },
    { timestamp: "00:00.300", id: "0x7E0", data: "22 F1 90 00 00 00 00 00", signal: "Requête acceptée" },
  ],
};

export default function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [lab, setLab] = useState<Lab | null>(null);
  const [flag, setFlag] = useState("");
  const [result, setResult] = useState("");
  const [correct, setCorrect] = useState(false);
  const [otherLabs, setOtherLabs] = useState<Lab[]>([]);

  useEffect(() => {
    Promise.all([
      fetch(`${apiUrl}/api/v1/labs/${id}`),
      fetch(`${apiUrl}/api/v1/labs`),
    ])
      .then(async ([labResponse, labsResponse]) => {
        if (!labResponse.ok) throw new Error("Laboratoire introuvable.");
        const currentLab = (await labResponse.json()) as Lab;
        const labs = labsResponse.ok ? ((await labsResponse.json()) as Lab[]) : [];
        return { currentLab, labs };
      })
      .then(({ currentLab, labs }) => {
        setLab(currentLab);
        setOtherLabs(labs.filter((item) => item.id !== currentLab.id));
      })
      .catch((error: Error) => setResult(error.message));
  }, [id]);

  const uniqueIds = useMemo(
    () => [...new Set((lab ? scenarioFrames[lab.scenario_type] : []).map((frame) => frame.id))],
    [lab],
  );
  const frames = lab ? scenarioFrames[lab.scenario_type] ?? [] : [];

  async function submitFlag() {
    const userId = window.localStorage.getItem("auto-sec-user-id");
    if (!userId) {
      setResult("Connecte-toi pour enregistrer ta progression.");
      return;
    }
    const response = await fetch(`${apiUrl}/api/v1/labs/${id}/flags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flag, user_id: Number(userId) }),
    });
    const data = (await response.json()) as {
      correct: boolean;
      points: number;
      message: string;
    };
    setCorrect(data.correct);
    setResult(`${data.message}${data.correct ? ` +${data.points} points` : ""}`);
  }

  if (!lab) {
    return (
      <main className="container">
        <p className="feedback">{result || "Chargement du laboratoire..."}</p>
        <Link className="secondaryButton" href="/labs">Retour aux labs</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <Link className="backLink" href="/labs">← Retour aux laboratoires</Link>
      <header className="pageHeader">
        <p className="eyebrow">
          LAB · {lab.difficulty.toUpperCase()} · {scenarioLabels[lab.scenario_type]}
        </p>
        <h1>{lab.title}</h1>
        <p className="heroText">{lab.description}</p>
      </header>

      <section className="labWorkspace">
        <div className="labInstructions">
          <p className="level">MISSION</p>
          <h2>Identifier le signal de vitesse</h2>
          <p>{lab.objectives}</p>
          <p>
            Observe les identifiants qui se répètent dans le bus virtuel.
            Sélectionne ensuite l’identifiant associé à la vitesse et compose le flag demandé.
          </p>
          <div className="idChips">
            {uniqueIds.map((frameId) => <span className="idChip" key={frameId}>{frameId}</span>)}
          </div>
          <p className="safetyNotice">
            Simulation locale : aucune trame n’est envoyée vers un véhicule ou un réseau réel.
          </p>
        </div>
        <div className="busPanel">
          <div className="busHeader">
            <span>BUS CAN VIRTUEL</span>
            <span className="liveDot">● EN DIRECT</span>
          </div>
          <div className="frameTable">
            <div className="frameRow frameHeader">
              <span>Temps</span><span>ID</span><span>Données</span><span>Signal</span>
            </div>
            {frames.map((frame, index) => (
              <div className="frameRow" key={`${frame.timestamp}-${index}`}>
                <span>{frame.timestamp}</span><strong>{frame.id}</strong><code>{frame.data}</code><span>{frame.signal}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="flagPanel">
        <p className="level">VALIDATION</p>
        <h2>Soumettre le flag</h2>
        <p>Format attendu : <code>CAN-OBS-XXX</code>, où XXX est l’identifiant du signal observé.</p>
        <div className="flagForm">
          <input
            aria-label="Flag du laboratoire"
            placeholder="CAN-OBS-XXX"
            value={flag}
            onChange={(event) => setFlag(event.target.value)}
          />
          <button className="primaryButton" onClick={submitFlag}>Valider le flag</button>
        </div>
        {result && <p className={correct ? "feedback success" : "feedback error"}>{result}</p>}
      </section>

      <section className="otherLabs">
        <p className="eyebrow">CONTINUER L’ENTRAÎNEMENT</p>
        <h2>Autres scénarios disponibles</h2>
        <div className="otherLabsList">
          {otherLabs.map((otherLab) => (
            <Link className="otherLabLink" href={`/labs/${otherLab.id}`} key={otherLab.id}>
              <span>{scenarioLabels[otherLab.scenario_type] ?? otherLab.title}</span>
              <small>{otherLab.difficulty} · {otherLab.estimated_minutes} min</small>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
