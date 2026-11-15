#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_DIR="$ROOT_DIR/apps/api"
WEB_DIR="$ROOT_DIR/apps/web"
VENV_DIR="$API_DIR/.venv"

if [ -x "$VENV_DIR/Scripts/python.exe" ]; then
  PYTHON_BIN="$VENV_DIR/Scripts/python.exe"
  PIP_BIN="$VENV_DIR/Scripts/pip.exe"
  UVICORN_BIN="$VENV_DIR/Scripts/uvicorn.exe"
else
  PYTHON_BIN="$VENV_DIR/bin/python"
  PIP_BIN="$VENV_DIR/bin/pip"
  UVICORN_BIN="$VENV_DIR/bin/uvicorn"
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 est requis." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js et npm sont requis." >&2
  exit 1
fi

if [ ! -x "$PYTHON_BIN" ]; then
  echo "Installation des dépendances Python..."
  python3 -m venv "$VENV_DIR"
  if [ -x "$VENV_DIR/Scripts/python.exe" ]; then
    PYTHON_BIN="$VENV_DIR/Scripts/python.exe"
    PIP_BIN="$VENV_DIR/Scripts/pip.exe"
    UVICORN_BIN="$VENV_DIR/Scripts/uvicorn.exe"
  else
    PYTHON_BIN="$VENV_DIR/bin/python"
    PIP_BIN="$VENV_DIR/bin/pip"
    UVICORN_BIN="$VENV_DIR/bin/uvicorn"
  fi
  "$PIP_BIN" install -r "$API_DIR/requirements.txt"
elif [ ! -x "$PIP_BIN" ] || [ ! -x "$UVICORN_BIN" ]; then
  echo "Installation des dépendances Python..."
  "$PIP_BIN" install -r "$API_DIR/requirements.txt"
fi

if [ ! -d "$WEB_DIR/node_modules" ]; then
  echo "Installation des dépendances frontend..."
  (cd "$WEB_DIR" && npm install)
fi

cleanup() {
  kill "$API_PID" "$WEB_PID" 2>/dev/null || true
}

trap cleanup EXIT INT TERM

echo "Démarrage de l'API sur http://localhost:8000..."
(
  cd "$API_DIR"
  DATABASE_URL="${DATABASE_URL:-sqlite:///./dev.db}" \
    "$UVICORN_BIN" app.main:app --host 0.0.0.0 --port 8000
) &
API_PID=$!

echo "Démarrage du frontend sur http://localhost:3000..."
(
  cd "$WEB_DIR"
  NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-http://localhost:8000}" npm run dev
) &
WEB_PID=$!

echo
echo "AutoSec Academy est disponible sur http://localhost:3000"
echo "Documentation API : http://localhost:8000/docs"
echo "Appuie sur Ctrl+C pour arrêter les serveurs."
echo

wait "$API_PID" "$WEB_PID"
