#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

cd bookmarkle-web-dashboard
umask 077
set -C
[[ ! -e .env.local ]] || fail '기존 bookmarkle-web-dashboard/.env.local을 덮어쓰지 않았습니다.'
if (( $# )); then
  [[ $# == 1 ]] || fail '사용법: npm run setup -- /path/to/dashboard.env'
  source_env=$1
  [[ $source_env == /* ]] || source_env="$ROOT_DIR/$source_env"
  [[ -s $source_env ]] || fail '복사할 환경변수 파일을 찾을 수 없습니다.'
  cat "$source_env" > .env.local
else
  read -rsp 'Firebase API Key: ' api_key; printf '\n'
  read -rp 'Auth Domain: ' domain
  read -rp 'Project ID: ' project
  read -rp 'App ID: ' app
  read -rp 'Messaging Sender ID: ' sender
  [[ -n $api_key && -n $domain && -n $project && -n $app && -n $sender ]] || fail '필수 항목을 입력하세요.'
  cat > .env.local <<EOF
VITE_FIREBASE_API_KEY=$api_key
VITE_FIREBASE_AUTH_DOMAIN=$domain
VITE_FIREBASE_PROJECT_ID=$project
VITE_FIREBASE_APP_ID=$app
VITE_FIREBASE_MESSAGING_SENDER_ID=$sender
EOF
fi
printf '설정 완료: bookmarkle-web-dashboard/.env.local\n'
