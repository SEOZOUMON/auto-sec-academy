"use client";

import Link from "next/link";
import { use, useEffect, useState, type ComponentType } from "react";
import CanCaptureWorkspace from "../../../components/labs/CanCaptureWorkspace";
import DiagnosticCaptureWorkspace from "../../../components/labs/DiagnosticCaptureWorkspace";
import LinCaptureWorkspace from "../../../components/labs/LinCaptureWorkspace";
import LinuxLabWorkspace from "../../../components/labs/LinuxLabWorkspace";
import FlexRayCaptureWorkspace from "../../../components/labs/FlexRayCaptureWorkspace";
import EthernetCaptureWorkspace from "../../../components/labs/EthernetCaptureWorkspace";
import DoipCaptureWorkspace from "../../../components/labs/DoipCaptureWorkspace";
import GatewayPolicyWorkspace from "../../../components/labs/GatewayPolicyWorkspace";
import TaraEvidenceWorkspace from "../../../components/labs/TaraEvidenceWorkspace";
import UneceEvidenceWorkspace from "../../../components/labs/UneceEvidenceWorkspace";
import IncidentCsmsWorkspace from "../../../components/labs/IncidentCsmsWorkspace";
import InterfaceAgreementWorkspace from "../../../components/labs/InterfaceAgreementWorkspace";
import LinuxTriageWorkspace from "../../../components/labs/LinuxTriageWorkspace";
import SocketcanAuditWorkspace from "../../../components/labs/SocketcanAuditWorkspace";
import CanAnomaliesWorkspace from "../../../components/labs/CanAnomaliesWorkspace";
import InterfaceReviewWorkspace from "../../../components/labs/InterfaceReviewWorkspace";
import FirmwareReviewWorkspace from "../../../components/labs/FirmwareReviewWorkspace";
import BootReviewWorkspace from "../../../components/labs/BootReviewWorkspace";
import SecocReviewWorkspace from "../../../components/labs/SecocReviewWorkspace";
import IdsReviewWorkspace from "../../../components/labs/IdsReviewWorkspace";
import ICSimWorkspace from "../../../components/labs/ICSimWorkspace";
import UDSWorkspace from "../../../components/labs/UDSWorkspace";
import TARAWorkspace from "../../../components/labs/TARAWorkspace";
import ReverseWorkspace from "../../../components/labs/ReverseWorkspace";
import SilHilWorkspace from "../../../components/labs/SilHilWorkspace";
import SilIdsAssessment from "../../../components/labs/SilIdsAssessment";
import SecOcOtaWorkspace from "../../../components/labs/SecOcOtaWorkspace";
import { getLab, isMeasurementLabEngine, labs, type LabDefinition, type MeasurementLabEngine } from "../../../data/labs";
import { useProgressAccount } from "../../../lib/learningSession";
import { hasValidatedFlag, isLocalProgressAccount, saveValidatedFlag, syncLabFlag } from "../../../lib/storage";

const assessmentWorkspaces = {
  can_capture: CanCaptureWorkspace,
  sil_ids_assessment: SilIdsAssessment,
  diagnostic_capture: DiagnosticCaptureWorkspace,
  lin_capture: LinCaptureWorkspace,
  flexray_capture: FlexRayCaptureWorkspace,
  ethernet_capture: EthernetCaptureWorkspace,
  doip_capture: DoipCaptureWorkspace,
  gateway_policy: GatewayPolicyWorkspace,
  tara_evidence: TaraEvidenceWorkspace,
  unece_evidence: UneceEvidenceWorkspace,
  incident_csms: IncidentCsmsWorkspace,
  interface_agreement: InterfaceAgreementWorkspace,
  linux_triage: LinuxTriageWorkspace,
  socketcan_audit: SocketcanAuditWorkspace,
  can_anomalies: CanAnomaliesWorkspace,
  interface_review: InterfaceReviewWorkspace,
  firmware_review: FirmwareReviewWorkspace,
  boot_review: BootReviewWorkspace,
  secoc_review: SecocReviewWorkspace,
  ids_review: IdsReviewWorkspace,
} satisfies Record<MeasurementLabEngine, ComponentType<{ onValidated: () => void }>>;

export default function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const lab = getLab(id);
  const accountId = useProgressAccount();

  if (!lab) {
    return <main className="container"><p className="feedback error">Laboratoire introuvable dans le catalogue local.</p><Link className="secondaryButton" href="/labs">Retour aux labs</Link></main>;
  }

  if (accountId === undefined) {
    return <main className="container" aria-busy="true"><p>Chargement de la progression…</p></main>;
  }
  return <LabContent key={JSON.stringify([id, accountId])} lab={lab} accountId={accountId} />;
}

function LabContent({ lab, accountId }: { lab: LabDefinition; accountId: string | null }) {
  const [validated, setValidated] = useState(false);
  const [flag, setFlag] = useState("");
  const [message, setMessage] = useState("");
  const [correct, setCorrect] = useState(false);

  useEffect(() => {
    setValidated(hasValidatedFlag(lab.flag, accountId));
  }, [lab.flag, accountId]);

  const currentLab = lab;
  const AssessmentWorkspace = isMeasurementLabEngine(currentLab.engine) ? assessmentWorkspaces[currentLab.engine] : null;
  const usesMeasurements = AssessmentWorkspace !== null;

  function markValidated() {
    if (!isLocalProgressAccount(accountId)) return;
    saveValidatedFlag(currentLab.flag);
    setValidated(true);
    // Les TP à mesures utilisent le catalogue web et se synchronisent via saveValidatedFlag.
    if (usesMeasurements) return;
    void syncLabFlag(currentLab.id, currentLab.flag);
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

  const workspace = AssessmentWorkspace
    ? <AssessmentWorkspace key={currentLab.id} onValidated={markValidated} />
    : currentLab.engine === "icsim"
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
        {validated && <span className="validatedBadge">✓ {usesMeasurements ? "TP validé localement" : "Flag déjà validé localement"}</span>}
      </header>
      {currentLab.id === 1 ? (
        <>
          <LinuxLabWorkspace accountId={accountId} />
          <details className="labHints">
            <summary>Scénario CAN simulé du Lab 01</summary>
            {workspace}
          </details>
        </>
      ) : workspace}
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
      {!usesMeasurements && (
        <section className="flagPanel labFlagPanel">
          <p className="level">VALIDATION FINALE</p>
          <h2>Soumettre le Flag</h2>
          <p>Objectif : {lab.flagLabel}. La validation est stockée localement et synchronisée si l'API est disponible.</p>
          <div className="flagForm">
            <input aria-label="Flag du laboratoire" onChange={(event) => setFlag(event.target.value)} placeholder="FLAG{...}" value={flag} />
            <button className="primaryButton" onClick={submitFlag} type="button">Valider</button>
          </div>
          {message && <p className={correct ? "feedback success" : "feedback error"}>{message}</p>}
        </section>
      )}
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
