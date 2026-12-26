/**
 * Packs the finished site into one HTML file that opens by itself, for passing a preview around.
 * The site does not use it. Run after a build: node tools/one-file.mjs [out.html]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const site = join(import.meta.dirname, '../..'),
  out = process.argv[2] ?? 'preview.html';
const TYPES = {
  webp: 'image/webp',
  mp4: 'video/mp4',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  png: 'image/png',
  bin: 'application/octet-stream',
};
const read = (p) => readFileSync(join(site, p), 'utf8');
const data = (p) => `data:${TYPES[p.split('.').pop()]};base64,${readFileSync(join(site, p)).toString('base64')}`;
const files = {};
for (const d of ['img', 'video', 'face', 'jagi'])
  for (const f of readdirSync(join(site, 'media', d)))
    if (TYPES[f.split('.').pop()]) files[`${d}/${f}`] = data(`media/${d}/${f}`);
let js = '';
const html = read('index.html')
  // the policy only allows files next to the page, and here there are none
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\s*/, '')
  .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, p) => `<style>${read(p)}</style>`)
  .replace(/<link rel="(?:preload|modulepreload|apple-touch-icon|canonical)"[^>]*>\s*/g, '')
  .replace('./media/favicon.svg', data('media/favicon.svg'))
  .replace('./media/font/archivo.woff2', data('media/font/archivo.woff2'))
  .replace(/src="\.\/media\/(img\/[^"]+)"/g, (_, p) => `src="${files[p]}"`)
  .replace(/url\(\.\/media\/(img\/[^)]+)\)/g, (_, p) => `url(${files[p]})`)
  .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, p) => {
    js += read(p);
    return '';
  })
  .replace(
    '</body>',
    () =>
      `<script>window.__files=${JSON.stringify(files)}</script>\n<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>\n</body>`,
  );
writeFileSync(out, html);
console.log(out, (html.length / 1048576).toFixed(1), 'MB');
