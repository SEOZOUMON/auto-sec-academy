"use client";

import Link from "next/link";
import { useState } from "react";
import { ethernetExampleFields, formatEthernetBytes } from "../data/ethernetCapture";
import styles from "./CanFrameExplorer.module.css";

const fields = [
  ...ethernetExampleFields,
  { name: "Charge utile", bytes: [], detail: "Pour cette trame, la charge utile est un paquet IPv4. Le paquet contient un datagramme UDP et des données d’entraînement." },
];

export default function EthernetFrameLesson() {
  const [selected, setSelected] = useState(0);
  const field = fields[selected];
  return (
    <section className={styles.explorer} aria-labelledby="ethernet-frame-heading">
      <h3 id="ethernet-frame-heading">Lire une trame Ethernet avec un tag 802.1Q</h3>
      <p>Le schéma représente les champs observables du premier paquet de la capture d’entraînement. Les blocs ne sont pas à l’échelle.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))" }} role="group" aria-label="Champs de la trame Ethernet">
        {fields.map(({ name, bytes }, index) => (
          <button type="button" key={name} aria-pressed={index === selected} onClick={() => setSelected(index)}>
            <strong>{name}</strong><span>{bytes.length ? `${bytes.length} octets` : "IPv4 / UDP"}</span>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{field.name}</h4>
        {field.bytes.length > 0 && <p><code>{formatEthernetBytes(field.bytes)}</code></p>}
        <p>{field.detail}</p>
      </div>
      <h3>Relier la couche physique à l’observation</h3>
      <p>100BASE-T1 et 1000BASE-T1 décrivent des liaisons physiques sur une paire, respectivement à 100 Mbit/s et 1 Gbit/s. La lecture des champs Ethernet et VLAN se fait au niveau liaison. Le fichier PCAP de cet exercice contient les trames synthétiques sans FCS. Il ne renseigne ni sur le débit physique ni sur la paire utilisée.</p>
      <div className={styles.exercise}>
        <h4>Explique ton constat</h4>
        <p>Si un paquet est visible sans en-tête 802.1Q, est-ce suffisant pour établir qu’il était hors VLAN sur l’ensemble du réseau ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Le tag est absent du paquet enregistré. Le port, l’interface et le chemin de capture peuvent modifier la visibilité des tags. Il faut rapprocher l’observation de la configuration du point de mesure avant de conclure sur la segmentation.</p></details>
      </div>
      <p><Link href="/labs/15">Analyser la capture dans le TP</Link> · <Link href="/commands#trace-ethernet">Ouvrir la fiche Wireshark</Link></p>
    </section>
  );
}
