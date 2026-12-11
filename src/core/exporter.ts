/**
 * BananaTCG Exporter (TypeScript):
 *   1. Single-file self-contained offline HTML (`exportSingleFileHtml`)
 *   2. Portable `.tcg3d.zip` archive pack/unpack (`packCardArchive`, `unpackCardArchive`)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import type { CardManifest } from './types.js';
import type { Locale } from '../i18n/translations.js';
import { buildStandaloneCardHtml } from '../viewer/standalone-html.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveViewerBundlePath(): string {
  const candidates = [
    path.resolve(__dirname, '../viewer/banana-tcg.js'),
    path.resolve(__dirname, '../../dist/viewer/banana-tcg.js'),
    path.resolve(process.cwd(), 'dist/viewer/banana-tcg.js'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Viewer bundle dist/viewer/banana-tcg.js not found. Run `npm run build` first.');
}

function fileToDataUri(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

export function loadInlinedCardPayload(cardDir: string): CardManifest {
  const manifestPath = path.join(cardDir, 'card.manifest.json');
  if (!fs.existsSync(manifestPath)) throw new Error('Missing card.manifest.json in directory.');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as CardManifest;
  const cloned = structuredClone(manifest);

  if (cloned.backImage) {
    const backPath = path.join(cardDir, cloned.backImage);
    if (fs.existsSync(backPath)) cloned.backDataUri = fileToDataUri(backPath);
  }
  if (cloned.extendedArtImage) {
    const extPath = path.join(cardDir, cloned.extendedArtImage);
    if (fs.existsSync(extPath)) cloned.extendedArtDataUri = fileToDataUri(extPath);
  }

  if (cloned.mode === 'gbuffer') {
    const sheetPath = path.join(cardDir, cloned.sheet || 'gbuffer_2x2.png');
    if (!fs.existsSync(sheetPath)) throw new Error(`Missing G-Buffer sheet: ${cloned.sheet || 'gbuffer_2x2.png'}`);
    cloned.sheetDataUri = fileToDataUri(sheetPath);
  } else if (cloned.mode === 'diorama') {
    if (cloned.original) {
      const origPath = path.join(cardDir, cloned.original);
      if (fs.existsSync(origPath)) cloned.originalDataUri = fileToDataUri(origPath);
    }
    cloned.layers = (cloned.layers || []).map((layer) => {
      const lp = path.join(cardDir, layer.file);
      if (!fs.existsSync(lp)) throw new Error(`Missing diorama layer file: ${layer.file}`);
      return { ...layer, dataUri: fileToDataUri(lp) };
    });
  }
  return cloned;
}

export function exportSingleFileHtml(
  cardDir: string,
  options: { outputPath?: string; title?: string; locale?: Locale } = {}
): string {
  const payload = loadInlinedCardPayload(cardDir);
  const viewerSrc = fs.readFileSync(resolveViewerBundlePath(), 'utf8');
  const html = buildStandaloneCardHtml(payload, viewerSrc, {
    title: options.title || payload.title || 'BananaTCG 3D Card',
    locale: options.locale,
  });

  if (options.outputPath) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(options.outputPath, html, 'utf8');
  }
  return html;
}

export function packCardArchive(cardDir: string): Buffer {
  const manifestPath = path.join(cardDir, 'card.manifest.json');
  if (!fs.existsSync(manifestPath)) throw new Error('Cannot pack archive: card.manifest.json not found.');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as CardManifest;
  const files: Record<string, Uint8Array> = {
    'card.manifest.json': strToU8(JSON.stringify(manifest, null, 2)),
  };

  const addIfExists = (rel?: string | null) => {
    if (!rel) return;
    const full = path.join(cardDir, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      files[rel.replace(/\\/g, '/')] = new Uint8Array(fs.readFileSync(full));
    }
  };

  addIfExists('prompts.md');
  addIfExists('prompts.json');
  addIfExists(manifest.backImage);
  addIfExists(manifest.extendedArtImage);

  if (manifest.mode === 'gbuffer') {
    addIfExists(manifest.sheet || 'gbuffer_2x2.png');
    addIfExists('albedo.png');
    addIfExists('depth_smooth.png');
    addIfExists('normal.png');
    addIfExists('mask.png');
    addIfExists('_verify_alignment.png');
  } else if (manifest.mode === 'diorama') {
    addIfExists(manifest.original);
    addIfExists(manifest.qaComposite);
    for (const layer of manifest.layers || []) addIfExists(layer.file);
  }

  return Buffer.from(zipSync(files, { level: 6 }));
}

export function unpackCardArchive(zipBuffer: Buffer | Uint8Array, outDir: string): CardManifest {
  const entries = unzipSync(new Uint8Array(zipBuffer));
  fs.mkdirSync(outDir, { recursive: true });
  const resolvedRoot = path.resolve(outDir);

  for (const [entryName, data] of Object.entries(entries)) {
    const normalized = entryName.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!normalized || normalized.endsWith('/')) continue;
    const targetPath = path.resolve(resolvedRoot, normalized);
    if (!targetPath.startsWith(resolvedRoot + path.sep) && targetPath !== resolvedRoot) {
      throw new Error(`Unsafe archive path rejected: ${entryName}`);
    }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, Buffer.from(data));
  }

  if (!entries['card.manifest.json']) throw new Error('Archive is missing card.manifest.json');
  return JSON.parse(strFromU8(entries['card.manifest.json'])) as CardManifest;
}
