"use client";

import { useEffect, useRef, useState } from "react";
import type { Terminal } from "@xterm/xterm";
import styles from "./LinuxLabWorkspace.module.css";

export type DashboardPosition = { position: number; revision: number };
type TerminalTab = { id: string; number: number };
type TerminalConnection = "Connexion…" | "Connecté" | "Déconnecté" | "Shell terminé";

export function terminalStorageKey(endpoint: string) {
  return `autosec-terminals:${endpoint.replace(/^http:\/\/localhost:8000(?=\/)/, "http://127.0.0.1:8000")}`;
}

export function downloadText(name: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function transcript(terminal: Terminal) {
  const buffer = terminal.buffer.normal;
  const lines: string[] = [];
  for (let offset = 0; offset < buffer.length; offset++) {
    const line = buffer.getLine(offset);
    if (!line) continue;
    const text = line.translateToString(true);
    if (line.isWrapped && lines.length) lines[lines.length - 1] += text;
    else lines.push(text);
  }
  return lines.join("\n").trimEnd() + "\n";
}

function Console({ endpoint, token, tab, visible, onDashboard }: {
  endpoint: string;
  token: string;
  tab: TerminalTab;
  visible: boolean;
  onDashboard: (position: DashboardPosition) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const terminal = useRef<Terminal | null>(null);
  const refit = useRef<(() => void) | null>(null);
  const [connection, setConnection] = useState<TerminalConnection>("Connexion…");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | undefined;
    let observer: ResizeObserver | undefined;
    let input: { dispose: () => void } | undefined;
    let connected = false;
    let exited = false;

    async function open() {
      const { Terminal: Xterm } = await import("@xterm/xterm");
      const display = host.current;
      if (disposed || !display) return;
      const shell = new Xterm({
        cols: 80, rows: 18, fontSize: 13, scrollback: 1_500, screenReaderMode: true,
        theme: { background: "#0b1118", foreground: "#e2e8f0", cursor: "#7dd3fc" },
      });
      terminal.current = shell;
      shell.open(display);
      socket = new WebSocket(endpoint.replace(/^http/, "ws"));
      socket.binaryType = "arraybuffer";
      const fit = () => {
        if (!display.clientWidth) return;
        const rendered = display.querySelector(".xterm-screen")?.getBoundingClientRect().width;
        const cellWidth = rendered ? rendered / shell.cols : 8;
        const cols = Math.max(20, Math.min(240, Math.floor((display.clientWidth - 22) / cellWidth)));
        if (cols !== shell.cols) shell.resize(cols, shell.rows);
        if (connected && socket?.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "resize", cols: shell.cols, rows: shell.rows }));
        }
      };
      refit.current = fit;
      observer = new ResizeObserver(fit);
      observer.observe(display);
      socket.onopen = () => { socket?.send(token); };
      socket.onmessage = ({ data }) => {
        if (disposed) return;
        if (data instanceof ArrayBuffer) {
          shell.write(new Uint8Array(data));
          return;
        }
        const event = JSON.parse(data);
        if (event.type === "connected") {
          connected = true;
          setConnection("Connecté");
          fit();
        } else if (event.type === "exit") {
          exited = true;
          setConnection("Shell terminé");
        } else if (event.type === "dashboard") {
          onDashboard({ position: event.position, revision: event.revision });
        }
      };
      socket.onclose = () => {
        connected = false;
        if (!disposed && !exited) setConnection("Déconnecté");
      };
      input = shell.onData((data) => {
        if (!connected || socket?.readyState !== WebSocket.OPEN) return;
        const characters = Array.from(data);
        for (let index = 0; index < characters.length; index += 1_000) {
          socket.send(JSON.stringify({ type: "input", data: characters.slice(index, index + 1_000).join("") }));
        }
      });
    }

    void open().catch(() => { if (!disposed) setConnection("Déconnecté"); });
    return () => {
      disposed = true;
      refit.current = null;
      observer?.disconnect();
      input?.dispose();
      socket?.close();
      terminal.current?.dispose();
      terminal.current = null;
    };
  }, [endpoint, token, retry, onDashboard]);

  useEffect(() => {
    if (visible) refit.current?.();
  }, [visible]);

  return (
    <div hidden={!visible}>
      <div className={styles.terminalActions}>
        <p role="status" className={styles.hint}>{connection}</p>
        {connection === "Déconnecté" && <button type="button" className="secondaryButton" onClick={() => {
          setConnection("Connexion…");
          setRetry((count) => count + 1);
        }}>Reconnecter</button>}
        <button type="button" className="secondaryButton" disabled={connection === "Connexion…"}
          onClick={() => { if (terminal.current) downloadText(`terminal-${tab.number}.txt`, transcript(terminal.current)); }}>
          Télécharger l’historique
        </button>
      </div>
      <div className={styles.terminal} ref={host} aria-label={`Terminal Ubuntu ${tab.number}`} />
    </div>
  );
}

