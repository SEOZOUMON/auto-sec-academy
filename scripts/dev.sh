#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_DIR="$ROOT_DIR/apps/api"
WEB_DIR="$ROOT_DIR/apps/web"
VENV_DIR="$API_DIR/.venv"

if ! command -v npm >/dev/null; then
  echo "Node.js et npm sont requis." >&2
  exit 1
fi

if [ ! -x "$VENV_DIR/Scripts/python.exe" ] && [ ! -x "$VENV_DIR/bin/python" ]; then
  if [ -n "${AUTOSEC_PYTHON:-}" ]; then
    python_command=("$AUTOSEC_PYTHON")
  elif command -v python3.12 >/dev/null; then
    python_command=(python3.12)
  elif command -v py >/dev/null; then
    python_command=(py -3.12)
  elif command -v python3 >/dev/null; then
    python_command=(python3)
  else
    echo "Python 3.12 est requis. Indique son chemin dans AUTOSEC_PYTHON." >&2
    exit 1
  fi
  "${python_command[@]}" -m venv "$VENV_DIR"
fi

if [ -x "$VENV_DIR/Scripts/python.exe" ]; then
  PYTHON_BIN="$VENV_DIR/Scripts/python.exe"
else
  PYTHON_BIN="$VENV_DIR/bin/python"
fi

echo "Vérification des dépendances Python..."
"$PYTHON_BIN" -m pip install -r "$API_DIR/requirements.txt"

if [ ! -d "$WEB_DIR/node_modules" ]; then
  echo "Installation des dépendances frontend..."
  (cd "$WEB_DIR" && npm ci)
fi

cleanup() {
  if [ -n "${API_PID:-}" ]; then kill "$API_PID" 2>/dev/null || true; fi
  if [ -n "${WEB_PID:-}" ]; then kill "$WEB_PID" 2>/dev/null || true; fi
}

trap cleanup EXIT INT TERM

echo "Démarrage de l'API sur http://localhost:8000..."
(
  cd "$API_DIR"
  DATABASE_URL="${DATABASE_URL:-sqlite:///./dev.db}" \
    exec "$PYTHON_BIN" -m uvicorn app.main:app --host 0.0.0.0 --port 8000
) &
API_PID=$!

echo "Démarrage du frontend sur http://localhost:3000..."
(
  cd "$WEB_DIR"
  NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-http://localhost:8000}" exec npm run dev
) &
WEB_PID=$!

echo
echo "AutoSec Academy est disponible sur http://localhost:3000"
echo "Documentation API : http://localhost:8000/docs"
echo "Appuie sur Ctrl+C pour arrêter les serveurs."
echo

wait "$API_PID" "$WEB_PID"
