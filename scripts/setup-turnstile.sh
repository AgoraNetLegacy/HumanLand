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
# Keep input out of command arguments and accept whitespace around copied values.
# Use Bash 3.2-compatible syntax for the system shell on macOS.
read_widget_key() {
  local label="$1" previous="$2" space=$' \t\r\n\302\240'
  while true; do
    if ! IFS= read -rs -p "Paste $label and press Return: " value; then
      printf '\nSetup cancelled. Nothing saved.\n' >&2
      exit 1
    fi
    echo
    value="${value#"${value%%[!$space]*}"}"
    value="${value%"${value##*[!$space]}"}"
    if [[ -z "$value" ]]; then
      echo "$label was empty. Copy it from the widget, then use Command + V."
    elif [[ "$value" == "$previous" ]]; then
      echo "$label matches the Site Key. Copy the separate Secret Key from the same widget."
    elif [[ "$value" =~ ^[123]x0{8} ]]; then
      echo "$label looks like a test key. Use the HumanLand Local widget."
    elif [[ ! "$value" =~ ^[A-Za-z0-9_-]+$ ]]; then
      echo "$label contains unexpected characters. Copy just the key without quotes, labels or masking symbols."
    elif (( ${#value} < 16 || ${#value} > 256 )); then
      echo "$label has an unexpected length. Copy the full value using the widget's copy button."
    else
      return 0
    fi
    echo "Nothing saved. Retry this field or press Control + C to cancel."
  done
}
read_widget_key "Site Key" ""
site="$value"
read_widget_key "Secret Key" "$site"
private="$value"
# Exclusive creation. No existing environment file is edited.
set -C
printf 'HUMANLAND_CHECKPOINT_PROVIDER=TURNSTILE\nHUMANLAND_TURNSTILE_SITE_KEY=%s\nHUMANLAND_TURNSTILE_SECRET_KEY=%s\n' "$site" "$private" > "$target"
echo "Saved local development settings. Restart npm run demo and open a fictional poll to verify both checks."
