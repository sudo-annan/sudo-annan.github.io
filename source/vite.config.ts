import { createHash } from 'node:crypto';
import { cpSync, createReadStream, existsSync, rmSync, statSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { facts, page } from './src/render/page.ts';

/** The finished site goes to the top of the repository, where GitHub Pages looks for it. */
const SITE = join(import.meta.dirname, '..');
const TYPES: Record<string, string> = {
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  woff2: 'font/woff2',
  bin: 'application/octet-stream',
};

/** The one typeface. It stands in the page itself, so the browser fetches it before the styles arrive. */
const FONT =
  "<style>@font-face{font-family:Archivo;src:url('./media/font/archivo.woff2') format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:swap}</style>";

/** Puts the text of the site into index.html, so it can be read before any script runs. */
const words = (): Plugin => ({
  name: 'words',
  transformIndexHtml: (html) =>
    html
      .replace('<!--page-->', page)
      .replace('</head>', `${FONT}\n<script type="application/ld+json">${facts.person}</script>\n</head>`),
});

/** Copies the finished page and its scripts to the top of the repository. */
const place = (): Plugin => ({
  name: 'place',
  apply: 'build',
  closeBundle() {
    const from = join(import.meta.dirname, 'dist');
    // every build gives the files in assets/ a new name, so the old ones go first
    rmSync(join(SITE, 'assets'), { recursive: true, force: true });
    cpSync(join(from, 'assets'), join(SITE, 'assets'), { recursive: true });
    cpSync(join(from, 'index.html'), join(SITE, 'index.html'));
    console.log('Copied to the top of the repository. Commit index.html and assets/ together with your change.');
  },
});

/** Pictures and films live in ../media. The finished site finds them there, and so does the development server. */
const media = (): Plugin => ({
  name: 'media',
  configureServer: (server) => {
    server.middlewares.use('/media', (req, res, next) => {
      const path = normalize(join(SITE, 'media', decodeURIComponent((req.url ?? '/').split('?')[0]!)));
      if (!path.startsWith(join(SITE, 'media')) || !existsSync(path) || !statSync(path).isFile()) return next();
      res.setHeader('Content-Type', TYPES[path.split('.').pop()!] ?? 'text/plain');
      createReadStream(path).pipe(res);
    });
  },
});

/**
 * GitHub Pages cannot send security headers, so the finished page carries its own policy. It may only run the scripts
 * in this repository and only talk to its own address, which also keeps the promise that the chat stays in the page.
 */
const policy = (): Plugin => ({
  name: 'policy',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const own = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
        (m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`,
      );
      const rules = [
        "default-src 'none'",
        `script-src 'self' ${own.join(' ')}`.trim(),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "font-src 'self'",
        "connect-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ].join('; ');
      return html.replace(
        '<meta name="viewport"',
        `<meta http-equiv="Content-Security-Policy" content="${rules}">\n<meta name="viewport"`,
      );
    },
  },
});

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [words(), media(), policy(), place()],
  build: {
    target: 'es2022',
    // The CSS minifier folds font-stretch into the font shorthand, which browsers then reject.
    cssMinify: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 300,
  },
});
