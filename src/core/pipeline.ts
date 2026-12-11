/**
 * High-level end-to-end TCG Card 3D Generation Pipeline (TypeScript).
 *
 * Uses Nano Banana 3's official native capabilities end-to-end:
 *   1. Optional Vision Auto-Planner (detects PTCG / DTCG / OPCG style & depth planes)
 *   2. Optional Native Direct 2K/4K Upscaling (`task: "UPSCALE"`) for low-res web scans
 *   3. Mode A: Dense Visual Perception 2x2 G-Buffer Extraction
 *      OR Mode B: Native 1-Call `LAYER_DECOMPOSITION` (with automatic <=3-concurrent RGBA fallback!)
 *   4. Optional Native Extended-Art Acrylic Display Frame Outpainting
 *   5. Crisp calibration, custom card-back preservation, and offline showcase.html export
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type {
  CardBackStyle,
  CardManifest,
  CardMode,
  FoilMode,
  PipelineProgressEvent,
  ProviderConfigInput,
  SlabStyle,
  ThinkingLevel,
} from './types.js';
import {
  buildDioramaLayerPrompts,
  buildExtendedArtPrompt,
  buildGbufferExtractionPrompt,
  buildPaperCutoutMaskPrompt,
  buildRecessedBackgroundPrompt,
  createDefaultTcgDioramaPlan,
  formatPromptsMarkdown,
} from './prompts.js';
import {
  analyzeTcgCard,
  editCardWithHardMask,
  generateExtendedArtFrame,
  generateNanoBananaImage,
  normalizeThinkingLevel,
  resolveProviderConfig,
  runInRateSafeBatches,
  tryNativeOneShotLayerDecomposition,
  upscaleCardImage,
} from './nano-banana-client.js';
import { processGbuffer } from './process-gbuffer.js';
import { processDiorama, type InputDioramaLayer } from './process-diorama.js';
import { buildOcclusionMaskFromStencil, processPaperRelief } from './process-paper-relief.js';
import { exportSingleFileHtml } from './exporter.js';

export interface RenderPipelineOptions {
  inputImagePath?: string;
  inputBuffer?: Buffer | null;
  backImagePath?: string | null;
  backBuffer?: Buffer | null;
  outputDir: string;
  mode?: CardMode;
  title?: string;
  providerConfig?: ProviderConfigInput;
  imageSize?: '1K' | '2K' | '4K';
  thinkingLevel?: ThinkingLevel;
  hardMaskInpaint?: boolean;
  size?: number;
  foilMode?: FoilMode | string;
  slab?: SlabStyle | string;
  backStyle?: CardBackStyle | string;
  useVisionPlanner?: boolean;
  upscaleSource?: boolean;
  generateExtendedArt?: boolean;
  preferNativeOneShotLayers?: boolean;
  exportHtml?: boolean;
  onProgress?: (ev: PipelineProgressEvent) => void;
}

export interface RenderPipelineResult {
  manifest: CardManifest;
  outputDir: string;
  htmlPath: string | null;
}

export async function renderTcgCardPipeline(options: RenderPipelineOptions): Promise<RenderPipelineResult> {
  const {
    inputImagePath,
    inputBuffer = null,
    backImagePath = null,
    backBuffer = null,
    outputDir,
    mode = 'paper-relief',
    title = '',
    providerConfig = {},
    imageSize = '1K',
    thinkingLevel = 'high',
    hardMaskInpaint = true,
    size = 540,
    foilMode = '',
    slab = 'none',
    backStyle = 'dtcg-main',
    useVisionPlanner = true,
    upscaleSource = false,
    generateExtendedArt = false,
    preferNativeOneShotLayers = true,
    exportHtml = true,
    onProgress = () => {},
  } = options;

  const resolvedThinking = normalizeThinkingLevel(thinkingLevel, 'high');
  const resolvedProvider = resolveProviderConfig(providerConfig);

  fs.mkdirSync(outputDir, { recursive: true });

  let sourceBuf = inputBuffer || (inputImagePath ? fs.readFileSync(inputImagePath) : null);
  if (!sourceBuf) throw new Error('Missing input card image.');

  let originalSavePath = path.join(outputDir, 'source_card.png');
  fs.writeFileSync(originalSavePath, sourceBuf);

  let savedBackPath = backImagePath && fs.existsSync(backImagePath) ? backImagePath : null;
  if (!savedBackPath && backBuffer) {
    savedBackPath = path.join(outputDir, 'source_back.png');
    fs.writeFileSync(savedBackPath, backBuffer);
  }

  const fallbackTitle =
    title || (inputImagePath ? path.basename(inputImagePath, path.extname(inputImagePath)) : 'TCG Card');
  const totalSteps = (mode === 'gbuffer' ? 4 : 6) + (upscaleSource ? 1 : 0) + (generateExtendedArt ? 1 : 0);
  let step = 1;

  onProgress({ stage: 'analyze', step: step++, total: totalSteps, message: 'Analyzing TCG card craft, typography & depth planes...' });
  const plan = useVisionPlanner
    ? await analyzeTcgCard(providerConfig, sourceBuf, fallbackTitle)
    : createDefaultTcgDioramaPlan({ cardTitle: fallbackTitle });

  const effectiveTitle = title || plan.cardTitle || fallbackTitle;
  const effectiveFoil = foilMode || (mode === 'paper-relief' ? 'paper-relief' : plan.foilMode || 'paper-relief');

  // Optional Step: Native Nano Banana 3 Direct 2K Remaster Upscaling (`v1beta`, `task: "upscale"`)
  let upscaledWithNanoBanana = false;
  if (upscaleSource) {
    onProgress({ stage: 'upscale', step: step++, total: totalSteps, message: 'Remastering card at 2K via Nano Banana 3 native upscale (v1beta)...' });
    try {
      const up = await upscaleCardImage(providerConfig, sourceBuf, '2K');
      sourceBuf = up.buffer;
      originalSavePath = path.join(outputDir, 'source_card_2k.png');
      fs.writeFileSync(originalSavePath, sourceBuf);
      upscaledWithNanoBanana = true;
    } catch (err) {
      onProgress({ stage: 'upscale', step, total: totalSteps, message: `Native upscale skipped (${(err as Error).message}); continuing with original card.` });
    }
  }

  const gbufferPrompt = buildGbufferExtractionPrompt({
    cardTitle: effectiveTitle,
    hasTextOverlay: plan.hasTextOverlay !== false,
    foilFocus: plan.foilFocus,
  });
  const extendedArtPrompt = buildExtendedArtPrompt(effectiveTitle);
  const layerPrompts = buildDioramaLayerPrompts({ ...plan, cardTitle: effectiveTitle });

  fs.writeFileSync(
    path.join(outputDir, 'prompts.md'),
    formatPromptsMarkdown({
      cardTitle: effectiveTitle,
      mode,
      gbufferPrompt,
      extendedArtPrompt,
      dioramaPlan: plan,
      layerPrompts,
    }),
    'utf8'
  );
  fs.writeFileSync(
    path.join(outputDir, 'prompts.json'),
    JSON.stringify({ cardTitle: effectiveTitle, mode, plan, gbufferPrompt, extendedArtPrompt, layerPrompts }, null, 2),
    'utf8'
  );

  // Optional Step: Native Nano Banana 3 Real Extended-Art Acrylic Frame Outpainting
  let extendedArtPath: string | null = null;
  if (generateExtendedArt) {
    onProgress({ stage: 'extended-art', step: step++, total: totalSteps, message: 'Painting seamless Extended-Art acrylic border via Nano Banana 3...' });
    try {
      const extRes = await generateExtendedArtFrame(providerConfig, sourceBuf, effectiveTitle, imageSize);
      extendedArtPath = path.join(outputDir, 'raw_extended_art.png');
      fs.writeFileSync(extendedArtPath, extRes.buffer);
    } catch (err) {
      onProgress({ stage: 'extended-art', step, total: totalSteps, message: `Extended-art outpaint skipped: ${(err as Error).message}` });
    }
  }

  let manifest: CardManifest;
  const effectiveSlab = generateExtendedArt && extendedArtPath && slab === 'none' ? 'extended' : slab;

  if (mode === 'paper-relief') {
    const maskPrompt = buildPaperCutoutMaskPrompt(effectiveTitle, plan);
    const bgPrompt = buildRecessedBackgroundPrompt(effectiveTitle, plan);
    const maskPath = path.join(outputDir, 'raw_paper_mask.png');
    const bgPath = path.join(outputDir, 'raw_recessed_bg.png');

    if (hardMaskInpaint && resolvedProvider.provider === 'google') {
      // Official Nano Banana 3 v1beta surgical workflow:
      // 1) Generate 4-color pixel-locked stencil (`thinking_level`, lossless PNG)
      // 2) Derive matching-dimension binary occlusion PNG mask & surgically inpaint ONLY behind characters/HUD
      onProgress({
        stage: 'generate',
        step: step++,
        total: totalSteps,
        message: `Generating 4-tier pixel-locked paper stencil via Nano Banana 3 (thinking: ${resolvedThinking})...`,
      });
      const maskGen = await generateNanoBananaImage(providerConfig, {
        prompt: maskPrompt,
        inputImage: sourceBuf,
        aspectRatio: '2:3',
        imageSize,
        background: 'opaque',
        outputMimeType: 'image/png',
        thinkingLevel: resolvedThinking,
      });
      fs.writeFileSync(maskPath, maskGen.buffer);

      onProgress({
        stage: 'generate',
        step: step++,
        total: totalSteps,
        message: 'Surgically inpainting recessed background via Nano Banana 3 v1beta hard-mask editing...',
      });
      const srcMeta = await sharp(sourceBuf).metadata();
      const srcW = srcMeta.width || 640;
      const srcH = srcMeta.height || 900;
      const occlusionMaskPng = await buildOcclusionMaskFromStencil(maskGen.buffer, srcW, srcH, 6);
      fs.writeFileSync(path.join(outputDir, 'raw_occlusion_mask.png'), occlusionMaskPng);

      let bgBufResult: Buffer;
      try {
        const maskedBg = await editCardWithHardMask(providerConfig, {
          baseImage: sourceBuf,
          maskImage: occlusionMaskPng,
          prompt: bgPrompt,
          imageSize,
          aspectRatio: '2:3',
          thinkingLevel: resolvedThinking,
        });
        bgBufResult = maskedBg.buffer;
      } catch {
        const fallbackBg = await generateNanoBananaImage(providerConfig, {
          prompt: bgPrompt,
          inputImage: sourceBuf,
          aspectRatio: '2:3',
          imageSize,
          background: 'opaque',
          outputMimeType: 'image/png',
          thinkingLevel: resolvedThinking,
        });
        bgBufResult = fallbackBg.buffer;
      }
      fs.writeFileSync(bgPath, bgBufResult);
    } else {
      onProgress({
        stage: 'generate',
        step: step++,
        total: totalSteps,
        message: `Generating 4-tier pixel-locked paper stencil & recessed background via Nano Banana 3 (thinking: ${resolvedThinking})...`,
      });

      const [maskGen, bgGen] = await Promise.all([
        generateNanoBananaImage(providerConfig, {
          prompt: maskPrompt,
          inputImage: sourceBuf,
          aspectRatio: '2:3',
          imageSize,
          background: 'opaque',
          outputMimeType: 'image/png',
          thinkingLevel: resolvedThinking,
        }),
        generateNanoBananaImage(providerConfig, {
          prompt: bgPrompt,
          inputImage: sourceBuf,
          aspectRatio: '2:3',
          imageSize,
          background: 'opaque',
          outputMimeType: 'image/png',
          thinkingLevel: resolvedThinking,
        }),
      ]);

      fs.writeFileSync(maskPath, maskGen.buffer);
      fs.writeFileSync(bgPath, bgGen.buffer);
    }

    onProgress({
      stage: 'calibrate',
      step: step++,
      total: totalSteps,
      message: 'Cutting 100% lossless original card layers with matte cardstock shadowbox thickness...',
    });

    manifest = await processPaperRelief({
      originalPath: originalSavePath,
      maskPath,
      bgPath,
      outputDir,
      backImagePath: savedBackPath,
      extendedArtPath,
      size: Math.min(size, 640),
      title: effectiveTitle,
      foilMode: (effectiveFoil as FoilMode) || 'paper-relief',
      slab: (effectiveSlab as SlabStyle) || 'none',
      backStyle: (backStyle as CardBackStyle) || 'dtcg-main',
      fxType: 'none',
    });
  } else if (mode === 'gbuffer') {
    onProgress({ stage: 'generate', step: step++, total: totalSteps, message: `Extracting 2x2 G-Buffer (Depth + OpenGL Normals + Foil Mask) via Nano Banana 3 (thinking: ${resolvedThinking})...` });
    const gen = await generateNanoBananaImage(providerConfig, {
      prompt: gbufferPrompt,
      inputImage: sourceBuf,
      aspectRatio: '2:3',
      imageSize,
      background: 'auto',
      outputMimeType: 'image/png',
      thinkingLevel: resolvedThinking,
    });

    const rawSheetPath = path.join(outputDir, 'raw_sheet_2x2.png');
    fs.writeFileSync(rawSheetPath, gen.buffer);

    onProgress({ stage: 'calibrate', step: step++, total: totalSteps, message: 'Aligning G-Buffer quadrants & grafting sharp card art...' });
    manifest = await processGbuffer({
      inputPath: rawSheetPath,
      outputDir,
      hiResAlbedoPath: originalSavePath,
      backImagePath: savedBackPath,
      extendedArtPath,
      size,
      title: effectiveTitle,
      foilMode: effectiveFoil,
      slab: effectiveSlab,
      backStyle,
      lightColor: plan.lightColor || '#fff4de',
      rimColor: plan.rimColor || '#63d8ff',
      upscaledWithNanoBanana,
    });
  } else {
    const rawLayersDir = path.join(outputDir, 'raw_layers');
    fs.mkdirSync(rawLayersDir, { recursive: true });

    let okLayers: InputDioramaLayer[] = [];
    let nativeOneShotUsed = false;

    // Try Nano Banana 3 Native 1-Call `LAYER_DECOMPOSITION` first!
    if (preferNativeOneShotLayers) {
      onProgress({ stage: 'generate', step: step++, total: totalSteps, message: 'Attempting Nano Banana 3 native 1-call LAYER_DECOMPOSITION...' });
      const oneShot = await tryNativeOneShotLayerDecomposition(providerConfig, sourceBuf, plan, imageSize);
      if (oneShot && oneShot.length >= 2) {
        nativeOneShotUsed = true;
        okLayers = oneShot.map((img, i) => {
          const spec = layerPrompts[i] || {
            id: `L${i + 1}`,
            role: i === 0 ? 'background' : 'hero',
            label: `Layer ${i + 1}`,
            z: Number((-0.18 + (i / Math.max(1, oneShot.length - 1)) * 0.28).toFixed(3)),
            opaque: i === 0,
            foilWeight: i === 0 ? 0.92 : 0.6,
            metallic: i === 0 ? 0.25 : 0.9,
          };
          const outPath = path.join(rawLayersDir, `${spec.id}.png`);
          fs.writeFileSync(outPath, img.buffer);
          return { ...spec, srcPath: outPath };
        });
      }
    }

    // Graceful fallback: rate-safe <=3 concurrent per-layer native RGBA extraction
    if (!okLayers.length) {
      onProgress({
        stage: 'generate',
        step: step++,
        total: totalSteps,
        message: `Extracting ${layerPrompts.length} native RGBA layers (<=3 concurrent)...`,
      });

      const batchOut = await runInRateSafeBatches(
        layerPrompts,
        async (lp) => {
          const gen = await generateNanoBananaImage(providerConfig, {
            prompt: lp.prompt,
            inputImage: sourceBuf!,
            aspectRatio: plan.aspectRatio || '2:3',
            imageSize,
            background: lp.opaque ? 'opaque' : 'transparent',
            outputMimeType: 'image/png',
            thinkingLevel: resolvedThinking,
          });
          const outPath = path.join(rawLayersDir, lp.file);
          fs.writeFileSync(outPath, gen.buffer);
          return { ...lp, srcPath: outPath } satisfies InputDioramaLayer;
        },
        {
          onProgress: ({ index, total, item, ok, error }) => {
            onProgress({
              stage: 'layer',
              step: Math.min(totalSteps - 1, step + index),
              total: totalSteps,
              message: ok
                ? `Extracted ${item.id} (${item.label}) [${index + 1}/${total}]`
                : `Failed ${item.id}: ${error}`,
            });
          },
        }
      );

      if (batchOut.abortedForQuota) {
        throw new Error(
          `API quota/rate limit reached (${batchOut.quotaError}). Completed layers & prompts.md were saved in ${path.basename(outputDir)} so you can resume seamlessly.`
        );
      }

      okLayers = [];
      for (const r of batchOut.results) {
        if (r.ok) okLayers.push(r.value);
      }
      if (okLayers.length < 2) {
        const firstErr = batchOut.results.find((r) => !r.ok);
        throw new Error(`Diorama extraction failed: ${firstErr && !firstErr.ok ? firstErr.error : 'Insufficient layers generated'}`);
      }
    }

    onProgress({ stage: 'calibrate', step: totalSteps - 1, total: totalSteps, message: 'Verifying RGBA transparency & building QA composite...' });
    manifest = await processDiorama({
      originalPath: originalSavePath,
      backImagePath: savedBackPath,
      extendedArtPath,
      layers: okLayers,
      outputDir,
      title: effectiveTitle,
      size,
      foilMode: effectiveFoil,
      fxType: plan.fxType || 'stars',
      slab: effectiveSlab,
      backStyle,
      lightColor: plan.lightColor || '#fff4de',
      rimColor: plan.rimColor || '#63d8ff',
      nativeOneShotUsed,
    });
  }

  let htmlPath: string | null = null;
  if (exportHtml) {
    htmlPath = path.join(outputDir, 'showcase.html');
    exportSingleFileHtml(outputDir, { outputPath: htmlPath, title: effectiveTitle });
  }

  onProgress({ stage: 'done', step: totalSteps, total: totalSteps, message: '3D TCG card ready!' });
  return { manifest, outputDir, htmlPath };
}
