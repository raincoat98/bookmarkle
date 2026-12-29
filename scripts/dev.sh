#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

case "${1:-dashboard}" in
  dashboard) ;;
  my-extension|all)
    ensure_dependencies bookmarkle-web-extension
    npm --prefix bookmarkle-web-extension run build
    [[ "$1" == all ]] || exit 0
    ;;
  *) fail "알 수 없는 개발 대상: $1" ;;
esac

ensure_dependencies bookmarkle-web-dashboard
exec npm --prefix bookmarkle-web-dashboard run dev -- --port 3000 --strictPort --host
