"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  curriculum,
  curriculumModules,
  type CurriculumModule,
} from "../data/curriculum";
import {
  saveRoadmapStatus,
  syncProgress,
  type LocalProgress,
  type RoadmapStatus,
} from "../lib/storage";

type Specialty =
  | "Tout voir"
  | "Réseaux & Diagnostic"
  | "Normes & TARA"
  | "Pentest & Reverse"
  | "Défense & SIL/HIL";

type RoadmapNode = CurriculumModule & {
  specialty: Exclude<Specialty, "Tout voir">;
  labId: number;
};

const specialties: Specialty[] = [
  "Tout voir",
  "Réseaux & Diagnostic",
  "Normes & TARA",
  "Pentest & Reverse",
  "Défense & SIL/HIL",
];

const nodeMeta: Record<string, { specialty: RoadmapNode["specialty"]; labId: number }> = {
  "n1-architecture-ee": { specialty: "Réseaux & Diagnostic", labId: 1 },
  "n1-can-fondamentaux": { specialty: "Réseaux & Diagnostic", labId: 1 },
  "n1-diagnostic": { specialty: "Réseaux & Diagnostic", labId: 2 },
  "n1-lin-flexray-ethernet": { specialty: "Réseaux & Diagnostic", labId: 2 },
  "n1-gateway-segmentation": { specialty: "Réseaux & Diagnostic", labId: 2 },
  "n2-normes": { specialty: "Normes & TARA", labId: 2 },
  "n2-unece": { specialty: "Normes & TARA", labId: 2 },
  "n2-tara": { specialty: "Normes & TARA", labId: 2 },
  "n2-incident-csms": { specialty: "Normes & TARA", labId: 2 },
  "n3-linux": { specialty: "Pentest & Reverse", labId: 1 },
  "n3-socketcan": { specialty: "Pentest & Reverse", labId: 1 },
  "n3-attacks": { specialty: "Pentest & Reverse", labId: 3 },
  "n4-interfaces": { specialty: "Pentest & Reverse", labId: 4 },
  "n4-firmware": { specialty: "Pentest & Reverse", labId: 4 },
  "n4-secureboot": { specialty: "Défense & SIL/HIL", labId: 4 },
  "n5-secoc": { specialty: "Défense & SIL/HIL", labId: 3 },
  "n5-ids": { specialty: "Défense & SIL/HIL", labId: 3 },
  "n5-validation": { specialty: "Défense & SIL/HIL", labId: 4 },
};

const stages = [
  { title: "Étape 1/5 · De Zéro — Fondations", ids: ["n1-architecture-ee", "n1-can-fondamentaux", "n1-diagnostic", "n1-lin-flexray-ethernet", "n1-gateway-segmentation"] },
  { title: "Étapes 2–3/5 · Gouvernance & Pratique", ids: ["n2-normes", "n2-unece", "n2-tara", "n2-incident-csms", "n3-linux", "n3-socketcan", "n3-attacks"] },
  { title: "Étape 4/5 · Hardware & Firmware", ids: ["n4-interfaces", "n4-firmware", "n4-secureboot"] },
  { title: "Étape 5/5 · Convergence Expert", ids: ["n5-secoc", "n5-ids", "n5-validation"] },
];

const statusLabels: Record<RoadmapStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  mastered: "Maîtrisé",
};

function statusOf(progress: Record<string, LocalProgress>, id: string): RoadmapStatus {
  const status = progress[id]?.status;
  return status === "completed" || status === "mastered"
    ? "mastered"
    : status === "in_progress"
      ? "in_progress"
      : "todo";
}

