#!/usr/bin/env node
/**
 * Unified TypeScript -> dist/ build script for BananaTCG (esbuild, <500ms).
 * Builds:
 *   1. dist/viewer/banana-tcg.js          (zero-dep browser ES module)
 *   2. dist/studio/{index.html,studio.css,studio.js}
 *   3. dist/core/index.mjs
 *   4. dist/cli/bananatcg.mjs
 *   5. dist/server/index.mjs
 *   6. dist/mcp-server/server.mjs
 *   7. dist/mcp-server/ui/viewer-app.html (self-contained single-file MCP App)
 *   8. dist/tests/core.test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const NODE_EXTERNALS = [
  '@google/genai',
  '@modelcontextprotocol/sdk',
  '@modelcontextprotocol/sdk/*',
  'fflate',
  'sharp',
  'zod',
];

fs.mkdirSync(DIST, { recursive: true });

// 1. Zero-dependency WebGL <banana-tcg> browser bundle
await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/viewer/banana-tcg.ts')],
  outfile: path.join(DIST, 'viewer/banana-tcg.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: false,
  sourcemap: true,
});

// 2. Studio frontend bundle + static HTML/CSS copy
fs.mkdirSync(path.join(DIST, 'studio'), { recursive: true });
await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/studio/studio.ts')],
  outfile: path.join(DIST, 'studio/studio.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  sourcemap: true,
});
fs.copyFileSync(path.join(ROOT, 'src/studio/index.html'), path.join(DIST, 'studio/index.html'));
fs.copyFileSync(path.join(ROOT, 'src/studio/studio.css'), path.join(DIST, 'studio/studio.css'));

// 3. Node.js bundles (core, cli, server, mcp-server)
const nodeTargets = [
  { entry: 'src/core/index.ts', out: 'dist/core/index.mjs' },
  { entry: 'src/cli/bananatcg.ts', out: 'dist/cli/bananatcg.mjs', banner: '#!/usr/bin/env node' },
  { entry: 'src/server/index.ts', out: 'dist/server/index.mjs', banner: '#!/usr/bin/env node' },
  { entry: 'src/mcp-server/server.ts', out: 'dist/mcp-server/server.mjs', banner: '#!/usr/bin/env node' },
];

for (const t of nodeTargets) {
  await esbuild.build({
    entryPoints: [path.join(ROOT, t.entry)],
    outfile: path.join(ROOT, t.out),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    external: NODE_EXTERNALS,
    ...(t.banner ? { banner: { js: t.banner } } : {}),
  });
}

// 4. Optional unit tests bundle
const testEntry = path.join(ROOT, 'tests/core.test.ts');
if (fs.existsSync(testEntry)) {
  await esbuild.build({
    entryPoints: [testEntry],
    outfile: path.join(DIST, 'tests/core.test.mjs'),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    external: [...NODE_EXTERNALS, 'node:test', 'node:assert/strict'],
  });
}

// 5. Self-contained single-file Antigravity MCP App HTML
const mcpUiRes = await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/mcp-server/ui/app-entry.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
});

const bundledJs = mcpUiRes.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const mcpTemplate = fs.readFileSync(path.join(ROOT, 'src/mcp-server/ui/template.html'), 'utf8');
const finalHtml = mcpTemplate.replace('/*__BANANATCG_MCP_BUNDLE__*/', bundledJs);

const outHtml = path.join(DIST, 'mcp-server/ui/viewer-app.html');
fs.mkdirSync(path.dirname(outHtml), { recursive: true });
fs.writeFileSync(outHtml, finalHtml, 'utf8');

console.log(`Built BananaTCG TypeScript bundles into dist/ (MCP App HTML: ${(Buffer.byteLength(finalHtml) / 1024).toFixed(1)} KB)`);
