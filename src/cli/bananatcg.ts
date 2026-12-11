/**
 * BananaTCG CLI (Strict TypeScript)
 *
 * Commands:
 *   bananatcg render <card.png> [--mode gbuffer|diorama] [--upscale] [--extended-art] [--back-image <back.png>]
 *   bananatcg upscale <card.png> [--size 2K|4K] [--out <file.png>]
 *   bananatcg extended-art <card.png> [--out <file.png>]
 *   bananatcg process-gbuffer --input <raw_2x2.png> --out <dir> [--albedo <orig.png>] [--extended-art <ext.png>] [--back-image <back.png>] [--export-html]
 *   bananatcg process-diorama --plan <prompts.json> --layers-dir <dir> --out <dir> [--original <orig.png>] [--extended-art <ext.png>] [--back-image <back.png>] [--export-html]
 *   bananatcg export-html <card-dir> [--out <file.html>]
 *   bananatcg pack <card-dir> [--out <file.tcg3d.zip>]
 *   bananatcg studio [--port 4390]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ApiProviderMode, CardBackStyle, CardMode, CardPlan, DioramaLayerPrompt, FoilMode, SlabStyle, ThinkingLevel } from '../core/types.js';
import {
  exportSingleFileHtml,
  extractSvgLayers,
  generateExtendedArtFrame,
  normalizeThinkingLevel,
  packCardArchive,
  processDiorama,
  processGbuffer,
  processPaperRelief,
  renderTcgCardPipeline,
  upscaleCardImage,
  type InputDioramaLayer,
} from '../core/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

function loadDotEnv(cwd = process.cwd()): void {
  for (const dir of [cwd, ROOT]) {
    const envPath = path.join(dir, '.env');
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      let v = trimmed.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!(k in process.env)) process.env[k] = v;
    }
    break;
  }
}

function parseFlags(argv: string[]) {
  const pos: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

function strFlag(flags: Record<string, string | boolean>, key: string): string | undefined {
  const v = flags[key];
  return typeof v === 'string' ? v : undefined;
}

function makeTimestampSlug(base: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const ts = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const slug = String(base || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'card';
  return `${ts}_${slug}`;
}

function printHelp(): void {
  console.log(`BananaTCG CLI (TypeScript) — Flat TCG Card to Interactive 3D Holographic Slab

Usage:
  bananatcg render <card.png> [options]
    --mode paper-relief|gbuffer|diorama  Generation mode (default: paper-relief)
    --image-size 1K|2K|4K    Nano Banana 3 output resolution (default: 1K)
    --thinking minimal|medium|high  Nano Banana 3 reasoning effort (default: high)
    --no-hard-mask           Disable v1beta hard-mask surgical BG inpainting
    --upscale                Remaster low-res card at 2K via Nano Banana 3 native upscale
    --extended-art           Outpaint real Extended-Art acrylic border via Nano Banana 3
    --back-image <back.png>  Embed your own real TCG card back image (auto-trims white margins)
    --foil paper-relief|paper-gold|sar-etch|dtcg-sp|opcg-manga|cosmos|gold|prism|pbr
    --slab none|onetouch|ars|bgs-black|psa|extended
    --out <dir>              Output directory (default: ./tasks/<timestamp>_<name>)
    --title "<name>"         Card display title
    --provider google|relay  Override API provider
    --no-vision              Skip automatic Gemini 4 Hydrogen Vision card analysis
    --no-html                Skip single-file showcase.html export

  bananatcg process-paper-relief --input <card.png> --mask <mask.png> --bg <bg.png> --out <dir> [options]
    --back-image <back.png>  Embed custom card back image (auto-trims white margins)
    --extended-art <ext.png> Embed Nano Banana 3 Extended-Art frame backdrop
    --export-html            Write standalone showcase.html

  bananatcg upscale <card.png> [--size 2K|4K|8K] [--out <file.png>]
  bananatcg svg-layers <card.png> [--size 1K|2K] [--thinking medium|high] [--out <file.svg>]
  bananatcg extended-art <card.png> [--title "<name>"] [--out <file.png>]

  bananatcg process-gbuffer --input <raw_2x2.png> --out <dir> [options]
    --albedo <original.png>  Graft crisp high-res original TCG card art
    --back-image <back.png>  Embed custom card back image
    --extended-art <ext.png> Embed Nano Banana 3 Extended-Art frame backdrop
    --export-html            Write standalone showcase.html

  bananatcg process-diorama --plan <prompts.json> --layers-dir <dir> --out <dir> [options]
    --original <card.png>    Original flat card for QA composite & exact aspect
    --back-image <back.png>  Embed custom card back image
    --extended-art <ext.png> Embed Nano Banana 3 Extended-Art frame backdrop
    --export-html            Write standalone showcase.html

  bananatcg export-html <card-dir> [--out <showcase.html>]
  bananatcg pack <card-dir> [--out <card.tcg3d.zip>]
  bananatcg studio [--port 4390]
`);
}

loadDotEnv();
const [cmd, ...rest] = process.argv.slice(2);
const { pos, flags } = parseFlags(rest);

if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
  printHelp();
  process.exit(0);
}

try {
  const providerConfig = {
    ...(strFlag(flags, 'provider') ? { provider: strFlag(flags, 'provider') as ApiProviderMode } : {}),
    ...(strFlag(flags, 'api-key') ? { apiKey: strFlag(flags, 'api-key') } : {}),
    ...(strFlag(flags, 'base-url') ? { baseUrl: strFlag(flags, 'base-url') } : {}),
    ...(strFlag(flags, 'image-model') ? { imageModel: strFlag(flags, 'image-model') } : {}),
  };

  if (cmd === 'render') {
    const input = pos[0] || strFlag(flags, 'input');
    if (!input) throw new Error('Missing input card image path. Usage: bananatcg render <card.png>');
    const baseName = path.basename(input, path.extname(input));
    const outDir = path.resolve(strFlag(flags, 'out') || path.join(process.cwd(), 'tasks', makeTimestampSlug(baseName)));

    const rawMode = strFlag(flags, 'mode');
    const resolvedMode: CardMode =
      rawMode === 'gbuffer' || rawMode === 'diorama' || rawMode === 'paper-relief'
        ? rawMode
        : 'paper-relief';

    const imgSz = strFlag(flags, 'image-size');
    const res = await renderTcgCardPipeline({
      inputImagePath: path.resolve(input),
      backImagePath: strFlag(flags, 'back-image') ? path.resolve(strFlag(flags, 'back-image')!) : null,
      outputDir: outDir,
      mode: resolvedMode,
      title: strFlag(flags, 'title') || baseName,
      providerConfig,
      imageSize: imgSz === '4K' ? '4K' : imgSz === '2K' ? '2K' : '1K',
      thinkingLevel: normalizeThinkingLevel(strFlag(flags, 'thinking'), 'high') as ThinkingLevel,
      hardMaskInpaint: !flags['no-hard-mask'],
      size: Number(strFlag(flags, 'size') || 540),
      foilMode: strFlag(flags, 'foil') || '',
      slab: strFlag(flags, 'slab') || 'none',
      backStyle: strFlag(flags, 'back') || 'dtcg-main',
      useVisionPlanner: !flags['no-vision'],
      upscaleSource: Boolean(flags.upscale),
      generateExtendedArt: Boolean(flags['extended-art']),
      exportHtml: !flags['no-html'],
      onProgress: (ev) => console.log(`[${ev.stage}] ${ev.message}`),
    });

    console.log('\nDone!');
    console.log(`  Manifest: ${path.relative(process.cwd(), path.join(res.outputDir, 'card.manifest.json'))}`);
    if (res.htmlPath) console.log(`  Offline HTML: ${path.relative(process.cwd(), res.htmlPath)}`);
  } else if (cmd === 'upscale') {
    const input = pos[0] || strFlag(flags, 'input');
    if (!input) throw new Error('Usage: bananatcg upscale <card.png> [--size 2K|4K|8K] [--out <file.png>]');
    const rawTarget = strFlag(flags, 'size');
    const target: '2K' | '4K' | '8K' = rawTarget === '8K' ? '8K' : rawTarget === '4K' ? '4K' : '2K';
    const outPath = path.resolve(strFlag(flags, 'out') || `${input.replace(/\.[^.]+$/, '')}_${target.toLowerCase()}.png`);
    const res = await upscaleCardImage(providerConfig, fs.readFileSync(path.resolve(input)), target);
    fs.writeFileSync(outPath, res.buffer);
    console.log(`Upscaled (${target}) saved to: ${outPath}`);
  } else if (cmd === 'svg-layers') {
    const input = pos[0] || strFlag(flags, 'input');
    if (!input) throw new Error('Usage: bananatcg svg-layers <card.png> [--size 1K|2K] [--thinking medium|high] [--out <file.svg>]');
    const outPath = path.resolve(strFlag(flags, 'out') || `${input.replace(/\.[^.]+$/, '')}_layers.svg`);
    const thinking: 'medium' | 'high' = strFlag(flags, 'thinking') === 'medium' ? 'medium' : 'high';
    const res = await extractSvgLayers(
      providerConfig,
      fs.readFileSync(path.resolve(input)),
      strFlag(flags, 'title') || path.basename(input, path.extname(input)),
      { imageSize: strFlag(flags, 'size') === '1K' ? '1K' : '2K', thinkingLevel: thinking }
    );
    if (!res.svg) throw new Error('Nano Banana 3 did not return an SVG payload (ensure official v1beta paid tier access).');
    fs.writeFileSync(outPath, res.svg, 'utf8');
    console.log(`Layered SVG saved to: ${outPath}`);
    if (res.preview) {
      const previewPath = outPath.replace(/\.svg$/i, '_preview.png');
      fs.writeFileSync(previewPath, res.preview.buffer);
      console.log(`Flattened preview saved to: ${previewPath}`);
    }
  } else if (cmd === 'extended-art') {
    const input = pos[0] || strFlag(flags, 'input');
    if (!input) throw new Error('Usage: bananatcg extended-art <card.png> [--out <file.png>]');
    const outPath = path.resolve(strFlag(flags, 'out') || `${input.replace(/\.[^.]+$/, '')}_extended.png`);
    const res = await generateExtendedArtFrame(
      providerConfig,
      fs.readFileSync(path.resolve(input)),
      strFlag(flags, 'title') || path.basename(input, path.extname(input))
    );
    fs.writeFileSync(outPath, res.buffer);
    console.log(`Extended-Art backdrop saved to: ${outPath}`);
  } else if (cmd === 'process-paper-relief') {
    const inputPath = strFlag(flags, 'input') || pos[0];
    const maskPath = strFlag(flags, 'mask');
    const bgPath = strFlag(flags, 'bg');
    const outputDir = strFlag(flags, 'out') || pos[1];
    if (!inputPath || !maskPath || !bgPath || !outputDir) {
      throw new Error('Usage: bananatcg process-paper-relief --input <card.png> --mask <mask.png> --bg <bg.png> --out <dir>');
    }
    const manifest = await processPaperRelief({
      originalPath: path.resolve(inputPath),
      maskPath: path.resolve(maskPath),
      bgPath: path.resolve(bgPath),
      outputDir: path.resolve(outputDir),
      backImagePath: strFlag(flags, 'back-image') ? path.resolve(strFlag(flags, 'back-image')!) : null,
      extendedArtPath: strFlag(flags, 'extended-art') ? path.resolve(strFlag(flags, 'extended-art')!) : null,
      size: Number(strFlag(flags, 'size') || 500),
      title: strFlag(flags, 'title') || path.basename(outputDir),
      foilMode: (strFlag(flags, 'foil') as FoilMode) || 'paper-relief',
      slab: (strFlag(flags, 'slab') as SlabStyle) || 'none',
      backStyle: (strFlag(flags, 'back') as CardBackStyle) || 'dtcg-main',
    });
    if (flags['export-html']) {
      exportSingleFileHtml(path.resolve(outputDir), {
        outputPath: path.join(path.resolve(outputDir), 'showcase.html'),
        title: manifest.title,
      });
    }
    console.log(JSON.stringify(manifest, null, 2));
  } else if (cmd === 'process-gbuffer') {
    const inputPath = strFlag(flags, 'input') || pos[0];
    const outputDir = strFlag(flags, 'out') || pos[1];
    if (!inputPath || !outputDir) {
      throw new Error('Usage: bananatcg process-gbuffer --input <raw_2x2.png> --out <dir> [--albedo <orig.png>]');
    }
    const manifest = await processGbuffer({
      inputPath: path.resolve(inputPath),
      outputDir: path.resolve(outputDir),
      hiResAlbedoPath: strFlag(flags, 'albedo') ? path.resolve(strFlag(flags, 'albedo')!) : null,
      backImagePath: strFlag(flags, 'back-image') ? path.resolve(strFlag(flags, 'back-image')!) : null,
      extendedArtPath: strFlag(flags, 'extended-art') ? path.resolve(strFlag(flags, 'extended-art')!) : null,
      size: Number(strFlag(flags, 'size') || 640),
      title: strFlag(flags, 'title') || path.basename(outputDir),
      foilMode: strFlag(flags, 'foil') || 'sar-etch',
      slab: strFlag(flags, 'slab') || 'none',
      backStyle: strFlag(flags, 'back') || 'dtcg-main',
      lightColor: strFlag(flags, 'light-color') || '#fff4de',
      rimColor: strFlag(flags, 'rim-color') || '#63d8ff',
    });
    if (flags['export-html']) {
      exportSingleFileHtml(path.resolve(outputDir), {
        outputPath: path.join(path.resolve(outputDir), 'showcase.html'),
        title: manifest.title,
      });
    }
    console.log(JSON.stringify(manifest, null, 2));
  } else if (cmd === 'process-diorama') {
    const planPath = strFlag(flags, 'plan');
    const layersDir = strFlag(flags, 'layers-dir');
    const outputDir = strFlag(flags, 'out');
    if (!planPath || !layersDir || !outputDir) {
      throw new Error('Usage: bananatcg process-diorama --plan <prompts.json> --layers-dir <dir> --out <dir>');
    }
    const rawPlan = JSON.parse(fs.readFileSync(path.resolve(planPath), 'utf8')) as {
      cardTitle?: string;
      plan?: CardPlan;
      layerPrompts?: DioramaLayerPrompt[];
      layers?: DioramaLayerPrompt[];
    };
    const layerSpecs = rawPlan.layerPrompts || rawPlan.plan?.layers || rawPlan.layers || [];
    const layers: InputDioramaLayer[] = [];
    for (const spec of layerSpecs) {
      const fileName = 'file' in spec && typeof spec.file === 'string' && spec.file ? spec.file : `${spec.id}.png`;
      const srcPath = path.join(path.resolve(layersDir), fileName);
      if (fs.existsSync(srcPath)) layers.push({ ...spec, srcPath });
    }

    const manifest = await processDiorama({
      originalPath: strFlag(flags, 'original') ? path.resolve(strFlag(flags, 'original')!) : null,
      backImagePath: strFlag(flags, 'back-image') ? path.resolve(strFlag(flags, 'back-image')!) : null,
      extendedArtPath: strFlag(flags, 'extended-art') ? path.resolve(strFlag(flags, 'extended-art')!) : null,
      layers,
      outputDir: path.resolve(outputDir),
      title: strFlag(flags, 'title') || rawPlan.cardTitle || rawPlan.plan?.cardTitle || path.basename(outputDir),
      size: Number(strFlag(flags, 'size') || 640),
      foilMode: strFlag(flags, 'foil') || rawPlan.plan?.foilMode || 'sar-etch',
      fxType: strFlag(flags, 'fx') || rawPlan.plan?.fxType || 'stars',
      slab: strFlag(flags, 'slab') || 'none',
      backStyle: strFlag(flags, 'back') || 'dtcg-main',
      lightColor: rawPlan.plan?.lightColor || '#fff4de',
      rimColor: rawPlan.plan?.rimColor || '#63d8ff',
    });
    if (flags['export-html']) {
      exportSingleFileHtml(path.resolve(outputDir), {
        outputPath: path.join(path.resolve(outputDir), 'showcase.html'),
        title: manifest.title,
      });
    }
    console.log(JSON.stringify(manifest, null, 2));
  } else if (cmd === 'export-html') {
    const cardDir = pos[0] || strFlag(flags, 'dir');
    if (!cardDir) throw new Error('Usage: bananatcg export-html <card-dir> [--out <showcase.html>]');
    const resolvedDir = path.resolve(cardDir);
    const outPath = path.resolve(strFlag(flags, 'out') || path.join(resolvedDir, 'showcase.html'));
    exportSingleFileHtml(resolvedDir, { outputPath: outPath, title: strFlag(flags, 'title') });
    console.log(`Exported offline HTML: ${outPath}`);
  } else if (cmd === 'pack') {
    const cardDir = pos[0] || strFlag(flags, 'dir');
    if (!cardDir) throw new Error('Usage: bananatcg pack <card-dir> [--out <card.tcg3d.zip>]');
    const resolvedDir = path.resolve(cardDir);
    const outPath = path.resolve(strFlag(flags, 'out') || `${resolvedDir}.tcg3d.zip`);
    const buf = packCardArchive(resolvedDir);
    fs.writeFileSync(outPath, buf);
    console.log(`Packed archive: ${outPath} (${(buf.length / 1024).toFixed(1)} KB)`);
  } else if (cmd === 'studio') {
    const portFlag = strFlag(flags, 'port');
    if (portFlag) process.env.PORT = portFlag;
    const { createStudioServer } = await import('../server/index.js');
    const port = Number(process.env.PORT || 4390);
    const host = process.env.HOST || '127.0.0.1';
    createStudioServer().listen(port, host, () => {
      console.log(`\n  BananaTCG 3D Studio running at http://${host}:${port}\n`);
    });
  } else {
    throw new Error(`Unknown command: ${cmd}. Run "bananatcg --help" for usage.`);
  }
} catch (err) {
  console.error(`[bananatcg] Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
