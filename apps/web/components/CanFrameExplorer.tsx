"use client";

import { useState } from "react";
import styles from "./CanFrameExplorer.module.css";

export const frameFields = [
  {
    name: "SOF",
    width: "1 bit",
    title: "Début de trame",
    body: "Sur un bus disponible, le début de trame est marqué par un bit dominant. Son front sert de repère de synchronisation aux récepteurs.",
    check: "Le SOF marque le début de la transmission. Le rôle du message n’est pas encore connu.",
  },
  {
    name: "Arbitrage",
    width: "12 bits",
    title: "Identifiant de 11 bits et RTR",
    body: "L’émetteur envoie l’identifiant du bit de poids fort au bit de poids faible. Pendant l’arbitrage, un émetteur qui envoie un bit récessif et observe un bit dominant cesse de concourir et devient récepteur. RTR est dominant pour une trame de données classique.",
    check: "Pour deux trames de données du format de base qui démarrent ensemble avec des identifiants distincts, le plus petit identifiant gagne. L’identifiant ne constitue pas une preuve de l’identité de l’ECU.",
  },
  {
    name: "Contrôle",
    width: "6 bits",
    title: "IDE, bit réservé et DLC",
    body: "Pour la trame de base, IDE est dominant. Le champ comprend aussi un bit réservé et un code DLC de quatre bits. Pour un DLC compris entre 0 et 8, le code indique le nombre d’octets de données.",
    check: "Le DLC indique la longueur attendue pour ce format. Il ne donne ni l’unité d’un signal ni la signification des octets.",
  },
  {
    name: "Données",
    width: "0 à 8 octets",
    title: "Charge utile",
    body: "Ce champ contient les octets applicatifs, transmis bit de poids fort en premier dans chaque octet. Pour interpréter un signal, il faut une description du message, par exemple un DBC qui donne la position, l’ordre des octets, le signe et la conversion.",
    check: "L’ordre d’émission des bits d’un octet et l’ordre des octets d’un signal multi-octet décrivent deux choses différentes.",
  },
  {
    name: "CRC",
    width: "16 bits",
    title: "Séquence de contrôle et délimiteur",
    body: "L’émetteur insère une séquence de contrôle de 15 bits. Les récepteurs recalculent le CRC et le comparent à celui reçu. Un bit délimiteur récessif suit la séquence.",
    check: "Le CRC aide à détecter des erreurs de transmission. Il ne vérifie ni l’identité de l’émetteur ni la fraîcheur du message.",
  },
  {
    name: "ACK",
    width: "2 bits",
    title: "Acquittement et délimiteur",
    body: "Dans le créneau ACK, l’émetteur place un bit récessif. Un récepteur participant à l’acquittement qui a reçu correctement jusqu’à ce point peut imposer un bit dominant. Le créneau est suivi d’un délimiteur récessif.",
    check: "L’ACK observé indique qu’au moins un récepteur a acquitté la trame au niveau liaison. Il ne dit pas lequel ni si son application a utilisé la donnée.",
  },
  {
    name: "EOF",
    width: "7 bits",
    title: "Fin de trame",
    body: "Sept bits récessifs marquent la fin de la trame. L’intermission de trois bits qui suit une trame de données est un intervalle entre trames.",
    check: "Les sept bits d’EOF font partie de la trame. L’intermission est comptée séparément.",
  },
] as const;

export default function CanFrameExplorer() {
  const [selected, setSelected] = useState(0);
  const field = frameFields[selected];

  return (
    <section className={styles.explorer} aria-labelledby="can-frame-heading">
      <h3 id="can-frame-heading">Lire une trame CAN champ par champ</h3>
      <p>Trame de données CAN classique en format de base, avec identifiant de 11 bits. Les largeurs du schéma ne sont pas à l’échelle. Les longueurs indiquées excluent les bits de bourrage.</p>
      <div className={styles.fields} role="group" aria-label="Champs dans leur ordre de transmission">
        {frameFields.map((item, index) => (
          <button
            key={item.name}
            type="button"
            aria-pressed={selected === index}
            aria-controls="can-frame-explanation"
            onClick={() => setSelected(index)}
          >
            <strong>{item.name}</strong><span>{item.width}</span>
          </button>
        ))}
      </div>
      <div className={styles.explanation} id="can-frame-explanation" aria-live="polite">
        <h4>{field.title}</h4>
        <p>{field.body}</p>
        <p><strong>À expliquer</strong> · {field.check}</p>
      </div>
      <h4>Ce qui change sur le bus</h4>
      <p>Du SOF à la fin de la séquence CRC, cinq bits consécutifs de même valeur sont suivis d’un bit de valeur opposée inséré par l’émetteur. Les récepteurs retirent ce bit de bourrage. Les délimiteurs CRC et ACK, le créneau ACK et l’EOF ne suivent pas cette règle.</p>
      <h4>Comparer les variantes</h4>
      <p>Le format étendu du CAN classique utilise un identifiant de 29 bits et une organisation différente des bits d’arbitrage et de contrôle. CAN FD conserve des formats à 11 et 29 bits. Il ajoute notamment FDF pour distinguer le format FD et BRS pour signaler un changement de débit, et peut transporter jusqu’à 64 octets.</p>
      <div className={styles.exercise}>
        <h4>Explique la trame en une minute</h4>
        <p>Sans regarder le schéma, décris le trajet du SOF à l’EOF. Dis qui vérifie le CRC, qui peut produire l’ACK et ce qu’il faudrait en plus pour interpréter les données.</p>
        <details>
          <summary>Comparer avec la réponse de référence</summary>
          <p>Le SOF synchronise le départ. L’identifiant et le RTR figurent dans l’arbitrage. Le contrôle décrit le format et la longueur, puis viennent les données. Les récepteurs vérifient le CRC. Un récepteur peut acquitter au niveau liaison. L’EOF clôt la trame. Un DBC ou une autre description du message donne le sens de la charge utile.</p>
        </details>
      </div>
    </section>
  );
}