function newTab(number: number): TerminalTab {
  return { id: crypto.randomUUID(), number };
}

function savedTabs(key: string, limit: number): TerminalTab[] {
  try {
    const data: unknown = JSON.parse(window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key) ?? "null");
    const tabs = Array.isArray(data) ? data.filter((tab): tab is TerminalTab => (
      typeof tab?.id === "string" && /^[0-9a-f-]{36}$/.test(tab.id) && Number.isSafeInteger(tab.number) && tab.number > 0
    )).slice(0, limit) : [];
    return tabs.length ? tabs : [newTab(1)];
  } catch {
    return [newTab(1)];
  }
}

export default function LinuxTerminals({ endpoint, token, limit, onDashboard }: {
  endpoint: string;
  token: string;
  limit: number;
  onDashboard: (position: DashboardPosition) => void;
}) {
  const key = terminalStorageKey(endpoint);
  const [tabs, setTabs] = useState(() => savedTabs(key, limit));
  const [selected, setSelected] = useState(() => (
    window.sessionStorage.getItem(`${key}:active`) ?? window.localStorage.getItem(`${key}:active`) ?? tabs[0].id
  ));
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState("");
  const active = tabs.find((tab) => tab.id === selected) ?? tabs[0];

  useEffect(() => {
    window.sessionStorage.setItem(key, JSON.stringify(tabs));
    if (active) window.sessionStorage.setItem(`${key}:active`, active.id);
  }, [key, tabs, active]);

  function add() {
    const tab = newTab(Math.max(0, ...tabs.map(({ number }) => number)) + 1);
    setTabs([...tabs, tab]);
    setSelected(tab.id);
    setError("");
  }

  async function close() {
    if (!active) return;
    setClosing(true);
    setError("");
    try {
      const response = await fetch(`${endpoint}/${active.id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` }, credentials: "include",
      });
      if (!response.ok && response.status !== 404) throw Error("La fermeture du terminal a échoué. Réessaie.");
      setTabs(tabs.filter((tab) => tab.id !== active.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le terminal n’a pas pu être fermé.");
    } finally {
      setClosing(false);
    }
  }

  return (
    <>
      <div className={styles.terminalActions} role="group" aria-label="Terminaux Ubuntu">
        {tabs.map((tab) => <button key={tab.id} type="button" aria-pressed={active?.id === tab.id}
          className="secondaryButton" onClick={() => setSelected(tab.id)}>Terminal {tab.number}</button>)}
        <button type="button" className="secondaryButton" disabled={closing || tabs.length >= limit}
          onClick={add}>Nouveau terminal</button>
        {active && <button type="button" className="secondaryButton" disabled={closing}
          onClick={() => void close()}>Fermer ce terminal</button>}
      </div>
      {!active && <p className={styles.hint}>Ouvre un terminal pour reprendre le travail dans la même session Ubuntu.</p>}
      {tabs.length >= limit && <p className={styles.hint}>Limite de {limit} terminaux atteinte pour cette session.</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {tabs.map((tab) => <Console key={tab.id} endpoint={`${endpoint}/${tab.id}`}
        token={token} tab={tab} visible={active?.id === tab.id} onDashboard={onDashboard} />)}
    </>
  );
}
