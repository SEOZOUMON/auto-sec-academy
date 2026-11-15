"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Lab = {
  id: number;
  title: string;
  description: string;
  objectives: string;
  difficulty: string;
  estimated_minutes: number;
  scenario_type: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const scenarioLabels: Record<string, string> = {
  can_observation: "Observation CAN",
  can_replay: "Replay contrôlé",
  can_spoofing: "Spoofing simulé",
  can_fuzzing: "Fuzzing encadré d’un ECU virtuel",
};

export default function LabsPage() {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${apiUrl}/api/v1/labs`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Impossible de charger les labs.");
        return response.json() as Promise<Lab[]>;
      })
      .then(setLabs)
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour au parcours</Link>
      <header className="pageHeader">
        <p className="eyebrow">HANDS-ON LABS</p>
        <h1>Laboratoires simulés</h1>
        <p className="heroText">
          Expérimente sur des systèmes virtuels isolés, sans connexion à un véhicule réel.
        </p>
      </header>
      {error && <p className="feedback error">{error}</p>}
      <section className="labGrid">
        {labs.map((lab) => (
          <article className="labCard" key={lab.id}>
            <div className="labCardTop">
              <span className="available">{lab.difficulty}</span>
              <span className="progress">{lab.estimated_minutes} min</span>
            </div>
            <p className="labType">{scenarioLabels[lab.scenario_type] ?? lab.scenario_type}</p>
            <h2>{lab.title}</h2>
            <p>{lab.description}</p>
            <div className="objectiveBox">
              <strong>Objectif</strong>
              <span>{lab.objectives}</span>
            </div>
            <Link className="primaryButton" href={`/labs/${lab.id}`}>
              Lancer le laboratoire
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
