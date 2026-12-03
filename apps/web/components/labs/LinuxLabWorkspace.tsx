"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import profiles from "../../data/linuxLabProfiles.json";
import defaultSamples from "../../data/linuxLabTelemetry.json";
import LinuxTerminals, { downloadText, terminalStorageKey, type DashboardPosition } from "./LinuxTerminals";
import styles from "./LinuxLabWorkspace.module.css";

type LinuxLabId = 1 | 2 | 3;
type Lease = { id: string; token: string; labId: LinuxLabId };
type SourceReply = { source: string; labId: LinuxLabId };
type PowerReply = { paused: boolean; labId: LinuxLabId };
type Sample = { time: number; speed: number; rpm: number; row?: string; referenceSpeed?: number; delay?: number };
type PythonResult = { output: string; exitCode: number; timedOut: boolean; truncated: boolean };

const api = `${process.env.NEXT_PUBLIC_LINUX_LAB_API_URL ?? "http://localhost:8000"}/api/v1/linux-lab`;

function terminalKeys(id: string) {
  const key = terminalStorageKey(`${api}/sessions/${id}/terminals`);
  return [key, `${key}:active`];
}

function editorDraftKey(id: string) {
  return `autosec-linux-python:${id}`;
}

function forgetSession(key: string, id: string) {
  for (const storage of [window.sessionStorage, window.localStorage]) {
    if ((JSON.parse(storage.getItem(key) ?? "null") as Partial<Lease> | null)?.id === id) storage.removeItem(key);
    for (const entry of [...terminalKeys(id), editorDraftKey(id)]) storage.removeItem(entry);
  }
}

class LabRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit, lease?: Lease): Promise<T> {
  const headers = new Headers(options?.headers);
  if (options?.body) headers.set("Content-Type", "application/json");
  if (lease) headers.set("Authorization", `Bearer ${lease.token}`);
  const response = await fetch(`${api}${path}`, { ...options, headers, credentials: "include", cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new LabRequestError(typeof body.detail === "string" ? body.detail : "L’atelier Linux est indisponible.", response.status);
  return body as T;
}

function LinuxTerminal({ lease }: { lease: Lease }) {
  const display = useRef<HTMLDivElement>(null);
  const [state, setState] = useState("Connexion…");

  useEffect(() => {
    let active = true;
    let term: Terminal | undefined;
    let socket: WebSocket | undefined;

    async function connect() {
      const { Terminal: Xterm } = await import("@xterm/xterm");
      if (!active || !display.current) return;
      term = new Xterm({
        cols: 80,
        rows: 18,
        fontSize: 13,
        scrollback: 600,
        screenReaderMode: true,
        theme: { background: "#0b1118", foreground: "#e2e8f0", cursor: "#7dd3fc" },
      });
      term.open(display.current);
      term.writeln("Démarrage de la console Ubuntu…");
      socket = new WebSocket(`${api.replace(/^http/, "ws")}/sessions/${lease.id}/terminal`);
      socket.binaryType = "arraybuffer";
      socket.onopen = () => { socket?.send(lease.token); };
      socket.onmessage = ({ data }) => {
        if (!active) return;
        term?.write(data instanceof ArrayBuffer ? new Uint8Array(data) : String(data));
        setState("Connecté");
      };
      socket.onclose = () => {
        if (!active) return;
        setState("Déconnecté");
        term?.writeln("\r\nTerminal fermé. Recharge la session ou réinitialise le Lab.");
      };
      term.onData((input) => {
        if (socket?.readyState === WebSocket.OPEN) socket.send(input);
      });
    }

    void connect().catch(() => { if (active) setState("Indisponible"); });
    return () => {
      active = false;
      socket?.close();
      term?.dispose();
    };
  }, [lease]);

  return (
    <>
      <p role="status" className={styles.hint}>{state}</p>
      <div className={styles.terminal} ref={display} aria-label="Terminal Ubuntu interactif" />
    </>
  );
}

type Indicator = "off" | "left" | "right" | "hazard";

const indicatorStatus: Record<Indicator, string> = {
  off: "Clignotants éteints",
  left: "Clignotant gauche actif",
  right: "Clignotant droit actif",
  hazard: "Feux de détresse actifs",
};

function ManualDrivingControls() {
  const [{ speed, started }, setMotion] = useState({ speed: 0, started: false });
  const [indicator, setIndicator] = useState<Indicator>("off");
  const rpm = started ? 850 + speed * 28 : 0;

  function changeSpeed(step: number) {
    setMotion((previous) => {
      const next = Math.max(0, Math.min(240, previous.speed + step));
      return { speed: next, started: previous.started || next > 0 };
    });
  }

  function toggleIndicator(next: Exclude<Indicator, "off">) {
    setIndicator((previous) => previous === next ? "off" : next);
  }

  return (
    <section className={styles.driving} aria-labelledby="linux-driving-title">
      <h4 id="linux-driving-title">Conduite manuelle</h4>
      <div className={styles.gauges} aria-live="polite">
        <div aria-label="Vitesse en conduite manuelle">
          <span>Vitesse</span><strong>{speed}</strong><small>km/h</small>
        </div>
        <div aria-label="Régime en conduite manuelle">
          <span>Compte-tours</span><strong>{rpm}</strong><small>tr/min</small>
        </div>
      </div>
      <p className={styles.drivingIndicators} role="status">
        <span aria-hidden="true" data-active={indicator === "left" || indicator === "hazard"}>◀</span>
        {indicatorStatus[indicator]}
        <span aria-hidden="true" data-active={indicator === "right" || indicator === "hazard"}>▶</span>
      </p>
      <div className={styles.drivingActions} role="group" aria-label="Commandes de conduite">
        <button className="secondaryButton" type="button" onClick={() => changeSpeed(20)}>Accélérer</button>
        <button className="secondaryButton" type="button" onClick={() => changeSpeed(-20)}>Freiner / Décélérer</button>
        <button className="secondaryButton" type="button" aria-pressed={indicator === "left"}
          onClick={() => toggleIndicator("left")}>Clignotant gauche</button>
        <button className="secondaryButton" type="button" aria-pressed={indicator === "right"}
          onClick={() => toggleIndicator("right")}>Clignotant droit</button>
        <button className="secondaryButton" type="button" aria-pressed={indicator === "hazard"}
          onClick={() => toggleIndicator("hazard")}>Feux de détresse</button>
        <button className="secondaryButton" type="button" disabled={indicator === "off"}
          onClick={() => setIndicator("off")}>Arrêter les clignotants</button>
      </div>
    </section>
  );
}

function SyntheticDashboard({ labId, position }: { labId: LinuxLabId; position: DashboardPosition | null }) {
  const profile = labId === 1 ? undefined : profiles[labId];
  const samples: Sample[] = profile?.samples ?? defaultSamples;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const sample = samples[index];
  const last = samples.length - 1;
  useEffect(() => {
    if (position && Number.isInteger(position.position) && position.position >= 0 && position.position <= last) {
      setPlaying(false);
      setIndex(position.position);
    }
  }, [position, last]);
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex(index + 1), 900);
    return () => window.clearTimeout(timer);
  }, [playing, index, last]);

  return (
    <section className={`${styles.panel} ${styles.dashboard}`} aria-labelledby="linux-virtual-dashboard">
      <h3 id="linux-virtual-dashboard">Tableau de bord virtuel</h3>
      <p className={styles.hint}>{profile?.description ?? "Mesures synthétiques de l’atelier."} Le fichier <code>mesures.csv</code> contient les mêmes données.</p>
      <div className={styles.gauges}>
        <div><span>Vitesse</span><strong>{sample.speed}</strong><small>km/h</small></div>
        <div><span>Compte-tours</span><strong>{sample.rpm}</strong><small>tr/min</small></div>
        {sample.referenceSpeed !== undefined && <div><span>Vitesse de référence</span><strong>{sample.referenceSpeed}</strong><small>km/h</small></div>}
        {sample.delay !== undefined && <div><span>Retard de livraison</span><strong>{sample.delay}</strong><small>ms</small></div>}
      </div>
      <div className={styles.transport}>
        <button className="secondaryButton" type="button" onClick={() => {
          if (!playing && index === last) setIndex(0);
          setPlaying(!playing);
        }}>{playing ? "Pause" : "Lire les mesures"}</button>
        <label>Temps <output>{sample.time} s{sample.row ? ` · ${sample.row}` : ""}</output>
          <input type="range" min={0} max={last} value={index} onChange={(event) => {
            setPlaying(false);
            setIndex(Number(event.target.value));
          }} />
        </label>
      </div>
      <ManualDrivingControls />
    </section>
  );
}

