"use client";

import Link from "next/link";
import { useState } from "react";
import { angleSignal, captureHex, inspectAngle, practiceFrames } from "../data/canCapture";
import styles from "./CanFrameExplorer.module.css";

export const fdLengths = [0, 1, 2, 3, 4, 5, 6, 7, 8, 12, 16, 20, 24, 32, 48, 64] as const;
const format = new Intl.NumberFormat("fr-FR");

export default function CanFdDbcLesson() {
  const [dlc, setDlc] = useState(9);
  const [brs, setBrs] = useState(false);
  const [example, setExample] = useState(0);
  const frame = practiceFrames[example];
  const decoded = inspectAngle(frame);
  if (!decoded) return null;

  const length = fdLengths[dlc];
  const bytes = captureHex(frame.bytes);

  return (
    <section className={styles.explorer} aria-labelledby="can-fd-heading">
      <h3 id="can-fd-heading">Lire les champs d’une trame CAN FD</h3>
      <p>Dans une trame FD, <strong>FDF</strong> identifie le format. <strong>BRS</strong> autorise le passage au débit de la phase de données lorsqu’il est récessif. <strong>ESI</strong> indique l’état d’erreur de l’émetteur. Un ESI dominant correspond à l’état Error Active.</p>
      <fieldset>
        <legend>Interpréter le champ de contrôle</legend>
        <p><label>DLC{" "}<select value={dlc} onChange={(event) => setDlc(Number(event.target.value))}>
          {fdLengths.map((_, index) => <option key={index} value={index}>{index} · {index.toString(2).padStart(4, "0")}</option>)}
        </select></label></p>
        <p><label><input type="checkbox" checked={brs} onChange={(event) => setBrs(event.target.checked)} /> BRS récessif</label></p>
        <div aria-live="polite">
          <p>Champ de données de <strong>{length} octets</strong> · séquence <strong>CRC-{length <= 16 ? 17 : 21}</strong>.</p>
          <p>{brs
            ? "Le débit change au point d’échantillonnage de BRS et revient au débit nominal au point d’échantillonnage du délimiteur CRC."
            : "La trame FD reste au débit nominal. La longueur continue à suivre la table DLC du CAN FD."}</p>
        </div>
      </fieldset>
      <p>Le code DLC transmis sur 4 bits et le nombre d’octets affiché par le champ <code>len</code> de SocketCAN sont deux représentations différentes. Par exemple, un DLC FD de 9 correspond à une valeur <code>len</code> de 12.</p>

      <h3 id="decode-dbc" style={{ scrollMarginTop: 88 }}>Décoder le signal d’une capture avec un DBC</h3>
      <p>On utilise une autre trace, issue du TP CAN classique. Le DBC associe <code>SensorStatus</code> à l’identifiant <code>{frame.id}</code>. La notation <code>7|16@0-</code> indique le bit de départ 7, une largeur de 16 bits, l’ordre Motorola et un entier signé.</p>
      <label>Trame d’entraînement{" "}
        <select value={example} onChange={(event) => setExample(Number(event.target.value))}>
          {practiceFrames.map(({ timeMs }, index) => <option value={index} key={timeMs}>{timeMs} ms</option>)}
        </select>
      </label>
      <ol aria-live="polite">
        <li>Lire les deux octets dans l’ordre indiqué. <code>{bytes.join(" ")}</code> forme le mot <code>0x{bytes.join("")}</code>, soit {format.format(decoded.unsigned)} en lecture non signée.</li>
        <li>Interpréter ce mot sur 16 bits signés. {decoded.signed < 0
          ? `Le bit de signe vaut 1. ${format.format(decoded.unsigned)} − 65 536 = ${format.format(decoded.signed)}.`
          : `Le bit de signe vaut 0. Le brut signé est ${format.format(decoded.signed)}.`}</li>
        <li>Convertir la valeur brute. {format.format(decoded.signed)} × {format.format(angleSignal.factor)} + {format.format(angleSignal.offset)} = <strong>{format.format(decoded.physical)}°</strong>.</li>
      </ol>
      <div className={styles.exercise}>
        <h4>Explique la méthode sans afficher le calcul</h4>
        <p>Pourquoi le mot brut peut-il représenter une valeur négative ? Explique dans quel ordre tu appliques le signe, le facteur et l’offset, puis refais le calcul sur la trame demandée dans le TP.</p>
        <p><Link className="backLink" href="/labs/10">Refaire le calcul dans le TP CAN</Link></p>
        <p><Link className="backLink" href="/commands#dbc-hors-ligne">Comparer avec le décodage hors ligne dans Commandes</Link></p>
      </div>
    </section>
  );
}
