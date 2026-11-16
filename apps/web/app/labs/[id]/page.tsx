"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import ICSimWorkspace from "../../../components/labs/ICSimWorkspace";
import UDSWorkspace from "../../../components/labs/UDSWorkspace";
import TARAWorkspace from "../../../components/labs/TARAWorkspace";
import ReverseWorkspace from "../../../components/labs/ReverseWorkspace";
import SilHilWorkspace from "../../../components/labs/SilHilWorkspace";
import SecOcOtaWorkspace from "../../../components/labs/SecOcOtaWorkspace";
import { getLab, labs } from "../../../data/labs";
import { hasValidatedFlag, saveValidatedFlag, syncLabFlag } from "../../../lib/storage";

export default function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const lab = getLab(id);
  const [validated, setValidated] = useState(false);
  const [flag, setFlag] = useState("");
  const [message, setMessage] = useState("");
  const [correct, setCorrect] = useState(false);

  useEffect(() => {
    if (lab) setValidated(hasValidatedFlag(lab.flag));
  }, [lab]);

  if (!lab) {
    return <main className="container"><p className="feedback error">Laboratoire introuvable dans le catalogue local.</p><Link className="secondaryButton" href="/labs">Retour aux labs</Link></main>;
  }

  const currentLab = lab;

  function markValidated() {
    saveValidatedFlag(currentLab.flag);
    void syncLabFlag(currentLab.id, currentLab.flag);
    setValidated(true);
    setCorrect(true);
    setMessage(`Flag validé : ${currentLab.flag} · +${currentLab.points} points`);
  }

  function submitFlag() {
    if (flag.trim() !== currentLab.flag) {
      setCorrect(false);
      setMessage("Flag incorrect. Continue l’analyse du scénario.");
      return;
    }
    markValidated();
  }

  const workspace = currentLab.engine === "icsim"
    ? <ICSimWorkspace lab={currentLab} onValidated={markValidated} onFlagReady={(value) => { setFlag(value); markValidated(); }} />
    : currentLab.engine === "uds"
      ? <UDSWorkspace lab={currentLab} onValidated={markValidated} />
      : currentLab.engine === "tara"
        ? <TARAWorkspace lab={currentLab} onValidated={markValidated} />
        : currentLab.engine === "reverse"
          ? <ReverseWorkspace lab={currentLab} onValidated={markValidated} />
          : currentLab.engine === "sil_hil"
            ? <SilHilWorkspace lab={currentLab} onValidated={markValidated} />
            : <SecOcOtaWorkspace lab={currentLab} onValidated={markValidated} />;

  return (
    <main className="container labPage">
      <Link className="backLink" href="/labs">← Retour aux laboratoires</Link>
      <header className="pageHeader">
        <p className="eyebrow">LAB {String(lab.id).padStart(2, "0")} · {lab.category.toUpperCase()} · {lab.difficulty.toUpperCase()}</p>
        <h1>{lab.title}</h1>
        <p className="heroText">{lab.description}</p>
        {validated && <span className="validatedBadge">✓ Flag déjà validé localement</span>}
      </header>
      {workspace}
      <details className="labHints">
        <summary>Indices progressifs (1/3, 2/3, 3/3)</summary>
        <div className="hintList">
          {currentLab.hints.map((hint, index) => (
            <details className="hintItem" key={hint}>
              <summary>Indice {index + 1}/3</summary>
              <p>{hint}</p>
            </details>
          ))}
        </div>
      </details>
      <section className="flagPanel labFlagPanel">
        <p className="level">VALIDATION FINALE</p>
        <h2>Soumettre le Flag</h2>
        <p>Objectif : {lab.flagLabel}. La validation est stockée localement et synchronisée si l’API est disponible.</p>
        <div className="flagForm">
          <input aria-label="Flag du laboratoire" onChange={(event) => setFlag(event.target.value)} placeholder="FLAG{...}" value={flag} />
          <button className="primaryButton" onClick={submitFlag} type="button">Valider</button>
        </div>
        {message && <p className={correct ? "feedback success" : "feedback error"}>{message}</p>}
      </section>
      <section className="otherLabs">
        <p className="eyebrow">CONTINUER L’ENTRAÎNEMENT</p>
        <h2>Autres scénarios</h2>
        <div className="otherLabsList">
          {labs.filter((item) => item.id !== lab.id).map((otherLab) => (
            <Link className="otherLabLink" href={`/labs/${otherLab.id}`} key={otherLab.id}>
              <span>{otherLab.title}</span><small>{otherLab.category} · {otherLab.difficulty}</small>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
