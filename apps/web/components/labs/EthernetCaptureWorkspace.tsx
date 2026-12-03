"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ethernetObservations, ethernetPcapDownload, ethernetStatus } from "../../data/ethernetCapture";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  matches: "VLAN observé conforme au plan",
  different: "VLAN observé différent du plan",
  no_tag: "Aucun tag visible au point de capture",
};
const pcap = ethernetPcapDownload();

export default function EthernetCaptureWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = ethernetObservations.map((row) => answers[row.number] === ethernetStatus(row));
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Comparer la capture au plan des VLAN</h2>
        <p>Chaque port UDP de ce scénario correspond à un flux. Le tableau reproduit les champs utiles des trois paquets synthétiques. Les VLAN attendus sont ceux du plan au point de mesure.</p>
        <div style={{ overflowX: "auto" }}>
          <table className={styles.frames}>
            <caption>Plan de segmentation et observations</caption>
            <thead><tr><th scope="col">Paquet</th><th scope="col">Flux</th><th scope="col">Port UDP</th><th scope="col">VLAN attendu</th><th scope="col">VLAN observé</th></tr></thead>
            <tbody>{ethernetObservations.map(({ number, flow, port, expectedVlan, observedVlan }) => (
              <tr key={number}><td>{number}</td><td>{flow}</td><td>{port}</td><td>{expectedVlan}</td><td>{observedVlan ?? "Tag non visible"}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <a className="secondaryButton" download="autosec-ethernet.pcap" href={pcap}>Télécharger la capture pour Wireshark</a>
        <Link href="/modules/n1-lin-flexray-ethernet#n1-bus-3">Revoir la trame annotée</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Qualifier les trois paquets</h2>
        <form className={styles.form} onSubmit={validate}>
          {ethernetObservations.map(({ number }, index) => (
            <label className={styles.field} key={number}>Paquet {number}
              <select required disabled={passed} value={answers[number] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [number]: target.value }); setGrades(null); }}>
                <option value="">Choisir un constat</option>
                {Object.entries(verdicts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier mes constats</button>}
          <div role="status">{grades && (passed ? "Les trois constats sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Justifier le résultat</h3>
          <ul>
            <li>Paquet 1 · le VID 10 observé correspond au plan.</li>
            <li>Paquet 2 · le VID 30 est observé pour un flux attendu sur le VLAN 20.</li>
            <li>Paquet 3 · aucun tag n’est visible. Consigne le point de mesure et vérifie sa configuration pour interpréter cette absence.</li>
          </ul>
        </div>}
      </section>
    </div>
  );
}
