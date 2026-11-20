"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { curriculumModules } from "../data/curriculum";
import RoadmapTree from "../components/RoadmapTree";
import { getLocalProgress, syncFromSupabase, type LocalProgress } from "../lib/storage";

const domains = [
  { label: "Réseaux", ids: ["n1-architecture-ee", "n1-can-fondamentaux", "n1-diagnostic", "n1-lin-flexray-ethernet", "n1-gateway-segmentation"] },
  { label: "Normes / TARA", ids: ["n2-normes", "n2-unece", "n2-tara", "n2-incident-csms"] },
  { label: "Offensive", ids: ["n3-linux", "n3-socketcan", "n3-attacks"] },
  { label: "Hardware / Reverse", ids: ["n4-interfaces", "n4-firmware", "n4-secureboot"] },
  { label: "SIL / HIL", ids: ["n5-secoc", "n5-ids", "n5-validation"] },
];

export default function Home() {
  const [progress, setProgress] = useState<Record<string, LocalProgress>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void syncFromSupabase().then((synced) => {
      if (synced) {
        const refreshed: Record<string, LocalProgress> = {};
        for (const item of getLocalProgress()) refreshed[item.moduleId] = item;
        setProgress(refreshed);
      }
    });
    setProgress(Object.fromEntries(getLocalProgress().map((item) => [item.moduleId, item])));
    setLoaded(true);
  }, []);

  const mastered = curriculumModules.filter((module) =>
    ["completed", "mastered"].includes(progress[module.id]?.status ?? ""),
  ).length;
  const globalPercent = Math.round((mastered / curriculumModules.length) * 100);
  const nextModule = curriculumModules.find(
    (module) => !["completed", "mastered"].includes(progress[module.id]?.status ?? ""),
  );
  const domainProgress = useMemo(
    () => domains.map((domain) => ({
      ...domain,
      percent: Math.round(
        (domain.ids.filter((id) => ["completed", "mastered"].includes(progress[id]?.status ?? "")).length / domain.ids.length) * 100,
      ),
    })),
    [progress],
  );

  return (
    <main className="container">
      <header className="hero roadmapHero">
        <p className="eyebrow">AUTOSEC ACADEMY · ROADMAP INTERACTIVE</p>
        <h1>Construis ton expertise en cybersécurité automobile.</h1>
        <p className="heroText">
          Une carte de progression visuelle, du premier bus CAN jusqu’à la validation
          cyber-physique SIL/HIL. Choisis une branche et avance à ton rythme.
        </p>
      </header>

      <section className="dashboardCompact" aria-label="Tableau de bord de progression">
        <div className="masteryRing" style={{ "--progress": `${globalPercent * 3.6}deg` } as CSSProperties}>
          <div><strong>{loaded ? `${globalPercent}%` : "..."}</strong><span>maîtrise</span></div>
        </div>
        <div className="dashboardMain">
          <div className="dashboardHeading">
            <div><p className="eyebrow">TABLEAU DE BORD</p><h2>Ta progression</h2></div>
            {nextModule && <Link className="primaryButton" href={`/modules/${nextModule.id}`}>Continuer ma formation</Link>}
          </div>
          <div className="domainBars">
            {domainProgress.map((domain) => (
              <div className="domainBar" key={domain.label}>
                <div><span>{domain.label}</span><b>{domain.percent}%</b></div>
                <span className="barTrack"><i style={{ width: `${domain.percent}%` }} /></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="roadmap">
        <div className="sectionHeading">
          <div><p className="eyebrow">DE ZÉRO À EXPERT · 5 ÉTAPES</p><h2>La carte de tes compétences</h2></div>
          <span className="progress">{mastered}/{curriculumModules.length} compétences maîtrisées</span>
        </div>
        <RoadmapTree
          onProgressChange={(item) => setProgress((current) => ({ ...current, [item.moduleId]: item }))}
          progress={progress}
        />
      </section>
    </main>
  );
}
