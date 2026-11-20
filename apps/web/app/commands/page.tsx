"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { commands } from "../../data/commands";

type RawRecord = Record<string, unknown>;

function str(obj: RawRecord, keys: string[]): string {
  for (const k of keys) {
    if (typeof obj[k] === "string" && (obj[k] as string).trim()) {
      return (obj[k] as string).trim();
    }
  }
  return "";
}

function extractBreakdown(obj: RawRecord): Array<{ flag: string; desc: string }> {
  const candidateKeys = ["breakdown", "args", "arguments", "tokens", "parts", "options", "params"];
  for (const k of candidateKeys) {
    const val = obj[k];
    if (Array.isArray(val)) {
      return val
        .map((entry) => {
          if (typeof entry === "string") {
            const [left, ...rest] = entry.split(":");
            return { flag: left.trim(), desc: rest.join(":").trim() };
          }
          if (entry && typeof entry === "object") {
            const rec = entry as RawRecord;
            const flag = str(rec, ["flag", "arg", "argument", "token", "part", "name", "key", "code", "label"]);
            const desc = str(rec, [
              "meaning",
              "detail",
              "details",
              "description",
              "desc",
              "explanation",
              "role",
              "text",
              "value",
            ]);
            return { flag, desc };
          }
          return { flag: "", desc: "" };
        })
        .filter((item) => item.flag || item.desc);
    }
    if (val && typeof val === "object") {
      return Object.entries(val as Record<string, unknown>)
        .filter(([, v]) => typeof v === "string")
        .map(([flag, desc]) => ({ flag, desc: String(desc) }));
    }
  }
  return [];
}

function resolveDocUrl(obj: RawRecord, title: string, category: string): string {
  const direct = str(obj, [
    "docUrl",
    "docsUrl",
    "docs",
    "doc",
    "officialUrl",
    "referenceUrl",
    "reference",
    "moreUrl",
    "externalUrl",
    "link",
    "href",
    "url",
  ]);
  if (direct) return direct;

  const key = `${title} ${category}`.toLowerCase();
  if (key.includes("vcan") || key.includes("candump") || key.includes("cansniffer") || key.includes("cansend") || key.includes("canplayer") || key.includes("cangen") || key.includes("canbusload") || key.includes("isotp")) {
    return "https://github.com/linux-can/can-utils";
  }
  if (key.includes("caringcaribou")) return "https://github.com/CaringCaribou/caringcaribou";
  if (key.includes("python-can")) return "https://python-can.readthedocs.io/en/stable/";
  if (key.includes("scapy")) return "https://scapy.readthedocs.io/en/latest/layers/automotive.html";
  if (key.includes("binwalk")) return "https://github.com/ReFirmLabs/binwalk";
  if (key.includes("strings") || key.includes("objdump")) return "https://sourceware.org/binutils/docs/binutils/";
  if (key.includes("openocd")) return "https://openocd.org/doc/html/";
  if (key.includes("gdb")) return "https://sourceware.org/gdb/documentation/";
  if (key.includes("ghidra")) return "https://ghidra-sre.org/";
  if (key.includes("icsim")) return "https://github.com/zombieCraig/ICSim";
  if (key.includes("openssl")) return "https://docs.openssl.org/master/man1/";
  return "https://docs.kernel.org/networking/can.html";
}

