"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { commands } from "../../data/commands";
import { captureDbc, practiceCaptureLog } from "../../data/canCapture";
import { diagnosticLog } from "../../data/diagnosticTrace";
import { linPracticeCsv } from "../../data/linSchedule";
import { flexRayCsv } from "../../data/flexRayTrace";
import { ethernetPcapDownload } from "../../data/ethernetCapture";
import { doipTraceText } from "../../data/doipTrace";
import { gatewayJournal } from "../../data/gatewayPolicy";
import { taraWorksheet } from "../../data/taraEvidence";
import { uneceEvidenceTemplate } from "../../data/uneceEvidence";
import { incidentWorksheet } from "../../data/incidentCsms";
import { interfaceWorksheet } from "../../data/interfaceAgreement";
import { linuxTriageReport } from "../../data/linuxTriage";
import { socketcanLog } from "../../data/socketcanAudit";
import { canAnomalyWorksheet } from "../../data/canAnomalies";
import { interfaceReviewWorksheet } from "../../data/interfaceReview";
import { firmwareReviewWorksheet, firmwareSample, firmwareSampleName } from "../../data/firmwareReview";
import { bootReviewWorksheet } from "../../data/bootReview";
import { secocReviewWorksheet } from "../../data/secocReview";
import { idsReviewCsv } from "../../data/idsReview";
import { silValidationWorksheet } from "../../data/silValidationWorksheet";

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

      <section className="labInstructions" id="dossier-validation-sil" style={{ scrollMarginTop: 88 }} aria-labelledby="dossier-validation-sil-title">
        <h2 id="dossier-validation-sil-title">Préparer le dossier de validation SIL et Desk-HIL</h2>
        <p>Joins le rapport obtenu au TP 11 à la fiche. Renseigne ensuite le protocole qui permettrait de mesurer le délai sur la cible physique.</p>
        <p><a download="autosec-dossier-validation-sil-hil.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(silValidationWorksheet)}`}>Télécharger la fiche de validation</a></p>
        <p><Link href="/labs/11">Réaliser le TP 11</Link> · <Link href="/modules/n5-validation#n5-val-l3">Revoir la méthode de validation</Link></p>
      </section>

      <section className="labInstructions" id="mesures-ids" style={{ scrollMarginTop: 88 }} aria-labelledby="mesures-ids-title">
        <h2 id="mesures-ids-title">Recalculer les mesures d’un IDS</h2>
        <p>Le CSV contient les étiquettes de référence et les délais en millisecondes. Une cellule vide indique une fenêtre de 100 ms sans alerte. Les seuils A et B sont évalués sur les mêmes fenêtres.</p>
        <p><a download="autosec-mesures-ids.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(idsReviewCsv)}`}>Télécharger le relevé au format CSV</a></p>
        <p><Link href="/labs/29">Ouvrir le TP de comparaison des seuils</Link></p>
      </section>

      <section className="labInstructions" id="journaux-secoc" style={{ scrollMarginTop: 88 }} aria-labelledby="journaux-secoc-title">
        <h2 id="journaux-secoc-title">Lire les journaux de réception SecOC</h2>
        <p>Relie chaque résultat de validation à la réception concernée et cherche la preuve applicative portant la même référence.</p>
        <p><a download="autosec-journaux-secoc.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(secocReviewWorksheet)}`}>Télécharger les journaux et la fiche de revue</a></p>
        <p><Link href="/labs/28">Ouvrir le TP de réception SecOC</Link></p>
      </section>

      <section className="labInstructions" id="journaux-demarrage" style={{ scrollMarginTop: 88 }} aria-labelledby="journaux-demarrage-title">
        <h2 id="journaux-demarrage-title">Lire les journaux de démarrage sécurisé</h2>
        <p>Pour chaque essai, relève le résultat de signature, le compteur et le seuil, puis cite la ligne qui établit l’issue du démarrage.</p>
        <p><a download="autosec-journaux-demarrage.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(bootReviewWorksheet)}`}>Télécharger les quatre journaux et la fiche de revue</a></p>
        <p><Link href="/labs/27">Ouvrir le TP de démarrage sécurisé</Link></p>
      </section>

      <section className="labInstructions" id="revue-firmware-ecu" style={{ scrollMarginTop: 88 }} aria-labelledby="revue-firmware-ecu-title">
        <h2 id="revue-firmware-ecu-title">Vérifier un dossier de livraison de firmware</h2>
        <p>Le fichier d’exercice contient du texte. Vérifie sa taille en octets et son empreinte, puis compare les deux valeurs au dossier.</p>
        <p><a download={firmwareSampleName} href={`data:application/octet-stream,${encodeURIComponent(firmwareSample)}`}>Télécharger le fichier binaire d’exercice</a></p>
        <p><a download="autosec-revue-firmware-ecu.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(firmwareReviewWorksheet)}`}>Télécharger le dossier et la fiche de revue</a></p>
        <p>Dans Git Bash, depuis le dossier des téléchargements.</p>
        <pre><code>{`sha256sum "${firmwareSampleName}"
wc -c < "${firmwareSampleName}"`}</code></pre>
        <p><Link href="/labs/26">Ouvrir le TP de revue du firmware</Link></p>
      </section>

      <section className="labInstructions" id="revue-interfaces-ecu" style={{ scrollMarginTop: 88 }} aria-labelledby="revue-interfaces-ecu-title">
        <h2 id="revue-interfaces-ecu-title">Revoir les droits de maintenance d’un calculateur</h2>
        <p>Consigne l’interface, l’état du calculateur, le comportement attendu et le résultat mesuré. Cite les éléments qui justifient ton verdict.</p>
        <p><a download="autosec-revue-interfaces-ecu.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(interfaceReviewWorksheet)}`}>Télécharger les quatre rapports et la fiche de revue</a></p>
        <p><Link href="/labs/25">Ouvrir le TP de revue des interfaces</Link></p>
      </section>

      <section className="labInstructions" id="analyse-anomalies-can" style={{ scrollMarginTop: 88 }} aria-labelledby="analyse-anomalies-can-title">
        <h2 id="analyse-anomalies-can-title">Documenter une anomalie CAN</h2>
        <p>Pour chaque extrait, consigne le point de mesure, la référence utilisée, l’écart et l’information qui permettrait de vérifier ton hypothèse.</p>
        <p><a download="autosec-triage-anomalies-can.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(canAnomalyWorksheet)}`}>Télécharger les relevés et la fiche de triage</a></p>
        <p><Link href="/labs/24">Ouvrir le TP de triage CAN</Link></p>
      </section>

      <section className="labInstructions" id="lecture-socketcan" style={{ scrollMarginTop: 88 }} aria-labelledby="lecture-socketcan-title">
        <h2 id="lecture-socketcan-title">Lire et contrôler un relevé SocketCAN</h2>
        <p><a download="autosec-socketcan.log" href={`data:text/plain;charset=utf-8,${encodeURIComponent(socketcanLog)}`}>Télécharger les sept trames du scénario</a></p>
        <pre><code>cat autosec-socketcan.log</code></pre>
        <p>Lis le temps, l’interface et l’identifiant de chaque ligne. Les huit chiffres distinguent ici l’identifiant étendu. <code>#R</code> marque la trame distante.</p>
        <p>Sur un banc Linux disposant déjà de <code>vcan0</code> et de <code>can-utils</code>, <code>candump -L vcan0,351:C00007FF</code> affiche le trafic reçu qui correspond au filtre. La fenêtre du TP s’applique séparément au relevé synthétique.</p>
        <p><Link href="/labs/23">Vérifier chaque trame dans le TP</Link></p>
      </section>

      <section className="labInstructions" id="diagnostic-linux" style={{ scrollMarginTop: 88 }} aria-labelledby="diagnostic-linux-title">
        <h2 id="diagnostic-linux-title">Lire des relevés Linux hors ligne</h2>
        <p><a download="autosec-releves-linux.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(linuxTriageReport)}`}>Télécharger les trois pièces synthétiques</a></p>
        <p>Affiche le fichier depuis son dossier dans Git Bash.</p>
        <pre><code>cat autosec-releves-linux.txt</code></pre>
        <p>Sur un banc Linux disposant de l’interface concernée, <code>ip -details -statistics link show dev vcan0</code> permet de relever son état et ses compteurs. Sur un banc utilisant systemd, <code>journalctl --boot --unit autosec-monitor.service --output=short-monotonic --no-pager</code> affiche le journal du service du scénario s’il existe.</p>
        <p>Consigne l’interface, le démarrage, les horodatages, la fenêtre de capture et les filtres. <Link href="/labs/22">Appliquer la méthode dans le TP</Link></p>
      </section>

      <section className="labInstructions" id="accord-interface" style={{ scrollMarginTop: 88 }} aria-labelledby="accord-interface-title">
        <h2 id="accord-interface-title">Préparer une matrice d’accord d’interface</h2>
        <p><a download="autosec-accord-interface.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(interfaceWorksheet)}`}>Télécharger la matrice à compléter</a></p>
        <p>Ouvre la matrice dans VS Code. Pour chaque activité, précise qui livre la preuve, sa version, qui la reçoit et selon quel critère elle est acceptée.</p>
        <p><Link href="/labs/21">Consulter le dossier du TP</Link> · <Link href="#fiche-tara">Retrouver la fiche TARA de référence</Link></p>
      </section>

      <section className="labInstructions" id="compte-rendu-incident" style={{ scrollMarginTop: 88 }} aria-labelledby="compte-rendu-incident-title">
        <h2 id="compte-rendu-incident-title">Préparer un compte rendu d’incident</h2>
        <p><a download="autosec-compte-rendu-incident.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(incidentWorksheet)}`}>Télécharger le compte rendu à compléter</a></p>
        <p>Ouvre le modèle dans VS Code. Calcule les temps alignés, distingue les faits des hypothèses et rattache les critères de reprise aux essais qui les vérifient.</p>
        <p><Link href="/labs/20">Consulter le relevé du TP</Link> · <Link href="#revue-unece">Retrouver le tableau de revue R155 et R156</Link></p>
      </section>

      <section className="labInstructions" id="revue-unece" style={{ scrollMarginTop: 88 }} aria-labelledby="revue-unece-title">
        <h2 id="revue-unece-title">Préparer une revue de preuves R155 et R156</h2>
        <p><a download="autosec-revue-unece.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(uneceEvidenceTemplate)}`}>Télécharger le tableau de revue à compléter</a></p>
        <p>Ouvre le tableau dans VS Code. Pour chaque affirmation, consigne la version, le périmètre, la preuve et la limite du constat. Note ensuite le complément à demander.</p>
        <p><Link href="/labs/19">Consulter le dossier du TP</Link> · <Link href="#fiche-tara">Retrouver la fiche TARA de référence</Link></p>
      </section>

      <section className="labInstructions" id="fiche-tara" style={{ scrollMarginTop: 88 }} aria-labelledby="fiche-tara-title">
        <h2 id="fiche-tara-title">Construire une fiche TARA avec des preuves</h2>
        <p><a download="autosec-fiche-tara.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(taraWorksheet)}`}>Télécharger le modèle de fiche à compléter</a></p>
        <p>Ouvre la fiche dans VS Code. Rédige l’exigence, puis indique quelles lignes du journal la couvrent et ce qui reste à vérifier.</p>
        <p><Link href="#journal-passerelle">Télécharger le journal de la passerelle</Link> · <Link href="/labs/18">Revoir les observations dans le TP</Link></p>
      </section>

      <section className="labInstructions" id="journal-passerelle" style={{ scrollMarginTop: 88 }} aria-labelledby="journal-passerelle-title">
        <h2 id="journal-passerelle-title">Lire un journal de passerelle hors ligne</h2>
        <p><a download="autosec-passerelle.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(gatewayJournal)}`}>Télécharger le journal et le relevé de sortie</a></p>
        <p>Affiche le fichier depuis son dossier dans Git Bash.</p>
        <pre><code>cat autosec-passerelle.csv</code></pre>
        <p>Le fichier est séparé par des points-virgules. Repère l’identifiant et le temps, puis compare la décision dans <code>DECISION_JOURNAL</code> avec l’observation dans <code>VU_SORTIE</code>. La politique à appliquer figure dans le TP.</p>
        <p><Link href="/modules/n1-gateway-segmentation#n1-gw-1">Voir le cours sur les passerelles</Link> · <Link href="/labs/17">Ouvrir le TP</Link></p>
      </section>

      <section className="labInstructions" id="trace-doip" style={{ scrollMarginTop: 88 }} aria-labelledby="trace-doip-title">
        <h2 id="trace-doip-title">Lire un relevé DoIP hors ligne</h2>
        <p><a download="autosec-doip.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(doipTraceText)}`}>Télécharger les trois extraits en hexadécimal</a></p>
        <p>Dans Git Bash, depuis le dossier du fichier, affiche le relevé.</p>
        <pre><code>cat autosec-doip.txt</code></pre>
        <p>Après le séparateur <code>|</code>, isole les huit premiers octets. Lis le type et la longueur de charge. Compte les octets restants avant de qualifier la réponse. Les lignes sont des extraits texte d’un scénario synthétique.</p>
        <p><Link href="/modules/n1-diagnostic#n1-diag-4">Voir la leçon DoIP</Link> · <Link href="/labs/16">Ouvrir le TP</Link></p>
      </section>

      <section className="labInstructions" id="trace-ethernet" style={{ scrollMarginTop: 88 }} aria-labelledby="trace-ethernet-title">
        <h2 id="trace-ethernet-title">Lire les VLAN d’un PCAP dans Wireshark</h2>
        <p><a download="autosec-ethernet.pcap" href={ethernetPcapDownload()}>Télécharger la capture synthétique</a></p>
        <p>Ouvre le fichier dans Wireshark. Utilise la barre des filtres d’affichage et compare les panneaux Ethernet, 802.1Q, IPv4 et UDP.</p>
        <ul>
          <li><code>udp.dstport == 15020</code> sélectionne le flux « Journal de mesure » de ce scénario.</li>
          <li><code>vlan.id == 30</code> sélectionne les paquets qui portent ce VID dans la capture.</li>
          <li><code>!vlan</code> sélectionne les paquets du fichier sans couche VLAN décodée.</li>
        </ul>
        <p><a href="https://www.wireshark.org/docs/dfref/v/vlan.html" rel="noreferrer" target="_blank">Champs VLAN de Wireshark</a> · <Link href="/labs/15">Comparer les observations au plan dans le TP</Link></p>
      </section>

      <section className="labInstructions" id="trace-flexray" style={{ scrollMarginTop: 88 }} aria-labelledby="trace-flexray-title">
        <h2 id="trace-flexray-title">Comparer les canaux FlexRay hors ligne</h2>
        <p><a download="autosec-flexray.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(flexRayCsv)}`}>Télécharger le relevé synthétique au format CSV</a></p>
        <p>Ouvre un terminal Git Bash dans le dossier de téléchargement. Affiche uniquement les lignes où les canaux attendus et observés diffèrent.</p>
        <pre style={{ overflowX: "auto" }}><code>awk -F, 'NR &gt; 1 &amp;&amp; ($5 != $7 || $6 != $8)' autosec-flexray.csv</code></pre>
        <p><code>-F,</code> fixe la virgule comme séparateur. La commande ignore l’en-tête et compare les colonnes A et B avec leurs observations respectives. Les valeurs 1 et 0 indiquent la présence et l’absence.</p>
        <p><Link href="/modules/n1-lin-flexray-ethernet#n1-bus-2">Voir le cours FlexRay</Link> · <Link href="/labs/14">Ouvrir le TP</Link></p>
      </section>

      <section className="labInstructions" id="trace-lin" style={{ scrollMarginTop: 88 }} aria-labelledby="trace-lin-title">
        <h2 id="trace-lin-title">Lire un relevé LIN hors ligne</h2>
        <p><a download="autosec-lin.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(linPracticeCsv)}`}>Télécharger le relevé synthétique au format CSV</a></p>
        <p>Depuis le dossier de téléchargement, affiche les lignes dans Git Bash.</p>
        <pre><code>cat autosec-lin.csv</code></pre>
        <p>Les deux premières colonnes décrivent le calendrier. Les autres décrivent la capture. Un PID renseigné avec des données et un checksum vides indique que seul l’en-tête figure dans ce relevé.</p>
        <p><Link href="/modules/n1-lin-flexray-ethernet#n1-bus-1">Voir le cours LIN</Link> · <Link href="/labs/13">Ouvrir le TP</Link></p>
      </section>

      <section className="labInstructions" id="trace-diagnostic" style={{ scrollMarginTop: 88 }} aria-labelledby="trace-diagnostic-title">
        <h2 id="trace-diagnostic-title">Lire une trace de diagnostic hors ligne</h2>
        <p>Télécharge la trace synthétique, puis affiche-la depuis son dossier dans Git Bash.</p>
        <p><a download="autosec-isotp-uds.log" href={`data:text/plain;charset=utf-8,${encodeURIComponent(diagnosticLog)}`}>Télécharger la trace ISO-TP et UDS</a></p>
        <pre><code>cat autosec-isotp-uds.log</code></pre>
        <p>À gauche, l’horodatage en secondes. Puis l’interface et l’identifiant CAN. Après <code>#</code>, les octets de la trame. Repère les préfixes ISO-TP avant de lire le SID UDS.</p>
        <p><Link href="/modules/n1-diagnostic#n1-diag-2">Voir l’analyse guidée</Link> · <Link href="/labs/12">Ouvrir le TP</Link></p>
      </section>

      <section className="labInstructions" id="dbc-hors-ligne" style={{ scrollMarginTop: 88 }} aria-labelledby="dbc-offline-title">
        <h2 id="dbc-offline-title">Décoder un fichier CAN avec cantools</h2>
        <p>Télécharge les deux fichiers dans le même dossier. La commande lit la trace d’entraînement depuis un fichier. Elle suppose que cantools est installé dans l’environnement Python.</p>
        <ul>
          <li><a download="autosec-capture-v1.dbc" href={`data:text/plain;charset=utf-8,${encodeURIComponent(captureDbc)}`}>Matrice de signaux DBC</a></li>
          <li><a download="autosec-can-entrainement.log" href={`data:text/plain;charset=utf-8,${encodeURIComponent(practiceCaptureLog)}`}>Trace d’entraînement au format candump</a></li>
        </ul>
        <pre style={{ overflowX: "auto" }}><code>python -m cantools decode --single-line autosec-capture-v1.dbc &lt; autosec-can-entrainement.log</code></pre>
        <p><code>decode</code> applique la matrice aux données capturées. <code>--single-line</code> affiche chaque message sur une ligne. Compare le signal <code>DeltaAngle</code> à ton calcul manuel en conservant les unités.</p>
        <p><a href="https://github.com/cantools/cantools" rel="noreferrer" target="_blank">Documentation officielle de cantools</a> · <Link href="/modules/n1-can-fondamentaux#decode-dbc">Cours de décodage DBC</Link></p>
      </section>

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
