# Extension 아이콘 파일

`icons/` 폴더에 다음 아이콘 파일들이 필요합니다:

- `icons/icon16.png` (16x16 픽셀)
- `icons/icon32.png` (32x32 픽셀)
- `icons/icon48.png` (48x48 픽셀)
- `icons/icon128.png` (128x128 픽셀)

이 아이콘들은 `manifest.json`에서 사용되며, Chrome Web Store와 확장 프로그램 UI에 표시됩니다.

저장소 루트에서 `node scripts/generate-icons.mjs`를 실행하면 웹과 확장 프로그램의 PNG 및 공유 이미지가 함께 생성됩니다. `rsvg-convert`와 나눔고딕 글꼴이 필요합니다. 원본은 `bookmarkle-web-dashboard/public/icons/icon.svg`이며 16px 버전은 `public/favicon.svg`를 사용합니다.