export default function CommandsPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Toutes");
  const [selectedLevel, setSelectedLevel] = useState("Toutes");
  const [openId, setOpenId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const items = commands as unknown as RawRecord[];

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((c) => str(c, ["category"])).filter(Boolean)));
    return ["Toutes", ...unique];
  }, [items]);

  const levels = useMemo(() => {
    const unique = Array.from(
      new Set(items.map((c) => str(c, ["level", "actionLevel"])).filter(Boolean))
    );
    return ["Toutes", ...unique];
  }, [items]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((cmd) => {
      const cat = str(cmd, ["category"]);
      const lvl = str(cmd, ["level", "actionLevel"]);
      const title = str(cmd, ["name", "command", "title"]);
      const summary = str(cmd, ["summary", "description"]);
      const syntax = str(cmd, ["syntax"]);

      const matchCat = selectedCategory === "Toutes" || cat === selectedCategory;
      const matchLvl = selectedLevel === "Toutes" || lvl === selectedLevel;
      if (!matchCat || !matchLvl) return false;
      if (!q) return true;

      return (
        title.toLowerCase().includes(q) ||
        summary.toLowerCase().includes(q) ||
        syntax.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    });
  }, [items, query, selectedCategory, selectedLevel]);

  function copySnippet(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
  }

  function resetFilters() {
    setQuery("");
    setSelectedCategory("Toutes");
    setSelectedLevel("Toutes");
  }

  return (
    <main style={{ maxWidth: "1080px", margin: "0 auto", padding: "2rem 1.25rem 4rem" }}>
      <Link className="backLink" href="/">
        ← Retour à la roadmap
      </Link>

      <header style={{ marginTop: "0.75rem", marginBottom: "1.4rem" }}>
        <p className="eyebrow" style={{ margin: 0 }}>
          ENCYCLOPÉDIE TECHNIQUE · 5 DOMAINES
        </p>
        <h1 style={{ margin: "0.3rem 0 0.45rem 0", fontSize: "2rem", color: "#f8fafc" }}>
          Boîte à outils AutoSec
        </h1>
        <p style={{ margin: "0 0 0.85rem 0", color: "#94a3b8", maxWidth: "740px", lineHeight: 1.5 }}>
          Commandes, scripts et outils pour observer, diagnostiquer, rétro-ingénierer et valider des systèmes automobiles dans un environnement autorisé.
        </p>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.65rem",
            padding: "0.42rem 0.85rem",
            borderRadius: "8px",
            background: "#0d1b2a",
            border: "1px solid rgba(148, 163, 184, 0.2)",
            fontSize: "0.84rem",
          }}
        >
          <strong style={{ color: "#34d399" }}>{items.length} fiches techniques</strong>
          <span style={{ color: "#94a3b8" }}>CAN · UDS · Python · Firmware · SIL/HIL</span>
        </div>
      </header>

      {/* Barre de recherche et filtres */}
      <section
        style={{
          background: "#0d1b2a",
          border: "1px solid rgba(148, 163, 184, 0.18)",
          borderRadius: "12px",
          padding: "1rem",
          marginBottom: "1.15rem",
          display: "grid",
          gap: "0.8rem",
        }}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher : UDS, JTAG, CAN-FD, vcan0, Ghidra..."
          style={{
            width: "100%",
            padding: "0.7rem 0.95rem",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.28)",
            background: "#13263a",
            color: "#f8fafc",
            fontSize: "0.94rem",
          }}
        />

        <div>
          <div style={filterHeadingStyle}>CATÉGORIE</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.42rem" }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={pillStyle(selectedCategory === cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={filterHeadingStyle}>NIVEAU D’ACTION</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.42rem" }}>
            {levels.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                style={pillStyle(selectedLevel === lvl)}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.7rem",
          fontSize: "0.85rem",
          color: "#94a3b8",
        }}
      >
        <span>
          {filteredCommands.length} commande{filteredCommands.length > 1 ? "s" : ""} affichée
          {filteredCommands.length > 1 ? "s" : ""}
        </span>
        {(query || selectedCategory !== "Toutes" || selectedLevel !== "Toutes") && (
          <button
            type="button"
            onClick={resetFilters}
            style={{
              background: "none",
              border: "none",
              color: "#38bdf8",
              cursor: "pointer",
              fontSize: "0.84rem",
              fontWeight: 600,
            }}
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* Liste verticale empilée compacte */}
      <section style={{ display: "grid", gridTemplateColumns: "1fr", gap: "0.48rem" }}>
        {filteredCommands.map((cmd, index) => {
          const id = str(cmd, ["id"]) || "cmd-" + index;
          const title = str(cmd, ["name", "command", "title"]);
          const category = str(cmd, ["category"]);
          const level = str(cmd, ["level", "actionLevel"]);
          const summary = str(cmd, ["summary", "description"]);
          const syntax = str(cmd, ["syntax"]);
          const example = str(cmd, ["example", "sample", "commandExample"]);
          const breakdown = extractBreakdown(cmd);
          const output = str(cmd, ["output", "terminalOutput", "sampleOutput", "expectedOutput"]);
          const warning = str(cmd, ["warning", "caution", "tip", "vigilance", "safetyNote"]);

          const docHref = resolveDocUrl(cmd, title, category);
          const labRaw = str(cmd, ["labSlug", "labId", "labHref", "labUrl", "lab"]);
          const courseRaw = str(cmd, ["courseSlug", "courseId", "courseHref", "courseUrl", "course"]);
          const labHref = labRaw ? (labRaw.startsWith("/") ? labRaw : "/labs/" + labRaw) : "";
          const courseHref = courseRaw
            ? courseRaw.startsWith("/")
              ? courseRaw
              : "/courses/" + courseRaw
            : "";

          const isOpen = openId === id;

          return (
            <article
              key={id}
              style={{
                background: "#0d1b2a",
                border: isOpen
                  ? "1px solid rgba(52, 211, 153, 0.5)"
                  : "1px solid rgba(148, 163, 184, 0.16)",
                borderRadius: "9px",
                overflow: "hidden",
              }}
            >
              {/* Ligne empilée compacte : commande + bouton En savoir plus */}
              <div
                onClick={() => setOpenId(isOpen ? null : id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setOpenId(isOpen ? null : id);
                  }
                }}
                style={{
                  padding: "0.68rem 1rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  cursor: "pointer",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    minWidth: 0,
                    flex: 1,
                    overflow: "hidden",
                  }}
                >
                  <code
                    style={{
                      fontFamily: "monospace",
                      fontSize: "0.92rem",
                      fontWeight: 800,
                      color: "#34d399",
                      background: "#112233",
                      border: "1px solid rgba(52, 211, 153, 0.28)",
                      padding: "0.2rem 0.56rem",
                      borderRadius: "6px",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }}
                  >
                    {title}
                  </code>

                  {category && <span style={domainTagStyle}>{category}</span>}
                  {level && <span style={levelTagStyle}>{level}</span>}

                  {!isOpen && summary && (
                    <span
                      style={{
                        color: "#94a3b8",
                        fontSize: "0.84rem",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        minWidth: 0,
                      }}
                    >
                      {summary}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenId(isOpen ? null : id);
                  }}
                  style={{
                    padding: "0.38rem 0.78rem",
                    borderRadius: "7px",
                    border: "1px solid rgba(52, 211, 153, 0.4)",
                    background: isOpen ? "rgba(52, 211, 153, 0.14)" : "#13263a",
                    color: "#34d399",
                    fontSize: "0.81rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  {isOpen ? "Réduire ▴" : "En savoir plus ▾"}
                </button>
              </div>

              {/* Détails affichés au clic sur "En savoir plus" */}
              {isOpen && (
                <div
                  style={{
                    padding: "0.95rem 1.1rem 1.15rem",
                    borderTop: "1px solid rgba(148, 163, 184, 0.14)",
                    background: "rgba(9, 19, 29, 0.55)",
                    display: "grid",
                    gap: "0.9rem",
                  }}
                >
                  {summary && (
                    <p style={{ margin: 0, color: "#cbd5e1", fontSize: "0.9rem", lineHeight: 1.5 }}>
                      {summary}
                    </p>
                  )}

                  {/* Syntaxe + Exemple */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                      gap: "0.75rem",
                    }}
                  >
                    {syntax && (
                      <div style={codeBoxStyle}>
                        <div style={codeHeaderStyle}>
                          <span>SYNTAXE</span>
                          <button
                            type="button"
                            onClick={() => copySnippet(id + "-syn", syntax)}
                            style={copyBtnStyle}
                          >
                            {copiedKey === id + "-syn" ? "Copié ✓" : "Copier"}
                          </button>
                        </div>
                        <code style={{ color: "#f8fafc", fontSize: "0.85rem", wordBreak: "break-all" }}>
                          {syntax}
                        </code>
                      </div>
                    )}

                    {example && (
                      <div style={codeBoxStyle}>
                        <div style={codeHeaderStyle}>
                          <span>EXEMPLE PRÊT À L’EMPLOI</span>
                          <button
                            type="button"
                            onClick={() => copySnippet(id + "-ex", example)}
                            style={copyBtnStyle}
                          >
                            {copiedKey === id + "-ex" ? "Copié ✓" : "Copier"}
                          </button>
                        </div>
                        <code style={{ color: "#a3e635", fontSize: "0.85rem", wordBreak: "break-all" }}>
                          {example}
                        </code>
                      </div>
                    )}
                  </div>

                  {/* Décomposition des arguments */}
                  {breakdown.length > 0 && (
                    <div>
                      <div style={subLabelStyle}>Décomposition argument par argument</div>
                      <div style={{ display: "grid", gap: "0.38rem" }}>
                        {breakdown.map((b, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: "flex",
                              gap: "0.65rem",
                              alignItems: "baseline",
                              fontSize: "0.84rem",
                              padding: "0.36rem 0.62rem",
                              borderRadius: "6px",
                              background: "rgba(19, 38, 58, 0.55)",
                            }}
                          >
                            <code style={{ color: "#38bdf8", fontWeight: 700, whiteSpace: "nowrap" }}>
                              {b.flag}
                            </code>
                            <span style={{ color: "#cbd5e1" }}>{b.desc}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sortie terminal */}
                  {output && (
                    <div style={codeBoxStyle}>
                      <div style={codeHeaderStyle}>
                        <span>SORTIE TERMINAL INDICATIVE</span>
                        <button
                          type="button"
                          onClick={() => copySnippet(id + "-out", output)}
                          style={copyBtnStyle}
                        >
                          {copiedKey === id + "-out" ? "Copié ✓" : "Copier"}
                        </button>
                      </div>
                      <pre
                        style={{
                          margin: 0,
                          color: "#94a3b8",
                          fontSize: "0.81rem",
                          whiteSpace: "pre-wrap",
                          fontFamily: "monospace",
                        }}
                      >
                        {output}
                      </pre>
                    </div>
                  )}

                  {/* Point de vigilance */}
                  {warning && (
                    <div
                      style={{
                        padding: "0.62rem 0.85rem",
                        borderRadius: "8px",
                        background: "rgba(251, 191, 36, 0.08)",
                        border: "1px solid rgba(251, 191, 36, 0.3)",
                        color: "#fde68a",
                        fontSize: "0.83rem",
                        lineHeight: 1.45,
                      }}
                    >
                      <strong>Point de vigilance terrain :</strong> {warning}
                    </div>
                  )}

                  {/* Lien "En savoir plus ↗" avec petite flèche + liens Lab & Cours */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.6rem",
                      alignItems: "center",
                      paddingTop: "0.25rem",
                    }}
                  >
                    <a
                      href={docHref}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        padding: "0.48rem 0.92rem",
                        borderRadius: "7px",
                        background: "#84cc16",
                        color: "#09131d",
                        fontWeight: 700,
                        fontSize: "0.84rem",
                        textDecoration: "none",
                      }}
                    >
                      <span>En savoir plus</span>
                      <span aria-hidden="true" style={{ fontSize: "0.95rem", lineHeight: 1 }}>
                        ↗
                      </span>
                    </a>

                    {labHref && (
                      <Link href={labHref} style={secondaryActionLinkStyle}>
                        Tester dans le Lab →
                      </Link>
                    )}

                    {courseHref && (
                      <Link href={courseHref} style={secondaryActionLinkStyle}>
                        Voir le cours associé →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}

const filterHeadingStyle: React.CSSProperties = {
  fontSize: "0.72rem",
  fontWeight: 700,
  letterSpacing: "0.08em",
  color: "#64748b",
  marginBottom: "0.38rem",
};

function pillStyle(active: boolean): React.CSSProperties {
  return {
    padding: "0.36rem 0.76rem",
    borderRadius: "999px",
    border: active ? "1px solid #34d399" : "1px solid rgba(148, 163, 184, 0.24)",
    background: active ? "rgba(52, 211, 153, 0.14)" : "#13263a",
    color: active ? "#34d399" : "#cbd5e1",
    fontSize: "0.79rem",
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
  };
}

const domainTagStyle: React.CSSProperties = {
  fontSize: "0.73rem",
  padding: "0.16rem 0.52rem",
  borderRadius: "999px",
  background: "rgba(56, 189, 248, 0.12)",
  color: "#38bdf8",
  fontWeight: 600,
  whiteSpace: "nowrap",
  flexShrink: 0,
};

const levelTagStyle: React.CSSProperties = {
  fontSize: "0.73rem",
  padding: "0.16rem 0.52rem",
  borderRadius: "999px",
  background: "rgba(148, 163, 184, 0.14)",
  color: "#cbd5e1",
  fontWeight: 600,
  whiteSpace: "nowrap",
  flexShrink: 0,
};

const codeBoxStyle: React.CSSProperties = {
  background: "#09131d",
  border: "1px solid rgba(148, 163, 184, 0.18)",
  borderRadius: "8px",
  padding: "0.68rem 0.85rem",
};

const codeHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  fontSize: "0.69rem",
  fontWeight: 700,
  letterSpacing: "0.06em",
  color: "#64748b",
  marginBottom: "0.38rem",
};

const copyBtnStyle: React.CSSProperties = {
  padding: "0.18rem 0.52rem",
  borderRadius: "5px",
  border: "1px solid rgba(148, 163, 184, 0.25)",
  background: "#13263a",
  color: "#e2e8f0",
  fontSize: "0.71rem",
  cursor: "pointer",
};

const subLabelStyle: React.CSSProperties = {
  fontSize: "0.79rem",
  fontWeight: 700,
  color: "#94a3b8",
  marginBottom: "0.42rem",
};

const secondaryActionLinkStyle: React.CSSProperties = {
  padding: "0.44rem 0.82rem",
  borderRadius: "7px",
  border: "1px solid rgba(148, 163, 184, 0.26)",
  background: "#13263a",
  color: "#e2e8f0",
  fontSize: "0.81rem",
  fontWeight: 600,
  textDecoration: "none",
};
