import { copyFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const root = dirname(fileURLToPath(import.meta.url));

function extensionConfig(mode) {
  const env = loadEnv(mode, root, ["FIREBASE_", "VITE_FIREBASE_", "SIGNIN_POPUP_URL"]);
  const key = env.FIREBASE_API_KEY ?? env.VITE_FIREBASE_API_KEY;
  const project = env.FIREBASE_PROJECT_ID ?? env.VITE_FIREBASE_PROJECT_ID;
  // Use the dashboard pair together, never mix credentials from different projects.
  const shared = key === undefined && project === undefined
    ? loadEnv(mode, resolve(root, "../bookmarkle-web-dashboard"), "VITE_FIREBASE_")
    : {};
  const apiKey = key ?? shared.VITE_FIREBASE_API_KEY;
  const projectId = project ?? shared.VITE_FIREBASE_PROJECT_ID;
  if (!apiKey?.trim() || !projectId?.trim()) {
    throw new Error("확장 빌드에 Firebase API Key와 Project ID가 필요합니다. npm run setup을 실행하세요.");
  }
  const popup = new URL(env.SIGNIN_POPUP_URL || "https://www.bookmarkle.app/signin-popup");
  popup.searchParams.set("extension", "true");
  return {
    __SIGNIN_POPUP_URL__: JSON.stringify(popup.href),
    __FIREBASE_PROJECT_ID__: JSON.stringify(projectId),
    __FIREBASE_API_KEY__: JSON.stringify(apiKey),
  };
}

const extensionAssets = {
  name: "extension-assets",
  writeBundle({ dir }, bundle) {
    // Manifest V3 loads the worker, popup and content script as classic scripts.
    for (const file of Object.values(bundle)) {
      if (file.type === "chunk" && (file.imports.length || file.dynamicImports.length || file.exports.length)) {
        throw new Error(`${file.fileName}: 확장 스크립트는 독립 실행 번들이어야 합니다.`);
      }
    }
    const manifest = JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8"));
    const styles = readdirSync(resolve(root, "popup/styles")).filter(name => name.endsWith(".css"));
    const assets = [
      "manifest.json", "popup.html", "lucide.js", "options.html", "options.css", "options.js",
      "newtab.html", "newtab.js", "locales/ko.json", "locales/en.json", "locales/ja.json",
      ...styles.map(name => `popup/styles/${name}`), ...Object.values(manifest.icons),
    ];
    for (const file of assets) {
      const dest = resolve(dir, file);
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(resolve(root, file), dest);
    }
  },
};

export default defineConfig(({ mode }) => ({
  define: extensionConfig(mode),
  publicDir: false,
  build: {
    modulePreload: false,
    minify: "terser",
    terserOptions: { compress: { passes: 2 } },
    rollupOptions: {
      input: {
        background: resolve(root, "background.js"),
        popup: resolve(root, "popup.js"),
        "content-script": resolve(root, "content-script.js"),
      },
      output: { entryFileNames: "[name].js" },
    },
  },
  plugins: [extensionAssets],
}));
