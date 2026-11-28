#!/usr/bin/env bash
# Starts the website at http://localhost:8000 with live reload. Press Ctrl+C to stop.
set -euo pipefail
cd "$(dirname "$0")/website"
[ -d vendor ] || { echo "Run setup-ubuntu.sh first."; exit 1; }

php artisan serve --host=127.0.0.1 --port=8000 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; echo; echo "Website stopped."' EXIT
echo "The website is at http://localhost:8000 (open it in your Windows browser)."
echo "Leave this window open. Press Ctrl+C to stop."
npm run dev
