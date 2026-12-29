import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const web = new URL('../bookmarkle-web-dashboard/public/', import.meta.url);
const extension = new URL('../bookmarkle-web-extension/', import.meta.url);
const mark = readFileSync(new URL('icons/icon.svg', web), 'utf8');
const small = readFileSync(new URL('favicon.svg', web), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('manifest.json', extension), 'utf8'));

function render(svg, file, width, height = width) {
  execFileSync('rsvg-convert', ['-w', String(width), '-h', String(height), '-o', fileURLToPath(file)], { input: svg });
}

for (const [size, path] of Object.entries(manifest.icons)) {
  render(size === '16' ? small : mark, new URL(path, extension), size);
}
render(mark, new URL('icons/bookmark.png', extension), 400);
render(mark, new URL('icons/favicon-32.png', web), 32);

// The mark uses a 512px canvas. Android masks must leave the central 80% circle intact.
function tile(scale, radius = 0) {
  const inset = 256 * (1 - scale);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="${radius}" fill="#f5f3ff"/>
    <g transform="translate(${inset} ${inset}) scale(${scale})">${mark}</g>
  </svg>`;
}

for (const size of [192, 512]) {
  render(tile(0.72, 112), new URL(`icons/icon-${size}.png`, web), size);
}
render(tile(0.64), new URL('icons/maskable-512.png', web), 512);
render(tile(0.72), new URL('icons/apple-touch-icon.png', web), 180);
// Android uses only the badge's alpha channel.
render(small, new URL('icons/badge-96.png', web), 96);

const card = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f5f3ff"/>
  <g transform="translate(310 176) scale(.34)">${mark}</g>
  <g font-family="Nanum Gothic" text-anchor="middle">
    <text x="676" y="310" font-size="132" font-weight="800" letter-spacing="3" fill="#19172b">북마클</text>
    <text x="600" y="434" font-size="42" font-weight="bold" letter-spacing="-1" fill="#514d67">다시 보고 싶은 링크를 한곳에</text>
  </g>
</svg>`;
render(card, new URL('og-image.png', web), 1200, 630);
