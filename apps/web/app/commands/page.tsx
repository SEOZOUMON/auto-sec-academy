"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  commands,
  commandCategories,
  commandRisks,
  type CommandDefinition,
} from "../../data/commands";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return <button className="copyButton" onClick={copy} type="button">{copied ? "Copié !" : "Copier"}</button>;
}

function CodeBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="commandCodeBlock">
      <div className="commandCodeHeader"><span>{label}</span><CopyButton value={value} /></div>
      <code>{value}</code>
    </div>
  );
}

function CommandCard({ command }: { command: CommandDefinition }) {
  return (
    <article className="commandCard commandCardRich">
      <div className="commandHeading">
        <div>
          <p className="level">{command.category}</p>
          <h2>{command.name}</h2>
        </div>
        <span className="riskBadge">{command.risk_level}</span>
      </div>
      <p>{command.description}</p>
      <CodeBlock label="Syntaxe" value={command.syntax} />
      <CodeBlock label="Exemple prêt à l’emploi" value={command.usage_example} />
      <details className="commandDetails richDetails">
        <summary>Je veux en savoir plus & Décomposition</summary>
        <div className="commandDeepDive">
          <h3>Décomposition argument par argument</h3>
          <div className="argumentList">
            {command.arguments.map((argument) => (
              <div className="argumentItem" key={argument.token}>
                <code>{argument.token}</code>
                <span>{argument.explanation}</span>
              </div>
            ))}
          </div>
          <h3>Sortie terminal indicative</h3>
          <CodeBlock label="Console" value={command.sample_output} />
          <div className="pitfallBox">
            <strong>Point de vigilance terrain</strong>
            <p>{command.pitfall}</p>
          </div>
        </div>
      </details>
      <div className="commandLinks">
        <a href={command.official_url} rel="noreferrer" target="_blank">Documentation officielle ↗</a>
        {command.related_lab_id && <Link href={`/labs/${command.related_lab_id}`}>Tester dans le Lab</Link>}
        {command.related_module_id && <Link href={`/modules/${command.related_module_id}`}>Voir le cours associé</Link>}
      </div>
    </article>
  );
}

export default function CommandsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof commandCategories)[number]>("Toutes");
  const [risk, setRisk] = useState<(typeof commandRisks)[number]>("Toutes");
  const query = search.trim().toLowerCase();
  const filteredCommands = useMemo(
    () => commands.filter((command) => {
      const searchable = [
        command.name,
        command.category,
        command.risk_level,
        command.description,
        command.syntax,
        command.usage_example,
        command.arguments.map((item) => `${item.token} ${item.explanation}`).join(" "),
      ].join(" ").toLowerCase();
      return (category === "Toutes" || command.category === category)
        && (risk === "Toutes" || command.risk_level === risk)
        && (!query || searchable.includes(query));
    }),
    [category, query, risk],
  );

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour à la roadmap</Link>
      <header className="pageHeader commandsHero">
        <p className="eyebrow">ENCYCLOPÉDIE TECHNIQUE · 5 DOMAINES</p>
        <h1>Boîte à outils AutoSec</h1>
        <p className="heroText">
          Commandes, scripts et outils pour observer, diagnostiquer, rétro-ingénierer
          et valider des systèmes automobiles dans un environnement autorisé.
        </p>
        <div className="commandsSummary">
          <strong>{commands.length} fiches techniques</strong>
          <span>CAN · UDS · Python · Firmware · SIL/HIL</span>
        </div>
      </header>

      <section className="commandToolbar commandToolbarRich">
        <input
          aria-label="Rechercher dans l’encyclopédie"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher : UDS, JTAG, CAN-FD, vcan0, Ghidra..."
          value={search}
        />
        <div>
          <p className="filterLabel">Catégorie</p>
          <div className="categoryFilters">
            {commandCategories.map((item) => (
              <button className={category === item ? "filterActive" : "filterButton"} key={item} onClick={() => setCategory(item)} type="button">
                {item}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="filterLabel">Niveau d’action</p>
          <div className="categoryFilters">
            {commandRisks.map((item) => (
              <button className={risk === item ? "filterActive" : "filterButton"} key={item} onClick={() => setRisk(item)} type="button">
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="commandsResultBar">
        <span>{filteredCommands.length} commande{filteredCommands.length > 1 ? "s" : ""} affichée{filteredCommands.length > 1 ? "s" : ""}</span>
        {(search || category !== "Toutes" || risk !== "Toutes") && (
          <button className="clearFilters" onClick={() => { setSearch(""); setCategory("Toutes"); setRisk("Toutes"); }} type="button">
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {filteredCommands.length === 0 && <p className="feedback">Aucune commande ne correspond à ta recherche.</p>}
      <section className="commandGrid commandGridRich">
        {filteredCommands.map((command) => <CommandCard command={command} key={command.id} />)}
      </section>
    </main>
  );
}
