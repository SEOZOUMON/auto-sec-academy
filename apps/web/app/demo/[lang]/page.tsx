import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const copy = {
  fr: {
    title: "Valider un ECU automobile",
    intro: "Suis une équipe de validation autour d’un ECU fictif. Analyse ses traces, évalue les alertes et justifie tes décisions avec des preuves.",
    start: "Démarrer le TP CAN sans compte",
    stepsTitle: "Parcours proposé",
    steps: [
      { lab: 10, title: "Mesurer la périodicité CAN", work: "Décode un signal avec un DBC et présente l’écart dans un rapport." },
      { lab: 11, title: "Valider un détecteur en SIL", work: "Compare les seuils et rédige un verdict à partir d’une matrice de confusion." },
      { lab: 6, title: "Évaluer les risques d’une passerelle", work: "Justifie la priorité des risques et les mesures de protection." },
      { lab: 9, title: "Examiner une mise à jour OTA", work: "Analyse les résultats de vérification avant de décider si une version est acceptable." },
    ],
    sampleTitle: "Exemple de conclusion de rapport",
    sample: "Exigence de la capture d’exemple de 50 ± 5 ms. Intervalle mesuré de 71 ms. Verdict hors tolérance. Une capture complémentaire est nécessaire pour déterminer la cause.",
    alternate: "English",
    note: "",
  },
  en: {
    title: "Validate an automotive ECU",
    intro: "Follow a validation team working on a fictional ECU. Analyze its traces, evaluate alerts and document your decisions with evidence.",
    start: "Start the CAN lab as a guest",
    stepsTitle: "Suggested learning path",
    steps: [
      { lab: 10, title: "Measure CAN timing", work: "Decode a signal with a DBC and document the timing deviation." },
      { lab: 11, title: "Validate an anomaly detector in SIL", work: "Compare thresholds and use a confusion matrix to support your verdict." },
      { lab: 6, title: "Assess gateway risks", work: "Prioritize risks and explain your choice of mitigations." },
      { lab: 9, title: "Review an OTA update", work: "Interpret verification results and decide whether to accept a release." },
    ],
    sampleTitle: "Sample report conclusion",
    sample: "The timing requirement for this example trace is 50 ± 5 ms. The measured interval was 71 ms, outside the allowed range. A second trace is needed to establish the cause.",
    alternate: "Français",
    note: "The lab workspaces are currently available in French.",
  },
};

type Language = keyof typeof copy;
type DemoProps = { params: Promise<{ lang: string }> };

async function getLanguage(params: DemoProps["params"]): Promise<Language> {
  const { lang } = await params;
  if (lang !== "fr" && lang !== "en") notFound();
  return lang;
}

export function generateStaticParams() {
  return [{ lang: "fr" }, { lang: "en" }];
}

export async function generateMetadata({ params }: DemoProps): Promise<Metadata> {
  const language = await getLanguage(params);
  return {
    title: `${copy[language].title} · AutoSecAcademy`,
    description: copy[language].intro,
  };
}

export default async function DemoPage({ params }: DemoProps) {
  const language = await getLanguage(params);
  const alternate = language === "fr" ? "en" : "fr";
  const content = copy[language];
  return (
    <main className="container" lang={language}>
      <header className="pageHeader">
        <Link className="backLink" href={`/demo/${alternate}`} hrefLang={alternate} lang={alternate}>{content.alternate}</Link>
        <h1>{content.title}</h1>
        <p className="heroText">{content.intro}</p>
        <Link className="primaryButton" href="/labs/10">{content.start}</Link>
        {content.note && <p>{content.note}</p>}
      </header>
      <section aria-labelledby="learning-path">
        <h2 id="learning-path">{content.stepsTitle}</h2>
        <div className="labGrid">
          {content.steps.map(({ lab, title, work }) => (
            <article className="labCard" key={lab}>
              <h3><Link href={`/labs/${lab}`}>{title}</Link></h3>
              <p>{work}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="labInstructions">
        <h2>{content.sampleTitle}</h2>
        <p>{content.sample}</p>
      </section>
    </main>
  );
}
