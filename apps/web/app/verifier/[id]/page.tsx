import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { silIdsScenario } from "../../../data/silIdsScenario";
import { getAssessmentClients, proofIdPattern } from "../../../lib/verifiedAssessments";

export const metadata: Metadata = {
  title: "Vérifier un résultat de laboratoire · AutoSecAcademy",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function VerifyLabResult({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!proofIdPattern.test(id)) notFound();

  const clients = getAssessmentClients();
  const response = clients && await clients.storageClient.from("verified_lab_results")
    .select("proof_id, scenario_id, scenario_version, assessed_at")
    .eq("proof_id", id).maybeSingle();

  if (!response || response.error) {
    return <main className="container"><h1>Vérification indisponible</h1><p>Réessaie plus tard.</p></main>;
  }
  const proof = response.data;
  if (!proof || proof.scenario_id !== silIdsScenario.id) notFound();

  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(proof.assessed_at));

  return (
    <main className="container">
      <header className="pageHeader">
        <p className="eyebrow">AUTOSECACADEMY</p>
        <h1>Résultat de laboratoire vérifié</h1>
        <p className="heroText">{silIdsScenario.title} · scénario {proof.scenario_version}</p>
      </header>
      <section className="labInstructions">
        <h2>Réussite enregistrée le {date}</h2>
        <p>Le serveur a validé le choix d’un seuil et les quatre mesures de la matrice de confusion.</p>
        <p>Cette page confirme le résultat. L’identité du titulaire reste privée.</p>
        <p><code>{proof.proof_id}</code></p>
        <Link className="secondaryButton" href="/labs/11">Voir l’exercice</Link>
      </section>
    </main>
  );
}
