#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

build_dashboard() {
  ensure_dependencies bookmarkle-web-dashboard
  npm --prefix bookmarkle-web-dashboard run build
}

build_extension() {
  command -v zip >/dev/null || fail '확장 패키징에 zip이 필요합니다.'
  ensure_dependencies bookmarkle-web-extension
  npm --prefix bookmarkle-web-extension run build

  mkdir -p build
  local archive="build/bookmarkle-web-extension-$(date +%Y%m%d-%H%M%S).zip"
  [[ ! -e "$archive" ]] || fail "이미 존재하는 파일: $archive"
  # Chrome Web Store expects manifest.json at the archive root.
  (cd bookmarkle-web-extension/dist && zip -qrX "$ROOT_DIR/$archive" . -x '.env*' '*/.env*' '*.map' '*.DS_Store')
  printf 'Chrome 웹 스토어에 업로드할 파일: %s\n' "$archive"
}

[[ $# -le 1 ]] || fail '사용법: build.sh [dashboard|my-extension|all]'
case "${1:-all}" in
  dashboard) build_dashboard ;;
  my-extension) build_extension ;;
  all) build_dashboard; build_extension ;;
  *) fail "알 수 없는 빌드 대상: $1" ;;
esac
