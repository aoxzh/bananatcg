import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {
  DEFAULT_GOOGLE_IMAGE_MODEL,
  DEFAULT_GOOGLE_VISION_MODEL,
  buildDioramaLayerPrompts,
  buildExtendedArtPrompt,
  buildGbufferExtractionPrompt,
  buildNativeOneShotDecompositionPrompt,
  buildOcclusionMaskFromStencil,
  buildPaperCutoutMaskPrompt,
  buildRecessedBackgroundPrompt,
  createDefaultTcgDioramaPlan,
  exportSingleFileHtml,
  extractInteractionOutputs,
  normalizeThinkingLevel,
  packCardArchive,
  processDiorama,
  processGbuffer,
  processPaperRelief,
  sanitizeErrorMessage,
  unpackCardArchive,
} from '../src/core/index.js';
import { TRANSLATIONS, t } from '../src/i18n/translations.js';
import { buildStandaloneCardHtml } from '../src/viewer/standalone-html.js';

test('prompts enforce pixel-lock, native RGBA, 1-call layer decomposition, and Extended-Art outpainting', () => {
  const gb = buildGbufferExtractionPrompt({ cardTitle: 'Test Dragon', hasTextOverlay: true });
  assert.match(gb, /2x2/i);
  assert.match(gb, /TCG TEXT & FRAME PINNING/);

  const plan = createDefaultTcgDioramaPlan({ cardTitle: 'Test Dragon', hasPopout: true });
  const oneShot = buildNativeOneShotDecompositionPrompt(plan);
  assert.match(oneShot, /5 pixel-registered full-canvas layers/);

  const ext = buildExtendedArtPrompt('Test Dragon');
  assert.match(ext, /EXTENDED-ART ACRYLIC DISPLAY FRAME/);

  const prompts = buildDioramaLayerPrompts(plan);
  assert.equal(prompts.length, 5);
  assert.match(prompts[0].prompt, /opaque PNG/i);
  for (let i = 1; i < prompts.length; i++) {
    assert.match(prompts[i].prompt, /100% true transparent alpha/i);
    assert.doesNotMatch(prompts[i].prompt, /#00FF00/i);
  }
});

test('sanitizeErrorMessage redacts Google and OpenAI/Relay API keys', () => {
  const fakeGoogleKey = ['AIza', 'SyAbCdEfGhIjKlMnOpQrStUvWxYz12345'].join('');
  const fakeRelayKey = ['sk-or-', 'v1-1234567890abcdefghij1234'].join('');
  const raw = `Request failed with key ${fakeGoogleKey} and ${fakeRelayKey}`;
  const clean = sanitizeErrorMessage(new Error(raw), 'my-custom-secret-key-999');
  assert.doesNotMatch(clean, /AIza/);
  assert.doesNotMatch(clean, /sk-or-/);
  assert.match(clean, /\[REDACTED_KEY\]/);
});

test('processGbuffer calibrates 2x2 sheet with custom back & extended art, exports HTML and .tcg3d.zip roundtrip', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bananatcg-gb-'));
  try {
    const rawPath = path.join(tmp, 'raw_2x2.png');
    const backPath = path.join(tmp, 'my_back.png');
    const extPath = path.join(tmp, 'my_ext.png');
    const outDir = path.join(tmp, 'card');

    const W = 256;
    const H = 384;
    const buf = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const qx = x < W / 2 ? 0 : 1;
        const qy = y < H / 2 ? 0 : 1;
        const lx = (x % (W / 2)) / (W / 2) - 0.5;
        const ly = (y % (H / 2)) / (H / 2) - 0.5;
        const r = Math.hypot(lx, ly);
        const inside = r < 0.32;
        if (qx === 0 && qy === 0) {
          buf[i] = inside ? 235 : 22;
          buf[i + 1] = inside ? 190 : 35;
          buf[i + 2] = inside ? 90 : 75;
        } else if (qx === 1 && qy === 0) {
          const d = inside ? Math.round((1 - r / 0.32) * 200 + 55) : 16;
          buf[i] = buf[i + 1] = buf[i + 2] = d;
        } else if (qx === 0 && qy === 1) {
          buf[i] = inside ? Math.round((lx * 1.4 + 0.5) * 255) : 128;
          buf[i + 1] = inside ? Math.round((-ly * 1.4 + 0.5) * 255) : 128;
          buf[i + 2] = 240;
        } else {
          const m = inside ? 255 : 0;
          buf[i] = buf[i + 1] = buf[i + 2] = m;
        }
        buf[i + 3] = 255;
      }
    }
    await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toFile(rawPath);
    await sharp({ create: { width: 128, height: 192, channels: 4, background: { r: 20, g: 45, b: 120, alpha: 1 } } }).png().toFile(backPath);
    await sharp({ create: { width: 160, height: 224, channels: 4, background: { r: 50, g: 30, b: 95, alpha: 1 } } }).png().toFile(extPath);

    const manifest = await processGbuffer({
      inputPath: rawPath,
      backImagePath: backPath,
      extendedArtPath: extPath,
      outputDir: outDir,
      size: 160,
      title: 'Unit Test Card',
      foilMode: 'dtcg-sp',
    });

    assert.equal(manifest.schema, 'bananatcg/v1');
    assert.equal(manifest.mode, 'gbuffer');
    assert.equal(manifest.backImage, 'card_back.png');
    assert.equal(manifest.extendedArtImage, 'extended_art.png');
    assert.ok(fs.existsSync(path.join(outDir, 'gbuffer_2x2.png')));
    assert.ok(fs.existsSync(path.join(outDir, 'card_back.png')));
    assert.ok(fs.existsSync(path.join(outDir, 'extended_art.png')));

    const html = exportSingleFileHtml(outDir, { title: 'Unit Test Card' });
    assert.match(html, /<banana-tcg/);
    assert.match(html, /backDataUri/);
    assert.match(html, /extendedArtDataUri/);

    const zipBuf = packCardArchive(outDir);
    const unpackDir = path.join(tmp, 'unpacked');
    const restored = unpackCardArchive(zipBuf, unpackDir);
    assert.equal(restored.title, 'Unit Test Card');
    assert.ok(fs.existsSync(path.join(unpackDir, 'card_back.png')));
    assert.ok(fs.existsSync(path.join(unpackDir, 'extended_art.png')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('processDiorama validates genuine RGBA transparency and emits QA composite', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bananatcg-dio-'));
  try {
    const l1 = path.join(tmp, 'L1_bg.png');
    const l2 = path.join(tmp, 'L2_hero.png');
    const outDir = path.join(tmp, 'card');

    await sharp({ create: { width: 120, height: 168, channels: 4, background: { r: 20, g: 30, b: 64, alpha: 1 } } }).png().toFile(l1);
    const heroBuf = Buffer.alloc(120 * 168 * 4);
    for (let y = 40; y < 128; y++) {
      for (let x = 30; x < 90; x++) {
        const p = (y * 120 + x) * 4;
        heroBuf[p] = 250; heroBuf[p + 1] = 204; heroBuf[p + 2] = 40; heroBuf[p + 3] = 255;
      }
    }
    await sharp(heroBuf, { raw: { width: 120, height: 168, channels: 4 } }).png().toFile(l2);

    const manifest = await processDiorama({
      layers: [
        { id: 'L1_bg', role: 'background', label: 'BG', srcPath: l1, z: -0.18, opaque: true },
        { id: 'L2_hero', role: 'hero', label: 'Hero', srcPath: l2, z: 0.06, opaque: false },
      ],
      outputDir: outDir,
      size: 120,
      title: 'Diorama Test',
      nativeOneShotUsed: true,
    });

    assert.equal(manifest.mode, 'diorama');
    assert.equal(manifest.nativeOneShotUsed, true);
    assert.equal(manifest.layers.length, 2);
    assert.equal(manifest.layers[1].qa.hasGenuineTransparency, true);
    assert.ok(fs.existsSync(path.join(outDir, 'qa_layers_composite.png')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('trilingual i18n (zh/ja/en) has 100% key parity and placeholder interpolation', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const zhKeys = Object.keys(TRANSLATIONS.zh).sort();
  const jaKeys = Object.keys(TRANSLATIONS.ja).sort();
  assert.deepEqual(zhKeys, enKeys);
  assert.deepEqual(jaKeys, enKeys);

  for (const locale of ['en', 'zh', 'ja'] as const) {
    for (const k of enKeys) {
      const val = TRANSLATIONS[locale][k as keyof typeof TRANSLATIONS.en];
      assert.equal(typeof val, 'string');
      assert.ok(val.trim().length > 0, `Empty translation for ${locale}.${k}`);
    }
  }

  assert.equal(t('zh', 'stExportedGif', { file: 'card.gif', kb: 512 }), '已导出 3D 动图「card.gif」（512 KB）！');
  assert.equal(t('ja', 'stExportedGif', { file: 'card.gif', kb: 512 }), '3D アニメーション GIF「card.gif」（512 KB）を書き出しました！');
  assert.equal(t('en', 'stExportedGif', { file: 'card.gif', kb: 512 }), 'Exported animated 3D GIF "card.gif" (512 KB)!');
});

test('buildStandaloneCardHtml generates offline single-file HTML with trilingual switcher and GIF export', () => {
  const html = buildStandaloneCardHtml(
    {
      schema: 'bananatcg/v1',
      mode: 'gbuffer',
      title: 'Test Relief Card',
      aspectRatio: 0.71,
      quadrantSize: [320, 448],
      sheet: 'gbuffer_2x2.png',
      sheetDataUri: 'data:image/png;base64,iVBORw0KGgo=',
      params: { relief: 1.2, depth: 0.098, foilMode: 'sar-etch', slab: 'none' },
      calibration: {
        hiResGrafted: false,
        trimmed: { left: 0, right: 0, top: 0, bottom: 0 },
        gutters: { x: 0, y: 0 },
        shifts: {
          depth: { dx: 0, dy: 0, score: 1 },
          normal: { dx: 0, dy: 0, score: 1 },
          mask: { dx: 0, dy: 0, score: 1 },
        },
        normalPolarity: { flipX: false, flipY: false, corrX: 1, corrY: 1 },
      },
    },
    'console.log("viewer");',
    { title: 'Test Relief Card', locale: 'zh' }
  );
  assert.match(html, /lang="zh-CN"/);
  assert.match(html, /spin-mode="float"/);
  assert.match(html, /data-lang="zh"/);
  assert.match(html, /data-lang="ja"/);
  assert.match(html, /data-lang="en"/);
  assert.match(html, /card\.exportGif/);
  assert.match(html, /"relief":1\.2/);
});

test('processPaperRelief cuts lossless 4-tier paper shadowbox layers and auto-trims card back margins', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bananatcg-paper-'));
  try {
    const origPath = path.join(tmp, 'orig.png');
    const maskPath = path.join(tmp, 'mask.png');
    const bgPath = path.join(tmp, 'bg.png');
    const backPath = path.join(tmp, 'back_padded.png');
    const outDir = path.join(tmp, 'out');
    const W = 120, H = 168;

    await sharp({ create: { width: W, height: H, channels: 4, background: { r: 220, g: 180, b: 90, alpha: 1 } } }).png().toFile(origPath);
    await sharp({ create: { width: W, height: H, channels: 4, background: { r: 30, g: 60, b: 120, alpha: 1 } } }).png().toFile(bgPath);

    // Build 4-color mask: Black top, Blue mid, Green hero center, Red bottom banner
    const maskBuf = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4;
        if (y > 130) { maskBuf[p] = 255; }
        else if (x > 35 && x < 85 && y > 45 && y < 120) { maskBuf[p + 1] = 255; }
        else if (y > 35) { maskBuf[p + 2] = 255; }
        maskBuf[p + 3] = 255;
      }
    }
    await sharp(maskBuf, { raw: { width: W, height: H, channels: 4 } }).png().toFile(maskPath);

    // Padded white-border card back (simulates uploaded card back scan)
    const backBuf = Buffer.alloc(160 * 160 * 4, 255);
    for (let y = 20; y < 140; y++) {
      for (let x = 35; x < 125; x++) {
        const p = (y * 160 + x) * 4;
        backBuf[p] = 32; backBuf[p + 1] = 24; backBuf[p + 2] = 110; backBuf[p + 3] = 255;
      }
    }
    await sharp(backBuf, { raw: { width: 160, height: 160, channels: 4 } }).png().toFile(backPath);

    const manifest = await processPaperRelief({
      originalPath: origPath,
      maskPath,
      bgPath,
      backImagePath: backPath,
      outputDir: outDir,
      size: 120,
      title: 'Paper Shadowbox Test',
    });

    assert.equal(manifest.mode, 'diorama');
    assert.equal(manifest.params.foilMode, 'paper-relief');
    assert.equal(manifest.layers.length, 4);
    assert.equal(manifest.layers[3].z, 0);
    assert.equal(manifest.layers[3].paperThick, 0);
    assert.equal(manifest.backImage, 'card_back.png');
    assert.ok(fs.existsSync(path.join(outDir, 'card_back.png')));

    // Verify top-left pixel of trimmed card_back.png is deep indigo (white border trimmed away!)
    const { data: trimBack } = await sharp(path.join(outDir, 'card_back.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.ok(trimBack[0] < 100 && trimBack[2] > 70, `Expected white margin trimmed, got rgb(${trimBack[0]},${trimBack[1]},${trimBack[2]})`);

    const mPrompt = buildPaperCutoutMaskPrompt('Test Card');
    const bPrompt = buildRecessedBackgroundPrompt('Test Card');
    assert.match(mPrompt, /#FF0000/);
    assert.match(bPrompt, /BACKGROUND LAYER/);

    // Verify v1beta binary occlusion mask builder from 4-color stencil
    const occPng = await buildOcclusionMaskFromStencil(maskPath, W, H, 2);
    const { data: occRaw, info: occInfo } = await sharp(occPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(occInfo.width, W);
    assert.equal(occInfo.height, H);
    // Top-left (0,0) is pure visible background (black=0); center hero (60,80) is occluded (white=255)
    assert.equal(occRaw[0], 0);
    assert.equal(occRaw[(80 * W + 60) * 4], 255);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Nano Banana 3 v1beta & Gemini 4 Hydrogen helpers comply with SDK >= 3.8 schema', () => {
  assert.equal(DEFAULT_GOOGLE_IMAGE_MODEL, 'gemini-nano-banana-3');
  assert.equal(DEFAULT_GOOGLE_VISION_MODEL, 'gemini-4-hydrogen');

  // "low" is invalid on Nano Banana 3 -> must fall back safely
  assert.equal(normalizeThinkingLevel('high'), 'high');
  assert.equal(normalizeThinkingLevel('minimal'), 'minimal');
  assert.equal(normalizeThinkingLevel('low', 'medium'), 'medium');
  assert.equal(normalizeThinkingLevel(undefined, 'high'), 'high');

  const pngB64 = Buffer.from([137, 80, 78, 71]).toString('base64');
  const svgB64 = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><text>HP 120</text></svg>', 'utf8').toString('base64');
  const parsed = extractInteractionOutputs({
    id: 'v1_inter_test_123',
    output_text: '{"cardTitle":"Test"}',
    steps: [
      { type: 'thought', content: [{ type: 'text', text: 'planning...' }] },
      {
        type: 'model_output',
        content: [
          { type: 'image', mime_type: 'image/png', data: pngB64 },
          { type: 'image', mime_type: 'image/svg+xml', data: svgB64 },
        ],
      },
    ],
  });

  assert.equal(parsed.interactionId, 'v1_inter_test_123');
  assert.equal(parsed.images.length, 1);
  assert.equal(parsed.images[0].mimeType, 'image/png');
  assert.match(parsed.svg || '', /<svg/);
  assert.equal(parsed.text, '{"cardTitle":"Test"}');
});
