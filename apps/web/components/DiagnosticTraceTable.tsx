import { hex, type DiagnosticFrame } from "../data/diagnosticTrace";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function DiagnosticTraceTable({ frames }: { frames: readonly DiagnosticFrame[] }) {
  return (
    <table className={styles.frames}>
      <caption>Capture synthétique · CAN classique · adressage normal</caption>
      <thead><tr><th scope="col">Temps (ms)</th><th scope="col">ID CAN</th><th scope="col">Octets hexadécimaux</th></tr></thead>
      <tbody>{frames.map(({ ms, id, bytes }) => (
        <tr key={ms}><td>{ms}</td><td><code>0x{hex(id)}</code></td><td><code>{bytes.map(hex).join(" ")}</code></td></tr>
      ))}</tbody>
    </table>
  );
}
