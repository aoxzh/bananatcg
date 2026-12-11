/**
 * BananaTCG Standalone BYOK Studio Server (Strict TypeScript, Pure Node HTTP + SSE)
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import type { ApiProviderMode, CardManifest, ThinkingLevel } from '../core/types.js';
import {
  exportSingleFileHtml,
  packCardArchive,
  renderTcgCardPipeline,
  sanitizeErrorMessage,
  unpackCardArchive,
} from '../core/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const STUDIO_DIR = path.join(ROOT, 'dist/studio');
const VIEWER_DIR = path.join(ROOT, 'dist/viewer');
const DEMOS_DIR = path.join(ROOT, 'demos');
const TASKS_DIR = path.join(ROOT, 'tasks');
const LOCAL_SAMPLES_OUT = path.join(ROOT, 'local-samples/rendered');

function loadEnv(): void {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
}

loadEnv();

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function sendJson(res: http.ServerResponse, status: number, data: unknown): void {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function serveStaticFile(res: http.ServerResponse, baseDir: string, relPath: string): void {
  const safeRel = decodeURIComponent(relPath).replace(/^\/+/, '');
  const full = path.resolve(baseDir, safeRel);
  const rootResolved = path.resolve(baseDir);
  if (!full.startsWith(rootResolved + path.sep) && full !== rootResolved) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(full).pipe(res);
}

async function readBodyBuffer(req: http.IncomingMessage, maxBytes = 25 * 1024 * 1024): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) throw new Error('Payload too large (max 25 MB).');
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

function listCards() {
  const sources = [];
  if (fs.existsSync(LOCAL_SAMPLES_OUT)) {
    sources.push({ source: 'local', root: LOCAL_SAMPLES_OUT, urlPrefix: '/local-rendered' });
  }
  sources.push(
    { source: 'tasks', root: TASKS_DIR, urlPrefix: '/tasks' },
    { source: 'demos', root: DEMOS_DIR, urlPrefix: '/demos' }
  );

  const out: Array<{
    id: string;
    source: string;
    slug: string;
    title: string;
    mode: string;
    foilMode: string;
    layerCount: number;
    hasExtendedArt: boolean;
    manifestUrl: string;
  }> = [];

  for (const { source, root, urlPrefix } of sources) {
    if (!fs.existsSync(root)) continue;
    const entries = fs.readdirSync(root, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const dirent of entries) {
      if (!dirent.isDirectory()) continue;
      const manifestPath = path.join(root, dirent.name, 'card.manifest.json');
      if (!fs.existsSync(manifestPath)) continue;
      try {
        const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as CardManifest;
        out.push({
          id: `${source}/${dirent.name}`,
          source,
          slug: dirent.name,
          title: m.title || dirent.name,
          mode: m.mode || 'gbuffer',
          foilMode: String(m.params?.foilMode || 'sar-etch'),
          layerCount: m.mode === 'diorama' ? m.layers.length : 1,
          hasExtendedArt: Boolean(m.extendedArtImage),
          manifestUrl: `${urlPrefix}/${encodeURIComponent(dirent.name)}/card.manifest.json`,
        });
      } catch {
        // skip malformed manifest
      }
    }
  }
  return out;
}

function resolveCardDir(source: string, slug: string): string | null {
  const cleanSlug = path.basename(slug);
  const base =
    source === 'demos' ? DEMOS_DIR : source === 'tasks' ? TASKS_DIR : source === 'local' ? LOCAL_SAMPLES_OUT : null;
  if (!base) return null;
  const full = path.join(base, cleanSlug);
  return fs.existsSync(path.join(full, 'card.manifest.json')) ? full : null;
}

function makeSlug(title: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const ts = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const clean = String(title || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'card';
  return `${ts}_${clean}`;
}

export function createStudioServer(): http.Server {
  return http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          hasServerKey: Boolean(process.env.GEMINI_API_KEY || process.env.BANANATCG_RELAY_API_KEY),
          defaultProvider: process.env.BANANATCG_PROVIDER || 'google',
        });
      }

      if (pathname === '/api/cards' && req.method === 'GET') {
        return sendJson(res, 200, { cards: listCards() });
      }

      if (pathname === '/api/generate' && req.method === 'POST') {
        const rawBuf = await readBodyBuffer(req);
        const body = JSON.parse(rawBuf.toString('utf8')) as {
          imageDataUri?: string;
          backDataUri?: string;
          mode?: 'paper-relief' | 'gbuffer' | 'diorama';
          title?: string;
          foilMode?: string;
          slab?: string;
          backStyle?: string;
          imageSize?: '1K' | '2K' | '4K';
          thinkingLevel?: ThinkingLevel;
          hardMaskInpaint?: boolean;
          size?: number;
          useVisionPlanner?: boolean;
          upscaleSource?: boolean;
          generateExtendedArt?: boolean;
          preferNativeOneShotLayers?: boolean;
          provider?: ApiProviderMode;
          baseUrl?: string;
          imageModel?: string;
          visionModel?: string;
        };

        const apiKey = String(req.headers['x-api-key'] || '').trim();
        const provider = (String(req.headers['x-api-provider'] || body.provider || '').trim() || undefined) as ApiProviderMode | undefined;
        const baseUrl = String(req.headers['x-api-base-url'] || body.baseUrl || '').trim() || undefined;
        const imageModel = String(req.headers['x-image-model'] || body.imageModel || '').trim() || undefined;
        const visionModel = String(req.headers['x-vision-model'] || body.visionModel || '').trim() || undefined;

        if (!body.imageDataUri) return sendJson(res, 400, { error: 'Missing imageDataUri.' });
        const b64Match = String(body.imageDataUri).match(/^data:[^;]+;base64,(.+)$/);
        if (!b64Match) return sendJson(res, 400, { error: 'Invalid imageDataUri format.' });
        const imgBuf = Buffer.from(b64Match[1], 'base64');

        let backBuf: Buffer | null = null;
        if (body.backDataUri) {
          const bm = String(body.backDataUri).match(/^data:[^;]+;base64,(.+)$/);
          if (bm) backBuf = Buffer.from(bm[1], 'base64');
        }

        const slug = makeSlug(body.title || 'tcg-card');
        const outDir = path.join(TASKS_DIR, slug);

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });

        const sendEvent = (event: string, payload: unknown) => {
          res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
        };

        try {
          const result = await renderTcgCardPipeline({
            inputBuffer: imgBuf,
            backBuffer: backBuf,
            outputDir: outDir,
            mode: body.mode === 'gbuffer' || body.mode === 'diorama' ? body.mode : 'paper-relief',
            title: body.title || 'TCG Card',
            providerConfig: {
              ...(provider ? { provider } : {}),
              ...(apiKey ? { apiKey } : {}),
              ...(baseUrl ? { baseUrl } : {}),
              ...(imageModel ? { imageModel } : {}),
              ...(visionModel ? { visionModel } : {}),
            },
            imageSize: body.imageSize === '4K' ? '4K' : body.imageSize === '2K' ? '2K' : '1K',
            thinkingLevel: body.thinkingLevel || 'high',
            hardMaskInpaint: body.hardMaskInpaint !== false,
            size: Number(body.size || 640),
            foilMode: body.foilMode || '',
            slab: body.slab || 'none',
            backStyle: body.backStyle || 'dtcg-main',
            useVisionPlanner: body.useVisionPlanner !== false,
            upscaleSource: Boolean(body.upscaleSource),
            generateExtendedArt: Boolean(body.generateExtendedArt),
            preferNativeOneShotLayers: body.preferNativeOneShotLayers !== false,
            exportHtml: true,
            onProgress: (ev) => sendEvent('progress', ev),
          });

          sendEvent('done', {
            id: `tasks/${slug}`,
            source: 'tasks',
            slug,
            title: result.manifest.title,
            mode: result.manifest.mode,
            manifestUrl: `/tasks/${encodeURIComponent(slug)}/card.manifest.json`,
          });
        } catch (err) {
          sendEvent('error', { message: sanitizeErrorMessage(err, apiKey) });
        }
        res.end();
        return;
      }

      if (pathname === '/api/import-zip' && req.method === 'POST') {
        const zipBuf = await readBodyBuffer(req);
        const slug = makeSlug('imported');
        const outDir = path.join(TASKS_DIR, slug);
        const manifest = unpackCardArchive(zipBuf, outDir);
        return sendJson(res, 200, {
          id: `tasks/${slug}`,
          source: 'tasks',
          slug,
          title: manifest.title || slug,
          mode: manifest.mode || 'gbuffer',
          manifestUrl: `/tasks/${encodeURIComponent(slug)}/card.manifest.json`,
        });
      }

      const exportMatch = pathname.match(/^\/api\/export\/(demos|tasks|local)\/([^/]+)\/(html|zip)$/);
      if (exportMatch && req.method === 'GET') {
        const [, source, rawSlug, fmt] = exportMatch;
        const slug = decodeURIComponent(rawSlug);
        const cardDir = resolveCardDir(source, slug);
        if (!cardDir) return sendJson(res, 404, { error: 'Card not found' });

        if (fmt === 'html') {
          const html = exportSingleFileHtml(cardDir);
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Disposition': `attachment; filename="${slug}-bananatcg.html"`,
          });
          res.end(html);
          return;
        }
        const zip = packCardArchive(cardDir);
        res.writeHead(200, {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="${slug}.tcg3d.zip"`,
        });
        res.end(zip);
        return;
      }

      // Static routing
      if (pathname === '/' || pathname === '/index.html') return serveStaticFile(res, STUDIO_DIR, 'index.html');
      if (pathname.startsWith('/viewer/')) return serveStaticFile(res, VIEWER_DIR, pathname.slice('/viewer/'.length));
      if (pathname.startsWith('/dist/viewer/')) return serveStaticFile(res, VIEWER_DIR, pathname.slice('/dist/viewer/'.length));
      if (pathname.startsWith('/demos/')) return serveStaticFile(res, DEMOS_DIR, pathname.slice('/demos/'.length));
      if (pathname.startsWith('/tasks/')) return serveStaticFile(res, TASKS_DIR, pathname.slice('/tasks/'.length));
      if (pathname.startsWith('/local-rendered/') && fs.existsSync(LOCAL_SAMPLES_OUT)) {
        return serveStaticFile(res, LOCAL_SAMPLES_OUT, pathname.slice('/local-rendered/'.length));
      }
      if (pathname === '/logo.svg') return serveStaticFile(res, path.join(ROOT, 'assets'), 'logo.svg');
      return serveStaticFile(res, STUDIO_DIR, pathname);
    } catch (err) {
      return sendJson(res, 500, { error: sanitizeErrorMessage(err) });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 4390);
  const host = process.env.HOST || '127.0.0.1';
  const server = createStudioServer();
  server.listen(port, host, () => {
    console.log(`\n  BananaTCG 3D Studio running at http://${host}:${port}\n`);
  });
}
