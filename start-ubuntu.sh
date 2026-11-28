#!/usr/bin/env bash
# Starts the website at http://localhost:8000 with live reload. Press Ctrl+C to stop.
set -euo pipefail
cd "$(dirname "$0")/website"
[ -d vendor ] || { echo "Run setup-ubuntu.sh first."; exit 1; }

# A website left over from an earlier start can keep port 8000 busy without answering,
# so the page loads forever. Stop any such leftover first.
if pkill -f -- "-S 127.0.0.1:8000" 2>/dev/null; then
    echo "Stopped an old copy of the website that was still running."
    sleep 1
fi

php artisan serve --host=127.0.0.1 --port=8000 &
SERVER=$!

# On Ctrl+C or closing the window, also stop the PHP server that 'artisan serve'
# runs in the background; otherwise it stays behind and blocks the next start.
stop() {
    trap - EXIT INT TERM HUP
    kill "$SERVER" 2>/dev/null || true
    pkill -f -- "-S 127.0.0.1:8000" 2>/dev/null || true
    echo; echo "Website stopped."
}
trap stop EXIT
trap 'exit 130' INT TERM HUP

echo "The website is at http://localhost:8000 (open it in your Windows browser)."
echo "Leave this window open. Press Ctrl+C to stop."
npm run dev
