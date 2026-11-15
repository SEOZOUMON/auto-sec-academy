"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Dashboard = {
  user: { display_name: string; email: string };
  total_modules: number;
  completed_modules: number;
  progress_percent: number;
  badges: { id: number; icon: string; name: string; description: string }[];
  recent_progress: {
    module_id: number;
    module_title: string;
    module_level: string;
    status: string;
    progress_percent: number;
    updated_at: string;
  }[];
  completed_labs: number;
  total_lab_points: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function ProfilePage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const userId = window.localStorage.getItem("auto-sec-user-id");
    if (!userId) {
      window.location.href = "/auth";
      return;
    }
    fetch(`${apiUrl}/api/v1/users/${userId}/dashboard`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Impossible de charger ton profil.");
        return response.json() as Promise<Dashboard>;
      })
      .then(setDashboard)
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  if (error) {
    return <main className="container"><p className="feedback error">{error}</p></main>;
  }
  if (!dashboard) {
    return <main className="container"><p className="feedback">Chargement du profil...</p></main>;
  }

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour au parcours</Link>
      <header className="profileHeader">
        <div className="avatar">{dashboard.user.display_name.slice(0, 1).toUpperCase()}</div>
        <div>
          <p className="eyebrow">ESPACE ÉTUDIANT</p>
          <h1>{dashboard.user.display_name}</h1>
          <p>{dashboard.user.email}</p>
        </div>
      </header>

      <section className="profileStats">
        <div className="profileStat">
          <strong>{dashboard.progress_percent}%</strong>
          <span>progression globale</span>
        </div>
        <div className="profileStat">
          <strong>{dashboard.completed_modules}/{dashboard.total_modules}</strong>
          <span>modules terminés</span>
        </div>
        <div className="profileStat">
          <strong>{dashboard.badges.length}</strong>
          <span>badges obtenus</span>
        </div>
        <div className="profileStat">
          <strong>{dashboard.total_lab_points}</strong>
          <span>points de laboratoire</span>
        </div>
      </section>

      <div className="profileColumns">
        <section className="profileSection">
          <p className="eyebrow">ACTIVITÉ RÉCENTE</p>
          <h2>Ton travail récent</h2>
          {dashboard.recent_progress.length === 0 ? (
            <p className="feedback">Commence un module pour voir ton activité ici.</p>
          ) : (
            <div className="activityList">
              {dashboard.recent_progress.map((item) => (
                <Link className="activityItem" href={`/modules/${item.module_id}`} key={item.module_id}>
                  <div>
                    <strong>{item.module_title}</strong>
                    <span>{item.module_level} · {item.progress_percent}%</span>
                  </div>
                  <span className={item.status === "completed" ? "available" : "locked"}>
                    {item.status === "completed" ? "Terminé" : "En cours"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="profileSection">
          <p className="eyebrow">RÉCOMPENSES</p>
          <h2>Collection de badges</h2>
          <div className="profileBadges">
            {dashboard.badges.map((badge) => (
              <div className="profileBadge" key={badge.id}>
                <span>{badge.icon}</span>
                <div><strong>{badge.name}</strong><small>{badge.description}</small></div>
              </div>
            ))}
            {dashboard.badges.length === 0 && <p className="feedback">Aucun badge pour le moment.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
