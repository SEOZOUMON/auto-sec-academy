import { socketcanFormat, socketcanId } from "../data/socketcanAudit";
import type { socketcanFrames } from "../data/socketcanAudit";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function SocketcanAuditTable({ frames }: { frames: typeof socketcanFrames }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className={styles.frames}>
        <caption>Trames synthétiques · temps écoulé sur le banc</caption>
        <thead><tr><th scope="col">Trame</th><th scope="col">Temps</th><th scope="col">Interface</th><th scope="col">ID (hex.)</th><th scope="col">Format et type</th></tr></thead>
        <tbody>{frames.map((frame) => (
          <tr key={frame.label}><th scope="row">{frame.label}</th><td>{frame.ms} ms</td><td>{frame.interface}</td>
            <td><code>{socketcanId(frame)}</code></td><td>{socketcanFormat(frame)}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}
