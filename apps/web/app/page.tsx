const learningPath = [
  {
    level: "Niveau 1",
    title: "Fondamentaux des systèmes embarqués",
    description: "Comprendre les composants, les ECU et les réseaux d’un véhicule.",
    status: "Disponible",
  },
  {
    level: "Niveau 2",
    title: "Introduction au protocole CAN",
    description: "Découvrir les trames, identifiants et échanges sur un bus CAN.",
    status: "Bientôt disponible",
  },
  {
    level: "Niveau 3",
    title: "Analyse défensive et diagnostic",
    description: "Se préparer aux laboratoires de diagnostic et de détection.",
    status: "Bientôt disponible",
  },
];

export default function Home() {
  return (
    <main className="container">
      <header className="hero">
        <p className="eyebrow">AUTOSEC ACADEMY</p>
        <h1>Apprendre la cybersécurité automobile, étape par étape.</h1>
        <p className="heroText">
          Une plateforme francophone pour progresser des fondamentaux aux
          systèmes embarqués avancés.
        </p>
        <button className="primaryButton">Commencer le parcours</button>
      </header>

      <section className="section">
        <div className="sectionHeading">
          <div>
            <p className="eyebrow">ROADMAP</p>
            <h2>Ton parcours d’apprentissage</h2>
          </div>
          <span className="progress">0% commencé</span>
        </div>

        <div className="path">
          {learningPath.map((item, index) => (
            <article className="card" key={item.title}>
              <span className="number">{index + 1}</span>
              <div>
                <p className="level">{item.level}</p>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className={index === 0 ? "available" : "locked"}>
                  {item.status}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
