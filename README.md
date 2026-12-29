# 📚 북마클 (Bookmarkle)

**통합 북마크 관리 시스템**

북마크를 한 곳에서 관리하고, Chrome Extension과 웹 대시보드를 통해 어디서나 접근하세요.

[![Firebase](https://img.shields.io/badge/Firebase-13.x-orange?logo=firebase)](https://firebase.google.com/)
[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Chrome Extension](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-green?logo=googlechrome)](https://developer.chrome.com/docs/extensions/mv3/)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 📁 프로젝트 구조

```
📚 bookmarkle/
├── 🧩 bookmarkle-web-extension/     # Chrome Extension (Manifest V3)
│   ├── background/                  # Service Worker 모듈
│   │   ├── auth.js                  # 인증 처리
│   │   ├── bookmark.js              # 북마크 관리
│   │   ├── collection.js            # 컬렉션 관리
│   │   ├── context-menu.js          # 컨텍스트 메뉴
│   │   ├── events.js                # 이벤트 리스너
│   │   ├── firestore.js             # Firestore 연동
│   │   ├── messages.js              # 메시지 핸들러
│   │   ├── notifications.js         # 알림 처리
│   │   ├── quick-mode.js            # 빠른 저장 모드
│   │   ├── state.js                 # 상태 관리
│   │   └── utils.js                 # 유틸리티
│   ├── popup/                       # Extension Popup UI
│   │   ├── styles/                  # Popup 스타일
│   │   ├── auth.js                  # Popup 인증 로직
│   │   ├── bookmark.js              # Popup 북마크 로직
│   │   ├── collection.js            # Popup 컬렉션 로직
│   │   └── ...                      # 기타 Popup 스크립트
│   ├── locales/                     # 다국어 지원 파일 (i18n)
│   │   ├── ko.json                  # 한국어
│   │   ├── en.json                  # 영어
│   │   └── ja.json                  # 일본어
│   ├── libs/                        # Firebase 라이브러리
│   ├── icons/                       # 아이콘 파일
│   ├── dist/                        # 빌드 결과물
│   ├── background.js                # Background Service Worker 진입점
│   ├── popup.html/js                # Popup HTML/JS
│   ├── content-script.js            # Content Script
│   ├── newtab.html/js               # 새 탭 페이지
│   ├── options.html/js/css          # 설정 페이지
│   ├── manifest.json                # Extension Configuration
│   ├── vite.config.js               # Vite 빌드 설정
│   └── .env.example                 # 확장 전용 설정 예시 (선택)
│
├── 📊 bookmarkle-web-dashboard/     # React + Vite 웹 대시보드
│   ├── src/
│   │   ├── components/              # UI Components
│   │   │   ├── admin/               # 관리자 컴포넌트
│   │   │   ├── auth/                # 인증 컴포넌트
│   │   │   ├── bookmarks/           # 북마크 컴포넌트
│   │   │   ├── collections/         # 컬렉션 컴포넌트
│   │   │   ├── common/              # 공통 컴포넌트
│   │   │   ├── dashboard/           # 대시보드 컴포넌트
│   │   │   ├── layout/              # 레이아웃 컴포넌트
│   │   │   ├── settings/            # 설정 컴포넌트
│   │   │   ├── subscription/        # 구독 컴포넌트
│   │   │   └── widgets/             # 위젯 컴포넌트
│   │   ├── hooks/                   # Custom Hooks
│   │   ├── pages/                   # 페이지 컴포넌트
│   │   ├── stores/                  # Zustand 상태 관리
│   │   ├── utils/                   # 유틸리티 함수
│   │   ├── i18n/                    # 다국어 설정
│   │   │   └── locales/             # 번역 파일 (ko, en, ja)
│   │   ├── types/                   # TypeScript 타입 정의
│   │   ├── data/                    # 정적 데이터
│   │   ├── firebase.ts              # Firebase 설정
│   │   └── App.tsx                  # 메인 App
│   ├── dist/                        # Build Output
│   ├── public/                      # 정적 리소스
│   ├── vite.config.ts               # Vite 설정
│   ├── tsconfig.json                # TypeScript 설정
│   ├── tailwind.config.js           # Tailwind CSS 설정
│   ├── firebase.json                # Firebase Hosting 설정
│   ├── hosting.mjs                  # 배포 전후 검증
│   └── .env.local                   # Firebase 환경변수 (Git 제외)
│
├── 🛠 scripts/                       # 빌드/배포/관리 스크립트
│   ├── build.sh                     # 통합 빌드 스크립트
│   ├── dev.sh                       # 개발 서버 스크립트
│   ├── deploy.sh                    # 통합 배포 스크립트
│   ├── setup-env.sh                 # 환경변수 설정 스크립트
│   ├── set-admin.js                 # Admin 권한 설정 스크립트
│   └── lib/common.sh                # 스크립트 공통 헬퍼
│
├── 📦 build/                        # 빌드 결과물 (⚠️ .gitignore)
│   └── bookmarkle-web-extension-*.zip # 패키징된 Extension
│
├── 📝 프로젝트 설정
│   ├── .gitignore                   # Git 무시 목록
│   ├── package.json                 # 프로젝트 메타데이터
│   ├── firebase.json                # Firestore 설정
│   ├── firestore.rules              # Firestore 보안 규칙
│   ├── firestore.indexes.json       # Firestore 인덱스 설정
│   ├── serviceAccountKey.json       # Firebase Admin SDK Key (⚠️ .gitignore)
│   └── LICENSE                      # MIT 라이선스
│
└── 📚 README.md                     # 메인 문서
```

## 🆕 최근 업데이트

- **Header 컴포넌트 다국어 지원** - 모든 텍스트를 i18n으로 관리
- **React 19 업그레이드** - 최신 React 기능 활용
- **Background 모듈화** - 유지보수성 향상을 위한 코드 분리
- **Firebase 직접 연동** - Extension에서 Firebase SDK 직접 사용
- **컬렉션 실시간 동기화** - Extension ↔ Web 양방향 동기화

## ✨ 주요 기능

### 📚 **북마크 관리**

- **북마크 추가/편집/삭제** - 직관적인 북마크 관리
- **컬렉션 기반 분류** - 카테고리별로 북마크 정리
- **드래그 앤 드롭** - 쉬운 순서 변경 및 분류
- **검색 및 필터링** - 빠른 북마크 찾기
- **아이콘 자동 감지** - 웹사이트 파비콘 자동 수집
- **실시간 동기화** - 모든 기기에서 동일한 북마크

### 🔐 **Firebase Authentication**

- **Google OAuth 로그인** - 간편한 소셜 로그인
- **이메일/패스워드 로그인** - 전통적인 로그인 방식
- **회원가입** - 이메일 기반 계정 생성 및 프로필 설정
- **비밀번호 재설정** - 이메일을 통한 비밀번호 복구
- **자동 세션 관리** - 브라우저 재시작 시에도 로그인 상태 유지
- **실시간 인증 상태** - 로그인/로그아웃 상태 자동 감지

### 🧩 **Chrome Extension (Manifest V3)**

- **원클릭 북마크 추가** - 현재 페이지를 바로 북마크
- **빠른 북마크 접근** - 팝업에서 북마크 검색 및 접근
- **Firebase 실시간 동기화** - Firestore를 통한 데이터 실시간 동기화
- **Firebase SDK 직접 연동** - Extension에서 Firebase SDK 직접 사용

### 📊 **웹 대시보드**

- **반응형 UI** - 모바일, 태블릿, 데스크톱 지원
- **다크/라이트 테마** - 사용자 선호에 맞는 테마
- **위젯 시스템** - 날씨, 명언 등 다양한 위젯
- **자동 백업** - 주기적인 북마크 데이터 백업
- **내보내기/가져오기** - JSON 형태로 데이터 관리

## 📋 사전 요구사항

- **Node.js** 18+
- npm 9+, Bash, 확장 패키징용 `zip`

## 빠른 시작

저장소 루트에서 실행합니다. Firebase 콘솔에서 웹 앱을 등록하고 Authentication에 로그인 방법과 운영 도메인을 설정하세요.

```bash
npm ci
npm run setup
npm run dev
```

`npm run setup`은 Firebase 웹 앱 설정을 `bookmarkle-web-dashboard/.env.local`에 저장합니다. 이미 `.env` 또는 `.env.local`이 있다면 설정 단계를 건너뛰세요. 새 작업 폴더에서는 `npm run setup -- /기존/경로/대시보드.env`로 복사할 수 있습니다. 기존 `.env.local`은 덮어쓰지 않습니다.

확장 프로그램은 대시보드의 Firebase 설정을 사용합니다. 다른 프로젝트를 쓰려면 `bookmarkle-web-extension/.env.example`을 참고해 API 키와 프로젝트 ID를 함께 지정하세요.

## 배포

```bash
npx firebase login                    # 최초 한 번
npm run deploy:check                  # 두 앱 빌드와 Firebase 인증 설정 검사
npm run deploy:dashboard              # 웹 대시보드만 게시
npm run deploy:extension              # Chrome 웹 스토어용 ZIP만 생성
npm run deploy                        # 두 앱 빌드 후 웹 게시, 확장 ZIP 생성
```

- 웹은 `bookmarkle-web-dashboard/.firebaserc`의 기본 프로젝트에 Hosting만 배포합니다. 프로젝트 ID, 번들 설정, Firebase Auth 응답과 승인 도메인을 먼저 확인합니다. 배포 후 운영 HTML, 서비스 워커와 새 JS 번들을 확인합니다. 기본 주소는 `https://www.bookmarkle.app`이며 다른 사이트는 `DASHBOARD_URL`로 지정합니다.
- 웹만 미리 검사하려면 `npm run deploy:dashboard -- --dry-run`을 실행하세요. 배포 메시지는 `npm run deploy:dashboard -- "메시지"`로 지정합니다.
- 확장은 `build/bookmarkle-web-extension-*.zip`을 Chrome 웹 스토어에 직접 업로드하세요. 압축 해제된 확장을 로드할 때는 `bookmarkle-web-extension/dist`를 선택합니다.

## 개발 및 빌드

| 명령어 | 실행 내용 |
| --- | --- |
| `npm run dev` | 대시보드 개발 서버 (`http://localhost:3000`) |
| `npm run dev:extension` | 확장 개발용 빌드 |
| `npm run dev:all` | 확장 빌드 후 대시보드 개발 서버 실행 |
| `npm run build` | 웹 빌드와 확장 ZIP 생성, 게시하지 않음 |
| `npm run build:dashboard` | 웹 빌드 |
| `npm run build:extension` | 확장 빌드 및 ZIP 생성 |

## 📚 기술 스택

### 🧩 Chrome Extension

- **언어**: JavaScript
- **아키텍처**: Manifest V3
- **특징**:
  - Service Worker 기반 백그라운드 작업
  - Firebase SDK 직접 연동 (Firebase compat 버전)
  - Firebase 실시간 데이터 동기화
  - 다국어 지원 (locales/)
  - Vite 빌드 시스템

### 📊 웹 대시보드

- **프레임워크**: React 19 + TypeScript
- **번들러**: Vite
- **상태 관리**: Zustand
- **스타일링**: Tailwind CSS
- **백엔드**: Firebase (Authentication, Firestore)
- **특징**:
  - 반응형 디자인 (Mobile/Tablet/Desktop)
  - Dark/Light 테마
  - 실시간 동기화

### 🔥 백엔드

- **인증**: Firebase Authentication (Google OAuth, Email/Password)
- **데이터베이스**: Firebase Firestore
- **호스팅**: Firebase Hosting
- **Admin SDK**: Node.js 기반 관리 도구

## 📡 통신 구조 (Communication Architecture)

> **참고**: 아래 문서는 이전 아키텍처(Offscreen Document)를 기반으로 작성되었습니다. 현재는 Firebase SDK를 직접 사용하는 구조로 변경되었을 수 있습니다. 실제 구현은 코드를 참조하세요.

### 🏗️ 전체 아키텍처

```mermaid
graph TB
    subgraph Extension["🧩 Chrome Extension (MV3)"]
        Popup["📍 Popup<br/>popup.js"]
        BG["⚙️ Background<br/>background.js"]
        Offscreen["📟 Offscreen<br/>offscreen.js"]
    end

    subgraph Dashboard["📊 Web Dashboard (React)"]
        Iframe["🔌 iframe<br/>ExtensionLoginPage.tsx"]
        Auth["🔐 Auth Hooks<br/>useExtensionAuth"]
        Messages["📨 Message Handler<br/>useExtensionMessage"]
        Firebase["🔥 Firebase SDK"]
    end

    subgraph CloudServices["☁️ Cloud Services"]
        FirebaseAuth["🔐 Firebase Auth"]
        Firestore["💾 Firestore DB"]
    end

    Popup -->|chrome.runtime.sendMessage| BG
    BG -->|chrome.runtime.sendMessage| Offscreen
    Offscreen -->|window.postMessage| Iframe

    Iframe -->|window.parent.postMessage| Offscreen
    Offscreen -->|return| BG
    BG -->|return| Popup

    Iframe --> Auth
    Iframe --> Messages
    Auth --> Firebase
    Messages --> Firebase
    Firebase -->|SDK calls| FirebaseAuth
    Firebase -->|SDK calls| Firestore

    style Extension fill:#1e90ff,stroke:#333,stroke-width:2px,color:#fff
    style Dashboard fill:#32cd32,stroke:#333,stroke-width:2px,color:#fff
    style CloudServices fill:#ff6347,stroke:#333,stroke-width:2px,color:#fff
```

### 🔐 로그인 시퀀스 (Authentication Flow)

```mermaid
sequenceDiagram
    participant U as 👤 User
    participant Pop as Popup
    participant BG as Background
    participant Off as Offscreen
    participant Dash as Dashboard
    participant FB as Firebase

    U->>Pop: 1️⃣ 로그인 버튼
    Pop->>U: 2️⃣ Dashboard 새 탭 오픈

    BG->>Off: 3️⃣ ensureOffscreenDocument()
    Off->>BG: 4️⃣ OFFSCREEN_READY
    Note over BG: isOffscreenReady = true (캐싱)

    Dash->>Dash: 5️⃣ 확장 컨텍스트 감지
    Dash->>Off: 6️⃣ IFRAME_READY

    U->>Dash: 7️⃣ Google 로그인
    Dash->>FB: 8️⃣ signInWithPopup()
    FB-->>Dash: 9️⃣ ID Token + User

    Dash->>FB: 🔟 fetchCollections()
    FB-->>Dash: 1️⃣1️⃣ Collections

    Dash->>Off: 1️⃣2️⃣ LOGIN_SUCCESS
    Off->>Off: 1️⃣3️⃣ 저장 (chrome.storage)
    Off->>BG: 1️⃣4️⃣ 완료
    BG->>Pop: 1️⃣5️⃣ 상태 업데이트

    Pop->>Pop: 1️⃣6️⃣ 프로필 렌더링
    Pop-->>U: 1️⃣7️⃣ ✅ 로그인 완료

    Note over Dash,FB: Firebase SDK는 Iframe에서만 실행
    Note over BG,Off: PING 제거로 통신 횟수 감소
```

### 📚 북마크 저장 시퀀스 (Bookmark Saving)

```mermaid
sequenceDiagram
    participant U as 👤 User
    participant Pop as Popup
    participant BG as Background
    participant Off as Offscreen
    participant Dash as Dashboard
    participant FS as Firestore

    U->>Pop: 1️⃣ "북마크 저장" 클릭
    Pop->>Pop: 2️⃣ 페이지 정보 수집

    Pop->>BG: 3️⃣ SAVE_BOOKMARK
    Note over BG: performance.now() 시작

    alt isOffscreenReady === true
        BG->>Off: 4️⃣ 즉시 전송 (캐시 히트)
    else
        BG->>Off: 4️⃣ setupOffscreen 후 전송
    end

    Off->>Dash: 5️⃣ saveBookmark 요청
    Dash->>FS: 6️⃣ saveBookmarkDirect()
    FS-->>Dash: 7️⃣ ✅ Saved

    Dash->>Off: 8️⃣ BOOKMARK_SAVED
    Off->>BG: 9️⃣ 응답
    Note over BG: performance.now() 종료<br/>시간 측정 로그
    BG->>Pop: 🔟 최종 응답

    Pop->>Pop: 1️⃣1️⃣ 성공 토스트
    Pop-->>U: 1️⃣2️⃣ ✅ 완료

    Note over Off,Dash: 타임아웃: 10초
    Note over BG,Off: maxRetries: 1 (재시도 최소화)
```

### 📂 컬렉션 조회 (with Cache & Deduplication)

```mermaid
graph TD
    A["loadCollections()"] --> B{"캐시<br/>확인"}

    B -->|✅ 히트| C["chrome.storage.local<br/>에서 로드"]
    C --> D["UI 즉시 렌더링"]

    B -->|❌ 미스| E{"중복 요청<br/>확인"}
    E -->|진행 중| F["대기<br/>(requestDeduplication)"]
    F --> G["이전 요청 결과 공유"]
    G --> D

    E -->|신규| H["GET_COLLECTIONS<br/>요청"]
    H --> I["Background (캐시 확인)<br/>→ Offscreen<br/>→ Dashboard"]
    I --> J["Firestore 조회"]
    J --> K["응답 반환"]
    K --> L["캐시 저장<br/>chrome.storage"]
    L --> D

    D --> M["✅ 렌더링 완료"]

    style A fill:#87ceeb,stroke:#333,stroke-width:2px
    style C fill:#90ee90,stroke:#333,stroke-width:2px
    style E fill:#ff8c00,stroke:#333,stroke-width:2px
    style H fill:#ffd700,stroke:#333,stroke-width:2px
    style M fill:#32cd32,stroke:#333,stroke-width:2px,color:#fff
```

### 📤 메시지 타입 분류

```mermaid
graph LR
    subgraph Auth["🔐 인증"]
        A1["START_POPUP_AUTH"]
        A2["LOGIN_SUCCESS"]
        A3["LOGOUT_SUCCESS"]
        A4["LOGOUT_FIREBASE"]
        A5["IFRAME_READY"]
        A6["OFFSCREEN_READY"]
        A7["AUTH_ERROR"]
    end

    subgraph Collections["📂 컬렉션"]
        C1["GET_COLLECTIONS"]
        C2["COLLECTIONS_DATA"]
        C3["CREATE_COLLECTION"]
        C4["COLLECTION_CREATED"]
    end

    subgraph Bookmarks["📚 북마크"]
        B1["GET_BOOKMARKS"]
        B2["BOOKMARKS_DATA"]
        B3["SAVE_BOOKMARK"]
        B4["BOOKMARK_SAVED"]
    end

    subgraph Settings["⚙️ 설정"]
        S1["GET_NOTIFICATION_SETTINGS"]
        S2["NOTIFICATION_SETTINGS_DATA"]
    end

    style Auth fill:#87ceeb,stroke:#333,stroke-width:2px
    style Collections fill:#90ee90,stroke:#333,stroke-width:2px
    style Bookmarks fill:#ffd700,stroke:#333,stroke-width:2px
    style Settings fill:#dda0dd,stroke:#333,stroke-width:2px
```

### ⏱️ 타임아웃 전략

```mermaid
graph TD
    A["메시지 전송"] --> B["응답 대기"]
    B --> C{타임아웃<br/>초과?}

    C -->|NO| D["✅ 응답 수신"]
    D --> E["작업 완료"]

    C -->|YES| F{재시도<br/>횟수?}
    F -->|남음| G["⏳ 50ms 대기"]
    G --> H["재시도 전송"]
    H --> B

    F -->|모두 소진| I["❌ 에러 반환"]
    I --> J["Fallback 처리"]
    J --> E

    style A fill:#90ee90,stroke:#333,stroke-width:2px
    style D fill:#32cd32,stroke:#333,stroke-width:2px,color:#fff
    style I fill:#ff6347,stroke:#333,stroke-width:2px,color:#fff
```

**타임아웃 설정** (최적화됨):

| 작업        | 시간 | 재시도 | 비고             |
| ----------- | ---- | ------ | ---------------- |
| AUTH 팝업   | 60초 | -      | 사용자 입력 대기 |
| 컬렉션 조회 | 30초 | 1회    | 재시도 감소      |
| 북마크 저장 | 10초 | 1회    | 재시도 감소      |
| 설정 조회   | 15초 | 1회    | 재시도 감소      |
| iframe 준비 | 5초  | -      | 10초→5초 단축    |

**최적화 포인트**:

- ✅ Offscreen 상태 캐싱 (`isOffscreenReady`)
- ✅ PING 메시지 제거 (불필요한 통신 감소)
- ✅ 재시도 횟수 감소 (2회→1회)
- ✅ iframe 타임아웃 단축 (10초→5초)
- ✅ 성공 로그 제거 (콘솔 노이즈 감소)

### 🔑 핵심 통신 파일

**Extension 측**:

```
background/
  ├── auth.js          ← 인증 처리
  ├── bookmark.js      ← 북마크 관리
  ├── collection.js    ← 컬렉션 관리
  ├── context-menu.js  ← 컨텍스트 메뉴
  ├── events.js        ← 이벤트 리스너
  ├── firestore.js     ← Firestore 연동
  ├── messages.js      ← 메시지 핸들러
  ├── notifications.js ← 알림 처리
  ├── quick-mode.js    ← 빠른 저장 모드
  ├── state.js         ← 상태 관리
  └── utils.js         ← 유틸리티

popup/
  ├── auth.js          ← Popup 인증 로직
  ├── bookmark.js      ← Popup 북마크 로직
  ├── collection.js    ← Popup 컬렉션 로직
  ├── styles/          ← Popup 스타일
  └── ...              ← 기타 Popup 스크립트

background.js           ← Background Service Worker 진입점
popup.js                ← Popup 진입점
content-script.js       ← Content Script
```

**Dashboard 측**:

```
src/hooks/
  ├── useExtensionAuth.ts      ← 로그인 데이터 전송
  └── useExtensionMessage.ts   ← 요청 처리

src/utils/
  ├── extensionMessaging.ts    ← 메시지 타입 정의
  └── firestoreService.ts      ← Firestore 작업

src/
  └── firebase.ts              ← Firebase 초기화, 인증 처리
```

**주요 최적화 사항**:

- Background 모듈화: 기능별로 파일 분리하여 유지보수성 향상
- Firebase SDK 직접 연동: Extension에서 Firebase SDK 직접 사용
- 메시지 기반 통신: Background와 Popup 간 효율적인 메시지 전달
- 상태 관리 최적화: chrome.storage를 활용한 상태 캐싱
- 다국어 지원: locales 폴더를 통한 i18n 지원

## 🔍 문제 해결

### Chrome Extension 로드 실패

- `manifest.json` 문법 확인
- 권한 설정 확인
- 개발자 도구에서 에러 로그 확인

### Firebase 설정 오류

```bash
npx firebase login
npx firebase projects:list
```

### CORS 에러

- Firebase Hosting 도메인이 승인된 도메인에 추가되었는지 확인
- `manifest.json`의 `host_permissions` 확인

## 🔑 Firebase 프로젝트 설정

Firebase 콘솔에서 다음 항목들을 설정해주세요:

### 필수 설정

- ✅ Authentication (Google OAuth + Email/Password)
- ✅ Firestore Database (프로덕션 모드)
- ✅ Firebase Hosting (최소 1개 사이트)
- ✅ Service Account Key (Admin SDK용)

### 승인된 도메인 추가

- localhost (개발)
- your-firebase-hosting-domain.web.app (배포)
- your-custom-domain.com (커스텀 도메인)

### Firestore 보안 규칙

기본 규칙으로 시작하되, 배포 전 보안 규칙을 검토하세요.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 사용자만 자신의 데이터 접근 가능
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }
    match /bookmarks/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 🎯 개발 가이드

### 로컬 개발 환경 설정

```bash
# 1. 저장소 클론
git clone https://github.com/raincoat98/bookmarkle.git
cd bookmarkle

# 2. 의존성과 환경변수 설정
npm ci
npm run setup

# 3. 개발 서버 실행
npm run dev:all

# 또는 각각 실행:
npm run dev:dashboard   # 웹 대시보드 - http://localhost:3000
npm run dev:extension   # Extension 개발용 빌드
```

### Chrome Extension 개발

```bash
# 1. 빌드
npm run build:extension
# 또는
./scripts/build.sh my-extension

# 2. Chrome 확장 프로그램 페이지 열기
chrome://extensions

# 3. "개발자 모드" 활성화

# 4. "압축해제된 확장 프로그램 로드" 클릭
# bookmarkle-web-extension/dist 폴더 선택

# 5. 개발 중 변경사항 적용
# - 코드 수정 후 다시 빌드
# - chrome://extensions 페이지에서 "새로고침" 버튼 클릭
```

**주요 개발 파일**:

- `manifest.json` - Extension 설정 및 권한
- `background.js` - Background Service Worker 진입점
- `background/` - Service Worker 모듈 (인증, 북마크, 컬렉션 등)
- `popup/` - 팝업 UI 및 스크립트
- `content-script.js` - Content Script (웹페이지와의 통신)
- `libs/` - Firebase SDK (compat 버전)

### 주요 기여 지침

1. **브랜치**: feature/BMK-xxx 형식 사용
2. **커밋 메시지**: 한글 또는 영어, 명확하게 작성
3. **테스트**: PR 전에 빌드 및 기능 테스트 필수
4. **환경변수**: .env 파일은 절대 커밋하지 말 것

## 📞 지원

문제가 발생하면:

1. [GitHub Issues](https://github.com/raincoat98/bookmarkle/issues) 확인
2. 새 이슈 생성 (상세한 설명 포함)
3. 개발팀에 문의

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다. [LICENSE](LICENSE) 파일 참고.

---

**Made with ❤️ by 북마클 개발팀**
