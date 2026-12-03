"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { isMeasurementLabEngine, labs, type LabCategory, type LabDifficulty } from "../../data/labs";
import { useLearningProgress } from "../../lib/learningSession";

const filters: Array<"Tout" | LabDifficulty> = ["Tout", "Débutant", "Intermédiaire", "Avancé", "Expert"];
const categories: Array<"Toutes" | LabCategory> = ["Toutes", "Analyse CAN", "Analyse LIN", "Analyse FlexRay", "Analyse Ethernet", "Passerelles", "Pentest CAN", "Diagnostic UDS", "GRC & TARA", "Reverse Engineering", "Validation SIL/HIL"];

export default function LabsPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Tout");
  const [category, setCategory] = useState<(typeof categories)[number]>("Toutes");
  const { snapshot } = useLearningProgress();
  const validated = snapshot?.flags ?? [];

  const visibleLabs = useMemo(
    () => labs.filter((lab) =>
      (filter === "Tout" || lab.difficulty === filter)
      && (category === "Toutes" || lab.category === category),
    ),
    [category, filter],
  );

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour à la roadmap</Link>
      <header className="pageHeader">
        <p className="eyebrow">HANDS-ON · ICSIM LABS</p>
        <h1>Laboratoires automobiles virtuels</h1>
        <p className="heroText">
          Un environnement isolé inspiré d’ICSim et de TryHackMe pour analyser
          CAN, diagnostiquer un ECU et valider des objectifs par flags.
        </p>
        <Link className="secondaryButton" href="/demo/fr">Découvrir le parcours de validation ECU</Link>
      </header>
      <div className="categoryFilters labFilters">
        {categories.map((item) => (
          <button
            className={category === item ? "filterActive" : "filterButton"}
            key={item}
            onClick={() => setCategory(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>
      <div className="categoryFilters labFilters">
        {filters.map((item) => (
          <button className={filter === item ? "filterActive" : "filterButton"} key={item} onClick={() => setFilter(item)} type="button">
            {item}
          </button>
        ))}
      </div>
      <section className="labGrid">
        {visibleLabs.map((lab) => (
          <article className="labCard" key={lab.id}>
            <div className="labCardTop">
              <span className="available">{lab.difficulty}</span>
              <span className="progress">{lab.estimatedMinutes} min · {lab.points} pts</span>
            </div>
            <p className="labType">LAB {String(lab.id).padStart(2, "0")} · {lab.category}{!isMeasurementLabEngine(lab.engine) && ` · ${lab.engine}`}</p>
            <h2>{lab.title}</h2>
            <p>{lab.description}</p>
            <div className="objectiveBox">
              <strong>Mission</strong>
              <span>{lab.objectives}</span>
            </div>
            <div className="labCardActions">
              <Link className="primaryButton" href={`/labs/${lab.id}`}>Ouvrir le workspace</Link>
              {validated.includes(lab.flag) && <span className="validatedBadge">✓ Validé</span>}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
