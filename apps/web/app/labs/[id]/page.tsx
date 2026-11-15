"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import ICSimWorkspace from "../../../components/labs/ICSimWorkspace";
import { getLab, labs } from "../../../data/labs";
import { hasValidatedFlag } from "../../../lib/storage";

export default function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [validated, setValidated] = useState(false);
  const lab = getLab(id);

  useEffect(() => {
    if (lab) setValidated(hasValidatedFlag(lab.flag));
  }, [lab]);

  if (!lab) {
    return (
      <main className="container">
        <p className="feedback error">Laboratoire introuvable dans le catalogue local.</p>
        <Link className="secondaryButton" href="/labs">Retour aux labs</Link>
      </main>
    );
  }

  return (
    <main className="container labPage">
      <Link className="backLink" href="/labs">← Retour aux laboratoires</Link>
      <header className="pageHeader">
        <p className="eyebrow">LAB {String(lab.id).padStart(2, "0")} · {lab.difficulty.toUpperCase()} · {lab.scenarioType}</p>
        <h1>{lab.title}</h1>
        <p className="heroText">{lab.description}</p>
        {validated && <span className="validatedBadge">✓ Flag déjà validé localement</span>}
      </header>
      <ICSimWorkspace lab={lab} onValidated={() => setValidated(true)} />
      <section className="otherLabs">
        <p className="eyebrow">CONTINUER L’ENTRAÎNEMENT</p>
        <h2>Autres scénarios</h2>
        <div className="otherLabsList">
          {labs.filter((item) => item.id !== lab.id).map((otherLab) => (
            <Link className="otherLabLink" href={`/labs/${otherLab.id}`} key={otherLab.id}>
              <span>{otherLab.title}</span>
              <small>{otherLab.difficulty} · {otherLab.estimatedMinutes} min</small>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
