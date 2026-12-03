"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { studyGuides } from "../data/studyGuides";
import {
  curriculum,
  curriculumModules,
  type CurriculumModule,
} from "../data/curriculum";
import {
  isLocalProgressAccount,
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
  labId?: number;
};

const specialties: Specialty[] = [
  "Tout voir",
  "Réseaux & Diagnostic",
  "Normes & TARA",
  "Pentest & Reverse",
  "Défense & SIL/HIL",
];

const nodeMeta: Record<string, { specialty: RoadmapNode["specialty"] }> = {
  "n1-architecture-ee": { specialty: "Réseaux & Diagnostic" },
  "n1-can-fondamentaux": { specialty: "Réseaux & Diagnostic" },
  "n1-diagnostic": { specialty: "Réseaux & Diagnostic" },
  "n1-lin-flexray-ethernet": { specialty: "Réseaux & Diagnostic" },
  "n1-gateway-segmentation": { specialty: "Réseaux & Diagnostic" },
  "n2-normes": { specialty: "Normes & TARA" },
  "n2-unece": { specialty: "Normes & TARA" },
  "n2-tara": { specialty: "Normes & TARA" },
  "n2-incident-csms": { specialty: "Normes & TARA" },
  "n3-linux": { specialty: "Pentest & Reverse" },
  "n3-socketcan": { specialty: "Pentest & Reverse" },
  "n3-attacks": { specialty: "Pentest & Reverse" },
  "n4-interfaces": { specialty: "Pentest & Reverse" },
  "n4-firmware": { specialty: "Pentest & Reverse" },
  "n4-secureboot": { specialty: "Défense & SIL/HIL" },
  "n5-secoc": { specialty: "Défense & SIL/HIL" },
  "n5-ids": { specialty: "Défense & SIL/HIL" },
  "n5-validation": { specialty: "Défense & SIL/HIL" },
};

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
  accountId,
  progress,
  onProgressChange,
}: {
  accountId: string | null | undefined;
  progress: Record<string, LocalProgress>;
  onProgressChange: () => void;
}) {
  const [specialty, setSpecialty] = useState<Specialty>("Tout voir");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<RoadmapNode | null>(null);

  const nodes = useMemo(
    () =>
      curriculumModules.map((module) => ({
        ...module,
        ...nodeMeta[module.id],
        labId: studyGuides[module.id]?.lab,
      })) as RoadmapNode[],
    [],
  );
  const visible = (node: RoadmapNode) => {
    const text = normalizeSearch(`${node.title} ${node.description} ${node.lessons.map((lesson) => lesson.title).join(" ")}`);
    return (specialty === "Tout voir" || node.specialty === specialty)
      && text.includes(normalizeSearch(query.trim()));
  };

  function updateStatus(node: RoadmapNode, status: RoadmapStatus) {
    if (accountId === undefined || !isLocalProgressAccount(accountId)) return;
    const next = saveRoadmapStatus(node.id, status);
    onProgressChange();
    void syncProgress(node, next);
  }

  return (
    <section className="roadmapShell" aria-label="Roadmap interactive">
      <div className="roadmapToolbar">
        <div className="roadmapFilters">
          {specialties.map((item) => (
            <button
              className={specialty === item ? "filterActive" : "filterButton"}
              aria-pressed={specialty === item}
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
        {curriculum.map((stage) => {
          const matching = nodes.filter((node) => node.level === stage.level && visible(node));
          return (
            <section className={`roadmapStage stage${stage.level}`} id={stage.id} key={stage.id}>
              <div className="stageMarker" aria-hidden="true">{String(stage.level).padStart(2, "0")}</div>
              <div className="stageContent">
                <h3 className="level">Niveau {stage.level} · {stage.label}</h3>
                {matching.length ? (
                  <div className="roadmapBranch">
                    {matching.map((node) =>
                      <RoadmapCard key={node.id} node={node} status={statusOf(progress, node.id)} onOpen={setSelected} />,
                    )}
                  </div>
                ) : <p className="drawerSummary">Aucun module ne correspond aux filtres pour ce niveau.</p>}
              </div>
            </section>
          );
        })}
      </div>

      {selected && (
        <div className="drawerBackdrop" onClick={() => setSelected(null)} role="presentation">
          <aside className="roadmapDrawer" onClick={(event) => event.stopPropagation()}>
            <button className="drawerClose" aria-label="Fermer la fiche du module" onClick={() => setSelected(null)} type="button">×</button>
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
              {selected.labId && <Link className="secondaryButton" href={`/labs/${selected.labId}`}>Pratiquer dans le Lab</Link>}
              <Link className="secondaryButton" href="/commands">Commandes associées</Link>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

function normalizeSearch(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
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