export default function LinuxLabWorkspace({ accountId, labId = 1 }: { accountId: string | null; labId?: LinuxLabId }) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [terminalLimit, setTerminalLimit] = useState(0);
  const [suspendSupported, setSuspendSupported] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardPosition | null>(null);
  const [lease, setLease] = useState<Lease | null>(null);
  const [source, setSource] = useState("");
  const [savedSource, setSavedSource] = useState("");
  const [editorReady, setEditorReady] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<PythonResult | null>(null);
  const key = `autosec-linux-lab-${String(labId).padStart(2, "0")}:${accountId ?? "guest"}`;
  const current = useRef<Lease | null>(null);
  const updateDashboard = useCallback((next: DashboardPosition) => {
    setDashboard((previous) => !previous || next.revision > previous.revision ? next : previous);
  }, []);

  useEffect(() => {
    let active = true;
    async function restore() {
      const { available: ready, terminalVersion, terminalLimit: limit, suspendSupported: canSuspend } = await request<{
        available: boolean; terminalVersion?: number; terminalLimit?: number; suspendSupported?: boolean;
      }>(`/status?labId=${labId}`);
      if (!active) return;
      setAvailable(ready);
      setTerminalLimit(terminalVersion === 2 ? limit ?? 0 : 0);
      setSuspendSupported(canSuspend === true);
      if (!ready) return;
      const stored = window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key);
      if (!stored) return;
      const storedLease = JSON.parse(stored) as Partial<Lease> | null;
      if (!storedLease?.id || !storedLease.token || (storedLease.labId ?? 1) !== labId) {
        window.sessionStorage.removeItem(key);
        return;
      }
      const previous = { id: storedLease.id, token: storedLease.token, labId };
      current.current = previous;
      setWorking(true);
      try {
        if (canSuspend) {
          const state = await request<PowerReply>(`/sessions/${previous.id}/state`, undefined, previous);
          if (state.labId !== labId) throw new LabRequestError("Cette session appartient à un autre Lab.", 404);
          if (state.paused) {
            if (active && current.current === previous) {
              setLease(previous);
              setPaused(true);
              setMessage("Session Ubuntu en pause.");
            }
            return;
          }
        }
        const { source: saved, labId: sessionLab } = await request<SourceReply>(`/sessions/${previous.id}/python`, undefined, previous);
        if (sessionLab !== labId) throw new LabRequestError("Cette session appartient à un autre Lab.", 404);
        if (active && current.current === previous) {
          setLease(previous);
          setSource(window.localStorage.getItem(editorDraftKey(previous.id)) ?? saved);
          setSavedSource(saved);
          setEditorReady(true);
        }
      } catch (cause) {
        if (active && current.current === previous) {
          if (cause instanceof LabRequestError && cause.status === 404) {
            current.current = null;
            setLease(null);
            forgetSession(key, previous.id);
            setMessage("La session précédente a expiré.");
          } else {
            setLease(previous);
            setError(cause instanceof Error ? cause.message : "L’éditeur Python est indisponible.");
          }
        }
      } finally {
        if (active) setWorking(false);
      }
    }
    void restore().catch(() => { if (active) setAvailable(false); });
    return () => { active = false; };
  }, [key, labId]);

  async function changePower() {
    if (!lease || working) return;
    setWorking(true);
    setError("");
    setMessage(paused ? "Reprise de la session Ubuntu…" : "Sauvegarde de la session Ubuntu…");
    try {
      if (!paused) {
        for (const name of terminalKeys(lease.id)) {
          const value = window.sessionStorage.getItem(name);
          if (value !== null) window.localStorage.setItem(name, value);
        }
        const draft = editorDraftKey(lease.id);
        if (editorReady && source !== savedSource) window.localStorage.setItem(draft, source);
        else window.localStorage.removeItem(draft);
        window.localStorage.setItem(key, JSON.stringify(lease));
      }
      const path = `/sessions/${lease.id}`;
      const state = await request<PowerReply>(`${path}/power/${paused ? "resume" : "pause"}`, { method: "POST" }, lease);
      setPaused(state.paused);
      if (state.paused) {
        setEditorReady(false);
        setMessage("Session mise en pause. Reviens dans ce Lab pour la reprendre.");
      } else {
        const { source: saved } = await request<SourceReply>(`${path}/python`, undefined, lease);
        setSource(window.localStorage.getItem(editorDraftKey(lease.id)) ?? saved);
        setSavedSource(saved);
        setEditorReady(true);
        setMessage("Session Ubuntu reprise.");
      }
    } catch (cause) {
      setMessage("");
      setError(cause instanceof Error ? cause.message : "La pause ou la reprise d’Ubuntu a échoué.");
    } finally {
      setWorking(false);
    }
  }

  async function changeSession(action: "start" | "reset" | "end") {
    const prompt = action === "end" ? "Fermer la session Ubuntu ?" : "Réinitialiser Ubuntu ?";
    if (working || (action !== "start" && !window.confirm(`${prompt} Les fichiers temporaires de cette session seront supprimés.`))) return;
    setWorking(true);
    setError("");
    setMessage("");
    setResult(null);
    try {
      const previous = current.current;
      if (previous) {
        try {
          await request(`/sessions/${previous.id}`, { method: "DELETE" }, previous);
        } catch (cause) {
          if (!(cause instanceof LabRequestError) || cause.status !== 404) throw cause;
        }
        forgetSession(key, previous.id);
        setLease(null);
        current.current = null;
      }
      setEditorReady(false);
      setPaused(false);
      setSource("");
      setSavedSource("");
      setDashboard(null);
      if (action === "end") {
        setMessage("Session Ubuntu fermée.");
        return;
      }
      setMessage("Préparation d’Ubuntu et des fichiers du Lab…");
      const next = await request<Lease>("/sessions", { method: "POST", body: JSON.stringify({ labId }) });
      if (next.labId !== labId) throw new Error("Ubuntu a répondu pour un autre Lab.");
      window.sessionStorage.setItem(key, JSON.stringify(next));
      current.current = next;
      setLease(next);
      const { source: starter, labId: sessionLab } = await request<SourceReply>(`/sessions/${next.id}/python`, undefined, next);
      if (sessionLab !== labId) throw new Error("L’éditeur a répondu pour un autre Lab.");
      setSource(starter);
      setSavedSource(starter);
      setEditorReady(true);
      setMessage("Session Ubuntu prête.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le démarrage d’Ubuntu a échoué.");
      setMessage("");
    } finally {
      setWorking(false);
    }
  }

  async function useEditor(action: "read" | "save" | "run") {
    if (!lease || working) return;
    setWorking(true);
    setError("");
    setMessage("");
    try {
      const path = `/sessions/${lease.id}/python`;
      if (action === "read") {
        const { source: saved, labId: sessionLab } = await request<SourceReply>(path, undefined, lease);
        if (sessionLab !== labId) throw new Error("L’éditeur a répondu pour un autre Lab.");
        setSource(saved);
        setSavedSource(saved);
        window.localStorage.removeItem(editorDraftKey(lease.id));
        setMessage("Fichier relu depuis Ubuntu.");
      } else if (action === "save") {
        await request(path, { method: "PUT", body: JSON.stringify({ source }) }, lease);
        setSavedSource(source);
        window.localStorage.removeItem(editorDraftKey(lease.id));
        setMessage("atelier.py enregistré dans Ubuntu.");
      } else {
        setResult(await request<PythonResult>(`${path}/run`, { method: "POST", body: JSON.stringify({ source }) }, lease));
        setSavedSource(source);
        window.localStorage.removeItem(editorDraftKey(lease.id));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "L’action Python a échoué.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className={styles.workspace} aria-labelledby="linux-lab-title">
      <header className={styles.header}>
        <div>
          <h2 id="linux-lab-title">Atelier Linux</h2>
          <p className={styles.hint}>Terminal Bash et fichiers Python dans une session Ubuntu isolée.</p>
        </div>
        <div className={styles.controls}>
          <button className="primaryButton" disabled={!available || working} type="button"
            onClick={() => void (lease && suspendSupported ? changePower() : changeSession(lease ? "reset" : "start"))}>
            {lease && suspendSupported ? paused ? "Reprendre Ubuntu" : "Mettre Ubuntu en pause" : lease ? "Réinitialiser le Lab" : "Démarrer Ubuntu"}
          </button>
          {lease && suspendSupported && <button className="secondaryButton" disabled={working} type="button"
            onClick={() => void changeSession("reset")}>Réinitialiser le Lab</button>}
          {lease && <button className="secondaryButton" disabled={working} type="button" onClick={() => void changeSession("end")}>
            {suspendSupported ? "Terminer et effacer" : "Fermer la session"}
          </button>}
        </div>
      </header>
      {available === false && <p className="feedback error" role="status">Moteur Ubuntu local indisponible. Le tableau de bord et le scénario simulé restent accessibles.</p>}
      {message && <p className={styles.status} role="status">{message}</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {labId === 1 && (
        <aside className={styles.offlineHelp} aria-labelledby="linux-offline-title">
          <h3 id="linux-offline-title">Combiné hors ligne</h3>
          <p>Ubuntu accède au dépôt APT du Lab via ses fichiers locaux. GitHub nécessite un accès Internet, qui est indisponible dans cette session isolée.</p>
          <p><code>autosec-tableau 2</code> affiche une mesure synthétique dans le <a href="#linux-virtual-dashboard">combiné web</a>.</p>
          <details className={styles.terminalHelp}>
            <summary>Lire les mesures avec deux terminaux</summary>
            <ol>
              <li>Dans un terminal, tape <code>autosec-tableau --suivre</code> pour suivre les mesures.</li>
              <li>Ouvre un nouveau terminal et tape <code>autosec-tableau --lecture</code> pour rejouer la série.</li>
            </ol>
            <p><code>autosec-tableau --help</code> affiche les options disponibles dans la VM.</p>
          </details>
        </aside>
      )}
      <div className={styles.panels}>
        <section className={styles.panel} aria-labelledby="linux-editor-title">
          <h3 id="linux-editor-title">Éditeur Python</h3>
          <label className={styles.file} htmlFor="linux-editor">atelier.py</label>
          <textarea id="linux-editor" className={styles.editor} value={source} disabled={!editorReady || working}
            onChange={(event) => setSource(event.target.value)} spellCheck={false} maxLength={32768} />
          <div className={styles.actions}>
            <button className="primaryButton" disabled={!editorReady || working} onClick={() => void useEditor("run")} type="button">Exécuter</button>
            <button className="secondaryButton" disabled={!editorReady || working} onClick={() => void useEditor("save")} type="button">Enregistrer</button>
            <button className="secondaryButton" disabled={!editorReady || working} onClick={() => void useEditor("read")} type="button">Relire le fichier</button>
            <button className="secondaryButton" disabled={!editorReady}
              onClick={() => downloadText("atelier.py", source)} type="button">Télécharger atelier.py</button>
          </div>
          {result && <div role="status" className={styles.result}>
            <strong>{result.timedOut ? "Durée maximale de 8 s atteinte" : `Code de sortie ${result.exitCode}`}</strong>
            <pre>{result.output || "Aucune sortie."}{result.truncated ? "\nSortie tronquée." : ""}</pre>
          </div>}
        </section>
        <section className={styles.panel} aria-labelledby="linux-terminal-title">
          <h3 id="linux-terminal-title">Terminal Linux</h3>
          <p className={styles.hint}><code>sudo apt update</code> actualise à la demande le dépôt local du Lab.</p>
          {terminalLimit > 0 && <details className={styles.terminalHelp}>
            <summary>Aide du terminal</summary>
            <p>Les terminaux partagent le dossier et les processus de la même VM. Télécharge l’historique avant de fermer la session si tu souhaites le conserver.</p>
            <p>Utilise <code>command -v</code> suivi du nom d’une commande pour vérifier que le programme est installé. Le réseau de la VM est isolé et APT utilise les paquets du Lab.</p>
            <p><code>autosec-tableau</code> liste les mesures. <code>autosec-tableau 2</code> affiche la mesure 2 dans le combiné web.</p>
          </details>}
          {lease && terminalLimit > 0 && editorReady ? <LinuxTerminals key={lease.id}
            endpoint={`${api}/sessions/${lease.id}/terminals`} token={lease.token}
            limit={terminalLimit} onDashboard={updateDashboard}
          /> : lease && terminalLimit === 0 ? <LinuxTerminal key={lease.id} lease={lease} />
            : <div className={styles.terminalEmpty}>{paused ? "Reprends Ubuntu pour retrouver tes terminaux."
              : lease && working ? "Le terminal sera prêt après l’initialisation de la session."
                : "Démarre Ubuntu pour ouvrir le terminal."}</div>}
        </section>
        <SyntheticDashboard labId={labId} position={dashboard} />
      </div>
    </section>
  );
}
