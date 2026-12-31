#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

target=${1:-all}
if (( $# )); then shift; fi
case "$target" in
  dashboard|my-extension|all) ;;
  *) fail "알 수 없는 배포 대상: $target" ;;
esac

# npm consumes --dry-run itself when the caller omits the argument separator.
dry_run=${npm_config_dry_run:-false}
message='북마클 대시보드 배포'
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    -*) fail "알 수 없는 배포 옵션: $arg" ;;
    *) message=$arg ;;
  esac
done

if [[ "$target" != my-extension && "$dry_run" == false ]]; then
  command -v firebase >/dev/null || fail 'Firebase CLI가 필요합니다. 루트에서 npm ci 후 다시 실행하세요.'
fi

# Finish every requested artifact before changing Hosting.
./scripts/build.sh "$target"
if [[ "$target" == my-extension ]]; then exit 0; fi

cd bookmarkle-web-dashboard
project=$(node hosting.mjs check)
if [[ "$dry_run" != false ]]; then
  printf '배포 전 검증 완료: %s (게시하지 않음)\n' "$project"
  exit 0
fi
firebase deploy --only hosting --project "$project" --non-interactive --message "$message"
node hosting.mjs verify
