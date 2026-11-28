#!/usr/bin/env bash
# One-time setup on Ubuntu (also WSL Ubuntu): installs what the screener and the
# website need, then builds the website. Safe to run again.
# Usage:  bash setup-ubuntu.sh          (real data, first run downloads 5-10 minutes)
#         bash setup-ubuntu.sh --demo   (fake data, quick test, no downloads from Yahoo)
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(pwd)"
MODE="${1:-}"

step() { echo; echo "=== $* ==="; }
fail() { echo; echo "Setup stopped: $*"; echo "Copy the messages above and paste them to Claude or a developer."; exit 1; }
trap 'fail "a command failed (line $LINENO)."' ERR

case "$ROOT" in /mnt/*) fail "the project is on the Windows drive ($ROOT). Put it in your Linux home folder, e.g. ~/IDX-Screener-phase2, so SQLite works reliably." ;; esac

step "1/6 Installing system packages (asks for your Ubuntu password)"
sudo apt-get update -y
sudo apt-get install -y curl unzip git python3 python3-venv \
    php-cli php-sqlite3 php-mbstring php-xml php-curl php-zip php-intl php-bcmath composer

php -r 'exit(version_compare(PHP_VERSION, "8.3.0", ">=") ? 0 : 1);' \
    || fail "PHP $(php -r 'echo PHP_VERSION;') is too old; the website needs PHP 8.3 or newer (Ubuntu 24.04 or newer)."

# Ubuntu's own Node.js is too old for the website's build tools, so use the official NodeSource one.
NODE_MAJOR=$(node -v 2>/dev/null | sed 's/^v\([0-9]*\).*/\1/' || true)
if [ -z "$NODE_MAJOR" ] || [ "$NODE_MAJOR" -lt 22 ]; then
    step "Installing Node.js 22"
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

step "2/6 Python environment for the daily screener"
python3 -m venv .venv
.venv/bin/pip install --quiet --upgrade pip
.venv/bin/pip install --quiet -r requirements.txt

step "3/6 First screener run"
if [ "$MODE" = "--demo" ]; then
    .venv/bin/python run_daily.py --demo
    DB="../data_demo/idx.sqlite"
else
    echo "Downloading the stock list and one year of prices. This can take 5-10 minutes..."
    .venv/bin/python run_daily.py
    DB="../data/idx.sqlite"
fi

cd website
step "4/6 PHP packages"
export LARAVEL_INSTALLER_DEFER_HOOKS=1   # skip the starter kit's interactive feature picker
composer install --no-interaction
[ -f .env ] || cp .env.example .env
sed -i "s#^SCREENER_DB=.*#SCREENER_DB=$DB#" .env
[ -f database/database.sqlite ] || touch database/database.sqlite
grep -q '^APP_KEY=base64' .env || php artisan key:generate --no-interaction
php artisan migrate --force --no-interaction

step "5/6 JavaScript packages"
npm install --no-audit --no-fund

step "6/6 Building the pages"
npm run build

trap - ERR
echo
echo "Done. Start the website with:  bash start-ubuntu.sh"
echo "Then open http://localhost:8000 in your normal Windows browser."
