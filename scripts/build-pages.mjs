#!/usr/bin/env node
/**
 * Builds the 100% pure-frontend static GitHub Pages bundle into `dist-pages/`.
 * Contains ONLY client-side Studio assets, zero-dep WebGL viewer, and 100% original demos —
 * zero backend server, zero secrets, zero private local samples.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(ROOT, 'dist-pages');

if (!fs.existsSync(path.join(DIST, 'studio/studio.js')) || !fs.existsSync(path.join(DIST, 'viewer/banana-tcg.js'))) {
  throw new Error('Missing dist/ artifacts. Run `npm run build` first.');
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'viewer'), { recursive: true });

// 1. Static Studio index.html with explicit `bananatcg-static` meta tag (zero /api/* requests)
const rawHtml = fs.readFileSync(path.join(DIST, 'studio/index.html'), 'utf8');
const staticHtml = rawHtml.replace(
  '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <meta name="bananatcg-static" content="true" />'
);
fs.writeFileSync(path.join(OUT, 'index.html'), staticHtml, 'utf8');

// 2. Studio CSS/JS, Logo, Zero-Dep Viewer
fs.copyFileSync(path.join(DIST, 'studio/studio.css'), path.join(OUT, 'studio.css'));
fs.copyFileSync(path.join(DIST, 'studio/studio.js'), path.join(OUT, 'studio.js'));
fs.copyFileSync(path.join(ROOT, 'assets/logo.svg'), path.join(OUT, 'logo.svg'));
fs.copyFileSync(path.join(DIST, 'viewer/banana-tcg.js'), path.join(OUT, 'viewer/banana-tcg.js'));

// 3. Built-in 100% original demo cards (Chrono Astralis + Solaria Seraphim)
fs.cpSync(path.join(ROOT, 'demos'), path.join(OUT, 'demos'), { recursive: true });
// Fix standalone demos/index.html relative viewer path if opened under /demos/
const demosIndex = path.join(OUT, 'demos/index.html');
if (fs.existsSync(demosIndex)) {
  const dHtml = fs.readFileSync(demosIndex, 'utf8').replaceAll('../dist/viewer/banana-tcg.js', '../viewer/banana-tcg.js');
  fs.writeFileSync(demosIndex, dHtml, 'utf8');
}

// 4. Disable Jekyll so underscore files / clean assets serve directly
fs.writeFileSync(path.join(OUT, '.nojekyll'), '', 'utf8');

console.log('Built pure-frontend GitHub Pages static site into dist-pages/');
