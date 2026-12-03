#!/bin/bash
# Double-click to open FSD Lab Practice. Keep this window open while you practise; close it (or press Ctrl+C) to stop.
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is needed. Install it from https://nodejs.org and double-click this file again."
  read -r -p "Press Return to close." _
  exit 1
fi

if [ ! -d app/node_modules ]; then
  echo "First run: installing the editor's packages (one time only)…"
  (cd app && npm install) || { read -r -p "npm install failed. Press Return to close." _; exit 1; }
fi

URL=http://localhost:4321
(
  for _ in $(seq 1 60); do curl -s "$URL/api/info" >/dev/null 2>&1 && break; sleep 0.5; done
  if [ -d "/Applications/Google Chrome.app" ]; then
    open -na "Google Chrome" --args --app="$URL" --new-window
  else
    open "$URL"
  fi
) &

cd app && exec node server.js
