#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Starting MinuteXAI (Full-Stack App + API) on http://127.0.0.1:8000 ..."
if [ -d "$ROOT_DIR/frontend/node_modules" ]; then
  (cd "$ROOT_DIR/backend" && .venv/bin/uvicorn app.main:app --reload --port 8000) &
  BACK_PID=$!
  echo "Also starting React + Vite Dev Server on http://localhost:5173 ..."
  (cd "$ROOT_DIR/frontend" && npm run dev) &
  FRONT_PID=$!
  trap "kill $BACK_PID $FRONT_PID 2>/dev/null || true" EXIT INT TERM
  wait
else
  echo "Serving built-in zero-dependency MinuteXAI web UI directly at http://127.0.0.1:8000"
  cd "$ROOT_DIR/backend" && exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
fi