export default function RoadmapTree({
  progress,
  onProgressChange,
}: {
  progress: Record<string, LocalProgress>;
  onProgressChange: (progress: LocalProgress) => void;
}) {
  const [specialty, setSpecialty] = useState<Specialty>("Tout voir");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<RoadmapNode | null>(null);

  const nodes = useMemo(
    () =>
      curriculumModules.map((module) => ({
        ...module,
        ...nodeMeta[module.id],
      })) as RoadmapNode[],
    [],
  );
  const visible = (node: RoadmapNode) => {
    const text = `${node.title} ${node.description} ${node.lessons.map((lesson) => lesson.title).join(" ")}`.toLowerCase();
    return (specialty === "Tout voir" || node.specialty === specialty)
      && (!query.trim() || text.includes(query.trim().toLowerCase()));
  };
  const getNode = (id: string) => nodes.find((node) => node.id === id)!;

  function updateStatus(node: RoadmapNode, status: RoadmapStatus) {
    const next = saveRoadmapStatus(node.id, status);
    onProgressChange(next);
    void syncProgress(node, next);
  }

  return (
    <section className="roadmapShell" aria-label="Roadmap interactive">
      <div className="roadmapToolbar">
        <div className="roadmapFilters">
          {specialties.map((item) => (
            <button
              className={specialty === item ? "filterActive" : "filterButton"}
              key={item}
              onClick={() => setSpecialty(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        <input
          aria-label="Rechercher une notion"
          className="roadmapSearch"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher : UDS, TARA, Ghidra, HIL..."
          value={query}
        />
      </div>

      <div className="roadmapLegend">
        <span><i className="legendDot todo" /> À faire</span>
        <span><i className="legendDot inProgress" /> En cours</span>
        <span><i className="legendDot mastered" /> Maîtrisé</span>
      </div>

      <div className="roadmapTree">
        {stages.map((stage, stageIndex) => {
          const matchingIds = stage.ids.filter((id) => visible(getNode(id)));
          if (matchingIds.length === 0) return null;
          const colA = stage.ids.slice(0, 4).filter((id) => visible(getNode(id)));
          const colB = stage.ids.slice(4).filter((id) => visible(getNode(id)));
          return (
          <section className={`roadmapStage stage${stageIndex + 1}`} key={stage.title}>
            <div className="stageMarker">{String(stageIndex + 1).padStart(2, "0")}</div>
            <div className="stageContent">
              <p className="level">{stage.title}</p>
              <div className={`roadmapBranch ${stageIndex === 1 ? "parallelBranch" : ""}`}>
                {stageIndex === 1 ? (
                  <>
                    {colA.length > 0 && (
                      <div className="branchColumn">
                        <span className="branchLabel">A · Gouvernance & Conformité</span>
                        {colA.map((id) => {
                          const node = getNode(id);
                          return <RoadmapCard key={id} node={node} status={statusOf(progress, id)} onOpen={setSelected} />;
                        })}
                      </div>
                    )}
                    {colB.length > 0 && (
                      <div className="branchColumn">
                        <span className="branchLabel">B · Pratique & Offensive</span>
                        {colB.map((id) => {
                          const node = getNode(id);
                          return <RoadmapCard key={id} node={node} status={statusOf(progress, id)} onOpen={setSelected} />;
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  stage.ids.map((id) => {
                    const node = getNode(id);
                    return visible(node) && <RoadmapCard key={id} node={node} status={statusOf(progress, id)} onOpen={setSelected} />;
                  })
                )}
              </div>
            </div>
          </section>
          );
        })}
      </div>

      {selected && (
        <div className="drawerBackdrop" onClick={() => setSelected(null)} role="presentation">
          <aside className="roadmapDrawer" onClick={(event) => event.stopPropagation()}>
            <button className="drawerClose" onClick={() => setSelected(null)} type="button">×</button>
            <p className="eyebrow">NIVEAU {selected.level} · {selected.levelLabel}</p>
            <h2>{selected.title}</h2>
            <p className="drawerSummary">{selected.description}</p>
            <div className="drawerFacts">
              <span>{selected.estimatedMinutes} min</span>
              <span>{selected.lessons.length} leçons</span>
              <span>{selected.quiz.questions.length} questions</span>
            </div>
            <h3>Prérequis recommandés</h3>
            <p className="drawerSummary">
              {selected.recommendedPrerequisites.length ? selected.recommendedPrerequisites.join(", ") : "Aucun prérequis : commence librement."}
            </p>
            <h3>Statut</h3>
            <div className="statusSelector">
              {(["todo", "in_progress", "mastered"] as RoadmapStatus[]).map((item) => (
                <button
                  className={statusOf(progress, selected.id) === item ? "statusActive" : "statusButton"}
                  key={item}
                  onClick={() => updateStatus(selected, item)}
                  type="button"
                >
                  {statusLabels[item]}
                </button>
              ))}
            </div>
            <div className="drawerActions">
              <Link className="primaryButton" href={`/modules/${selected.id}`}>Ouvrir le cours</Link>
              <Link className="secondaryButton" href={`/labs/${selected.labId}`}>Pratiquer dans le Lab</Link>
              <Link className="secondaryButton" href="/commands">Commandes associées</Link>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

function RoadmapCard({
  node,
  status,
  onOpen,
}: {
  node: RoadmapNode;
  status: RoadmapStatus;
  onOpen: (node: RoadmapNode) => void;
}) {
  return (
    <button className={`roadmapNode node-${status}`} onClick={() => onOpen(node)} type="button">
      <span className="nodeConnector" />
      <span className="nodeTopline"><span>NIVEAU {node.level}</span><b>{statusLabels[status]}</b></span>
      <strong>{node.title}</strong>
      <small>{node.estimatedMinutes} min · {node.specialty}</small>
    </button>
  );
}
