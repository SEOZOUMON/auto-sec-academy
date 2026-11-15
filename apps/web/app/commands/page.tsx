"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Command = {
  id: number;
  name: string;
  category: string;
  syntax: string;
  description: string;
  usage_example: string;
  risk_level: string;
  official_url: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function CommandsPage() {
  const [commands, setCommands] = useState<Command[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Toutes");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${apiUrl}/api/v1/commands`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Impossible de charger l’encyclopédie.");
        }
        return response.json() as Promise<Command[]>;
      })
      .then(setCommands)
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ["Toutes", ...new Set(commands.map((command) => command.category))],
    [commands],
  );
  const filteredCommands = commands.filter((command) => {
    const matchesCategory =
      category === "Toutes" || command.category === category;
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      command.name.toLowerCase().includes(query) ||
      command.description.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour au parcours</Link>
      <header className="pageHeader">
        <p className="eyebrow">BOÎTE À OUTILS</p>
        <h1>Encyclopédie CAN</h1>
        <p className="heroText">
          Retrouve les commandes essentielles pour observer et simuler un bus
          CAN dans un environnement de formation isolé.
        </p>
      </header>

      <section className="commandToolbar">
        <input
          aria-label="Rechercher une commande"
          placeholder="Rechercher une commande..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="categoryFilters">
          {categories.map((item) => (
            <button
              className={category === item ? "filterActive" : "filterButton"}
              key={item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {loading && <p className="feedback">Chargement des commandes...</p>}
      {error && <p className="feedback error">{error}</p>}
      {!loading && !error && filteredCommands.length === 0 && (
        <p className="feedback">Aucune commande ne correspond à ta recherche.</p>
      )}

      <section className="commandGrid">
        {filteredCommands.map((command) => (
          <article className="commandCard" key={command.id}>
            <div className="commandHeading">
              <div>
                <p className="level">{command.category}</p>
                <h2>{command.name}</h2>
              </div>
              <span className="riskBadge">{command.risk_level}</span>
            </div>
            <p>{command.description}</p>
            <div className="codeBlock">
              <span>Syntaxe</span>
              <code>{command.syntax}</code>
            </div>
            <div className="codeBlock">
              <span>Exemple simulé</span>
              <code>{command.usage_example}</code>
            </div>
            <a
              className="documentationLink"
              href={command.official_url}
              target="_blank"
              rel="noreferrer"
            >
              En savoir plus ↗
            </a>
            <details className="commandDetails">
              <summary>Voir l’explication pédagogique</summary>
              <p>
                Cette commande s’utilise uniquement dans un environnement
                virtuel ou un banc explicitement autorisé. Commence par
                observer, documente tes hypothèses, puis vérifie ton résultat
                dans le laboratoire correspondant.
              </p>
              <a href={command.official_url} target="_blank" rel="noreferrer">
                Lire la documentation officielle
              </a>
            </details>
          </article>
        ))}
      </section>
    </main>
  );
}
