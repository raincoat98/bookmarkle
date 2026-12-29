# shellcheck shell=bash
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

fail() { printf '%s\n' "$*" >&2; exit 1; }

# Install only on a fresh checkout. npm ci is available when the app has a lockfile.
ensure_dependencies() {
  [[ -x "$1/node_modules/.bin/vite" ]] && return
  if [[ -f "$1/package-lock.json" ]]; then
    npm --prefix "$1" ci
  else
    npm --prefix "$1" install
  fi
}
