/**
 * BananaTCG Antigravity MCP App Server (Strict TypeScript)
 *
 * Exposes interactive 3D TCG card viewing directly inside Antigravity's
 * side pane (`aux_pane`), sidebar (`global`), or inline conversation cards.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import type { CardManifest } from '../core/types.js';
import { exportSingleFileHtml, loadInlinedCardPayload } from '../core/exporter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_HTML_PATH = path.join(__dirname, 'ui/viewer-app.html');
const APP_URI = 'ui://bananatcg/viewer.html';

interface CardEntry {
  id: string;
  title: string;
  mode: string;
  source: string;
  foilMode: string;
  slab: string;
  layerCount: number;
  dir: string;
}

function parseDataDirArg(): string {
  const arg = process.argv.find((a) => a.startsWith('--data-dir='));
  return arg ? arg.slice('--data-dir='.length) : path.join(PLUGIN_ROOT, 'tasks');
}

const DATA_DIR = parseDataDirArg();
const cardRegistry = new Map<string, CardEntry>();

function slugify(str: string): string {
  return String(str || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'card';
}

function registerCardDir(cardDir: string, sourceLabel = 'workspace'): CardEntry | null {
  const resolved = path.resolve(cardDir);
  const manifestPath = path.join(resolved, 'card.manifest.json');
  if (!fs.existsSync(manifestPath)) return null;
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as CardManifest;
    const baseId = slugify(`${sourceLabel}-${path.basename(resolved)}`);
    const entry: CardEntry = {
      id: baseId,
      title: manifest.title || path.basename(resolved),
      mode: manifest.mode || 'gbuffer',
      source: sourceLabel,
      foilMode: String(manifest.params?.foilMode || 'sar-etch'),
      slab: String(manifest.params?.slab || 'none'),
      layerCount: manifest.mode === 'diorama' ? manifest.layers.length : 1,
      dir: resolved,
    };
    cardRegistry.set(baseId, entry);
    return entry;
  } catch {
    return null;
  }
}

function scanKnownRoots(): void {
  const scanDirs = [
    { root: path.join(PLUGIN_ROOT, 'demos'), source: 'demo' },
    { root: path.join(process.cwd(), 'tasks'), source: 'task' },
    { root: path.join(process.cwd(), 'demos'), source: 'demo' },
    { root: DATA_DIR, source: 'data' },
  ];
  for (const { root, source } of scanDirs) {
    if (!root || !fs.existsSync(root)) continue;
    try {
      for (const dirent of fs.readdirSync(root, { withFileTypes: true })) {
        if (dirent.isDirectory()) registerCardDir(path.join(root, dirent.name), source);
      }
    } catch {
      // ignore unreadable directories
    }
  }
}

function getCardSummaries() {
  scanKnownRoots();
  return Array.from(cardRegistry.values()).map(({ id, title, mode, source, foilMode, slab, layerCount }) => ({
    id, title, mode, source, foilMode, slab, layerCount,
  }));
}

function readViewerHtml(): string {
  const overridePath = process.env.BANANATCG_APP_HTML;
  const target = overridePath && fs.existsSync(overridePath) ? overridePath : DEFAULT_HTML_PATH;
  if (!fs.existsSync(target)) {
    return `<!doctype html><html><body style="font-family:system-ui;padding:20px;color:#e2e8f0;background:#0b1020;">
      <h3>BananaTCG UI bundle not built</h3>
      <p>Run <code>npm run build</code> inside the plugin root.</p>
    </body></html>`;
  }
  return fs.readFileSync(target, 'utf8');
}

const server = new McpServer(
  { name: 'bananatcg-viewer', version: '1.0.0' },
  { capabilities: { resources: {}, tools: {} } }
);

server.registerResource(
  'bananatcg-viewer-ui',
  APP_URI,
  {
    title: 'BananaTCG 3D Card Viewer',
    description: 'Interactive WebGL 3D Holographic TCG Card Viewer',
    mimeType: 'text/html;profile=mcp-app',
    _meta: { ui: { prefersBorder: false } },
  },
  async () => ({
    contents: [{ uri: APP_URI, mimeType: 'text/html;profile=mcp-app', text: readViewerHtml() }],
  })
);

const PANE_META = {
  ui: { resourceUri: APP_URI },
  'com.google.antigravity/ui': {
    entrypoints: [
      { type: 'aux_pane', title: 'BananaTCG 3D' },
      { type: 'global', title: 'BananaTCG 3D' },
    ],
  },
};

const APP_ONLY_META = { ui: { visibility: ['app'] } };

server.registerTool(
  'open_card_viewer',
  {
    title: 'Open BananaTCG 3D Viewer',
    description: 'Open the interactive BananaTCG 3D Holographic Card Viewer in the side pane or sidebar.',
    inputSchema: {
      cardId: z.string().optional().describe('Optional card ID from list_cards to open immediately.'),
    },
    _meta: PANE_META,
  },
  async (args) => {
    const cards = getCardSummaries();
    const active = (args?.cardId && cards.find((c) => c.id === args.cardId)) || cards[0] || null;
    return {
      content: [
        {
          type: 'text',
          text: active
            ? `Opened BananaTCG 3D Viewer showing "${active.title}" (${active.mode} mode). ${cards.length} card(s) available.`
            : 'Opened BananaTCG 3D Viewer. Drop any flat TCG card PNG directly onto the viewer for instant 3D preview.',
        },
      ],
      structuredContent: { activeCardId: active?.id || null, cards },
    };
  }
);

server.registerTool(
  'preview_card',
  {
    title: 'Preview 3D TCG Card',
    description: 'Open or update the BananaTCG 3D side-pane viewer with a calibrated card directory containing card.manifest.json.',
    inputSchema: {
      cardDir: z.string().describe('Path to a card directory containing card.manifest.json.'),
      title: z.string().optional(),
      foilMode: z.enum(['sar-etch', 'dtcg-sp', 'opcg-manga', 'cosmos', 'gold', 'prism', 'pbr']).optional(),
      slab: z.enum(['none', 'onetouch', 'ars', 'bgs-black', 'psa', 'extended']).optional(),
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': { entrypoints: [{ type: 'aux_pane', title: 'BananaTCG 3D' }] },
    },
  },
  async ({ cardDir, title, foilMode, slab }) => {
    const entry = registerCardDir(cardDir, 'preview');
    if (!entry) {
      return { isError: true, content: [{ type: 'text', text: `No valid card.manifest.json found in: ${cardDir}` }] };
    }
    if (title) entry.title = title;
    const cards = getCardSummaries();
    return {
      content: [{ type: 'text', text: `Loaded "${entry.title}" (${entry.mode} mode) in BananaTCG 3D Viewer.` }],
      structuredContent: {
        activeCardId: entry.id,
        overrides: {
          ...(title ? { slabTitle: title.toUpperCase() } : {}),
          ...(foilMode ? { foilMode } : {}),
          ...(slab ? { slab } : {}),
        },
        cards,
      },
    };
  }
);

server.registerTool(
  'list_cards',
  {
    title: 'List BananaTCG 3D Cards',
    description: 'List all available BananaTCG 3D demo and generated cards.',
    inputSchema: {},
  },
  async () => {
    const cards = getCardSummaries();
    const text =
      cards.length === 0
        ? 'No BananaTCG cards discovered yet.'
        : cards.map((c) => `- ${c.id}: ${c.title} [${c.mode}, foil=${c.foilMode}]`).join('\n');
    return { content: [{ type: 'text', text }], structuredContent: { cards } };
  }
);

server.registerTool(
  'app_load_card_assets',
  {
    title: 'Load Card Textures (App Only)',
    description: 'Returns the inlined card manifest and base64 textures for rendering inside the MCP App iframe.',
    inputSchema: { cardId: z.string() },
    _meta: APP_ONLY_META,
  },
  async ({ cardId }) => {
    scanKnownRoots();
    const entry = cardRegistry.get(cardId);
    if (!entry) return { isError: true, content: [{ type: 'text', text: `Card not found: ${cardId}` }] };
    const payload = loadInlinedCardPayload(entry.dir);
    return {
      content: [{ type: 'text', text: `Loaded assets for ${entry.title}` }],
      structuredContent: { cardId, payload: payload as unknown as Record<string, unknown> },
    };
  }
);

server.registerTool(
  'app_export_card_html',
  {
    title: 'Export Single-File Offline HTML (App Only)',
    description: 'Writes a self-contained offline showcase.html into the card directory.',
    inputSchema: { cardId: z.string() },
    _meta: APP_ONLY_META,
  },
  async ({ cardId }) => {
    scanKnownRoots();
    const entry = cardRegistry.get(cardId);
    if (!entry) return { isError: true, content: [{ type: 'text', text: `Card not found: ${cardId}` }] };
    exportSingleFileHtml(entry.dir, { outputPath: path.join(entry.dir, 'showcase.html'), title: entry.title });
    return {
      content: [{ type: 'text', text: `Exported showcase.html (${path.basename(entry.dir)}/showcase.html)` }],
      structuredContent: { exported: true, fileName: 'showcase.html' },
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
