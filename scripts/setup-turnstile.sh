#!/bin/bash
# Local development only. Never accept credentials as arguments or export them.
set +x
set -eu
umask 077
cd "$(dirname "$0")/.."
target=.env.development.local
if [[ ! -t 0 || $# -ne 0 ]]; then
  echo "Run npm run turnstile:setup in an interactive terminal without arguments." >&2
  exit 1
fi
if [[ -e "$target" || -L "$target" ]] || ! git check-ignore -q -- "$target"; then
  echo "Stopped to preserve existing settings. Check .env.development.local and Git ignore rules." >&2
  exit 1
fi
if [[ -n "${HUMANLAND_CHECKPOINT_PROVIDER:-}${HUMANLAND_TURNSTILE_SITE_KEY:-}${HUMANLAND_TURNSTILE_SECRET_KEY:-}" ]]; then
  echo "Remove conflicting exported checkpoint settings before setup." >&2
  exit 1
fi
echo "Use the HumanLand Local widget for localhost. Both entries are hidden."
IFS= read -rs -p "Paste Site Key and press Return: " site
echo
IFS= read -rs -p "Paste Secret Key and press Return: " private
echo
for key in "$site" "$private"; do
  if [[ ! "$key" =~ ^[A-Za-z0-9_-]{16,256}$ || "$key" =~ ^[123]x0{8} || "$site" == "$private" ]]; then
    echo "Check both fields and use distinct, non-test keys. Nothing saved." >&2
    exit 1
  fi
done
# Exclusive creation. No existing environment file is edited.
set -C
printf 'HUMANLAND_CHECKPOINT_PROVIDER=TURNSTILE\nHUMANLAND_TURNSTILE_SITE_KEY=%s\nHUMANLAND_TURNSTILE_SECRET_KEY=%s\n' "$site" "$private" > "$target"
echo "Saved local development settings. Restart npm run demo and open a fictional poll to verify both checks."
