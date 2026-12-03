"use client";

import Link from "next/link";
import { useState } from "react";
import { linCoordinator, linCycleMs, linHex, linSchedule } from "../data/linSchedule";
import styles from "./CanFrameExplorer.module.css";

const fields = [
  { name: "Break", role: "En-tête", detail: "Le coordinateur marque le début de l’en-tête avec au moins 13 temps de bit nominaux dominants, puis un délimiteur récessif." },
  { name: "Sync", role: "En-tête", detail: "Le coordinateur envoie 0x55. Les transitions régulières aident les nœuds récepteurs à se synchroniser sur le débit." },
  { name: "PID", role: "En-tête", detail: "Le coordinateur envoie l’identifiant de six bits accompagné de deux bits de parité. La configuration du réseau associe l’identifiant au message et à son éditeur." },
  { name: "Données", role: "Réponse", detail: "L’éditeur désigné publie les octets applicatifs. Pour ces trames inconditionnelles, la longueur est définie par la configuration. Le PID ne code pas le nombre d’octets." },
  { name: "Checksum", role: "Réponse", detail: "L’éditeur termine la réponse avec un octet de contrôle. Le modèle classique couvre les données. Le modèle amélioré couvre aussi le PID. Ce contrôle détecte des erreurs de transmission." },
] as const;

export default function LinScheduleLesson() {
  const [fieldIndex, setFieldIndex] = useState(0);
  const [slotIndex, setSlotIndex] = useState(0);
  const field = fields[fieldIndex];
  const slot = linSchedule[slotIndex % linSchedule.length];
  const time = Math.floor(slotIndex / linSchedule.length) * linCycleMs + slot.offsetMs;

  return (
    <section className={styles.explorer} aria-labelledby="lin-frame-heading">
      <h3 id="lin-frame-heading">Lire la trame LIN</h3>
      <p>Le coordinateur transmet l’en-tête. L’éditeur prévu pour la trame publie la réponse. Le coordinateur peut aussi être cet éditeur.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(95px, 1fr))" }} role="group" aria-label="Champs LIN dans l’ordre d’émission">
        {fields.map(({ name, role }, index) => (
          <button key={name} type="button" aria-pressed={index === fieldIndex} onClick={() => setFieldIndex(index)}>
            <strong>{name}</strong><span>{role}</span>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{field.name} · {field.role}</h4><p>{field.detail}</p>
      </div>
      <h3>Suivre deux cycles du calendrier</h3>
      <p>Le scénario utilise trois trames inconditionnelles et un cycle de {linCycleMs} ms. Les durées et les octets sont propres au scénario synthétique.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }} role="group" aria-label="Créneaux planifiés">
        {[0, 1].flatMap((cycle) => linSchedule.map(({ offsetMs, label }, index) => {
          const position = cycle * linSchedule.length + index;
          const ms = cycle * linCycleMs + offsetMs;
          return <button key={ms} type="button" aria-pressed={position === slotIndex} onClick={() => setSlotIndex(position)}>
            <strong>{ms} ms</strong><span>{label}</span>
          </button>;
        }))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{time} ms · {slot.label}</h4>
        <p><strong>En-tête</strong> · {linCoordinator}, identifiant <code>0x{linHex(slot.id)}</code>, PID <code>0x{linHex(slot.pid)}</code>.</p>
        <p><strong>Réponse</strong> · {slot.publisher}, données <code>{slot.data}</code>, checksum amélioré <code>{slot.checksum}</code>.</p>
        <p>Prochaine occurrence dans ce calendrier · {time + linCycleMs} ms.</p>
      </div>
      <details className={styles.exercise}>
        <summary>Vérifier le checksum de la mesure de luminosité</summary>
        <p>Le PID <code>55</code> et les données <code>A4 08</code> donnent une somme hexadécimale de <code>101</code>. En reportant la retenue sur l’octet de poids faible, on obtient <code>02</code>. Son complément sur huit bits donne <code>FD</code>.</p>
      </details>
      <div className={styles.exercise}>
        <h4>Explique l’échange avec tes mots</h4>
        <p>Pour la mesure de luminosité, indique qui commence l’échange, quel champ annonce le message et qui doit répondre.</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Le calculateur de carrosserie envoie l’en-tête au créneau de la mesure. Le PID transporte l’identifiant protégé. La configuration désigne le capteur de luminosité comme éditeur des données et du checksum.</p></details>
      </div>
      <p><Link href="/labs/13">Comparer le calendrier avec une trace du TP</Link> · <Link href="/commands#trace-lin">Télécharger la trace dans Commandes</Link></p>
    </section>
  );
}
