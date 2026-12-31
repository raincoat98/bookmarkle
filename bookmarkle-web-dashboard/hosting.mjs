import { readFileSync } from 'node:fs';
import { loadEnv } from 'vite';

const project = JSON.parse(readFileSync('.firebaserc', 'utf8')).projects.default;
const site = new URL(process.env.DASHBOARD_URL || 'https://www.bookmarkle.app');
const entry = readFileSync('dist/index.html', 'utf8').match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1];
if (!entry) throw new Error('대시보드 진입 파일을 찾을 수 없습니다.');

async function get(url, headers) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} 응답 오류: HTTP ${response.status}`);
  return response;
}

if (process.argv[2] === 'check') {
  const env = loadEnv('production', process.cwd(), 'VITE_FIREBASE_');
  if (!project || env.VITE_FIREBASE_PROJECT_ID !== project) {
    throw new Error('Firebase 프로젝트가 .firebaserc의 배포 대상과 다릅니다.');
  }
  const bundle = readFileSync(`dist${entry}`, 'utf8');
  for (const key of ['API_KEY', 'APP_ID', 'PROJECT_ID', 'AUTH_DOMAIN']) {
    const value = env[`VITE_FIREBASE_${key}`];
    if (!value || !bundle.includes(value)) throw new Error(`번들에서 Firebase ${key} 설정을 확인할 수 없습니다.`);
  }
  const response = await get('https://identitytoolkit.googleapis.com/v1/projects', {
    'X-Goog-Api-Key': env.VITE_FIREBASE_API_KEY,
    Referer: site.href,
  });
  const auth = await response.json();
  if (auth.projectId !== env.VITE_FIREBASE_APP_ID.split(':')[1] || !auth.authorizedDomains.includes(site.hostname)) {
    throw new Error('Firebase Auth 프로젝트 번호 또는 승인된 도메인이 배포 대상과 다릅니다.');
  }
  console.log(project);
} else if (process.argv[2] === 'verify') {
  const [html, worker, bundle] = await Promise.all(
    ['/', '/sw.js', entry].map(async path => (await get(site.origin + path)).text())
  );
  if (!html.includes(entry) || !worker.includes(entry.slice(1)) || bundle !== readFileSync(`dist${entry}`, 'utf8')) {
    throw new Error('배포 후 Hosting의 HTML 또는 서비스 워커가 새 번들을 가리키지 않습니다.');
  }
  console.log(`배포 확인: ${site.origin}${entry}`);
} else {
  throw new Error('사용법: node hosting.mjs check|verify');
}
