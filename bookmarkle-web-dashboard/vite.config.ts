import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-firebase": [
            "firebase/app",
            "firebase/auth",
            "firebase/firestore",
          ],
          "vendor-dnd": [
            "@dnd-kit/core",
            "@dnd-kit/sortable",
            "@dnd-kit/utilities",
          ],
          "vendor-motion": ["framer-motion"],
          "vendor-toast": ["react-hot-toast"],
          "vendor-i18n": ["react-i18next", "i18next"],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
  plugins: [
    {
      name: "require-firebase-config",
      apply: "build",
      configResolved({ env }) {
        const missing = [
          "VITE_FIREBASE_API_KEY",
          "VITE_FIREBASE_AUTH_DOMAIN",
          "VITE_FIREBASE_PROJECT_ID",
          "VITE_FIREBASE_APP_ID",
        ].filter((name) => !env[name]?.trim());
        if (missing.length) {
          throw new Error(`Firebase 설정 누락: ${missing.join(", ")}. 대시보드 .env.local 또는 빌드 환경을 확인하세요.`);
        }
      },
    },
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/*.png"],
      manifest: {
        name: "북마클",
        short_name: "북마클",
        description: "원하는 웹페이지를 한 번에 저장하고 간편하게 관리하는 나만의 책갈피",
        theme_color: "#7c3aed",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait-primary",
        start_url: "/",
        scope: "/",
        lang: "ko",
        share_target: {
          action: "/bookmarks",
          method: "GET",
          params: {
            title: "share_title",
            text: "share_text",
            url: "share_url",
          },
        },
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // 4MB
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        globIgnores: ["og-image.png"],
        // 즉시 활성화: 새 SW가 설치되면 대기 없이 바로 적용
        skipWaiting: true,
        clientsClaim: true,
        // 정적 자산 외 캐시 정리
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "firebase-cache",
              networkTimeoutSeconds: 10,
            },
          },
          {
            urlPattern: /^https:\/\/openweathermap\.org\/.*/i,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "weather-cache" },
          },
          {
            urlPattern: /^https:\/\/.*\.google(apis)?\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-cache" },
          },
        ],
      },
    }),
  ],
});
