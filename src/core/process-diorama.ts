/**
 * BananaTCG Multi-Layer Pop-Out Diorama Processor & QA Verifier (TypeScript)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type {
  CardBackStyle,
  DioramaCardManifest,
  DioramaLayerManifestEntry,
  FoilMode,
  FxType,
  LayerMotionConfig,
  SlabStyle,
} from './types.js';

export interface InputDioramaLayer {
  id: string;
  role?: string;
  label?: string;
  srcPath: string;
  z?: number;
  opaque?: boolean;
  foilWeight?: number;
  metallic?: number;
  pinFlat?: boolean;
  popout?: boolean;
  motion?: LayerMotionConfig;
}

export interface ProcessDioramaOptions {
  originalPath?: string | null;
  backImagePath?: string | null;
  extendedArtPath?: string | null;
  layers: InputDioramaLayer[];
  outputDir: string;
  title?: string;
  size?: number;
  foilMode?: FoilMode | string;
  etch?: number;
  fxType?: FxType | string;
  slab?: SlabStyle | string;
  backStyle?: CardBackStyle | string;
  lightColor?: string;
  rimColor?: string;
  nativeOneShotUsed?: boolean;
}

async function inspectAlpha(filePath: string) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const total = info.width * info.height;
  let zeroAlpha = 0;
  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] <= 4) zeroAlpha++;
  }
  const transparentRatio = Number((zeroAlpha / Math.max(1, total)).toFixed(4));
  return {
    transparentRatio,
    hasGenuineTransparency: transparentRatio > 0.02,
  };
}

async function buildQaContactSheet(args: {
  originalPath: string | null;
  layerPaths: string[];
  width: number;
  height: number;
  outputPath: string;
}) {
  const thumbW = 240;
  const thumbH = Math.round(thumbW * (args.height / args.width));
  const gap = 12;

  const checkerBuf = Buffer.alloc(thumbW * thumbH * 4);
  for (let y = 0; y < thumbH; y++) {
    for (let x = 0; x < thumbW; x++) {
      const dark = ((x >> 3) + (y >> 3)) & 1;
      const v = dark ? 42 : 66;
      const p = (y * thumbW + x) * 4;
      checkerBuf[p] = v;
      checkerBuf[p + 1] = v;
      checkerBuf[p + 2] = v + 6;
      checkerBuf[p + 3] = 255;
    }
  }
  const checkerPng = await sharp(checkerBuf, { raw: { width: thumbW, height: thumbH, channels: 4 } }).png().toBuffer();

  const composites: Buffer[] = [];
  for (const lp of args.layerPaths) {
    composites.push(
      await sharp(lp).resize(thumbW, thumbH, { kernel: 'lanczos3', fit: 'fill' }).ensureAlpha().png().toBuffer()
    );
  }

  const recomposited = composites.length
    ? await sharp(checkerPng).composite(composites.map((input) => ({ input, left: 0, top: 0 }))).png().toBuffer()
    : checkerPng;

  const panels: Buffer[] = [];
  if (args.originalPath && fs.existsSync(args.originalPath)) {
    panels.push(
      await sharp(args.originalPath).resize(thumbW, thumbH, { kernel: 'lanczos3', fit: 'fill' }).ensureAlpha().png().toBuffer()
    );
  }
  panels.push(recomposited);

  for (const layerPng of composites) {
    panels.push(await sharp(checkerPng).composite([{ input: layerPng, left: 0, top: 0 }]).png().toBuffer());
  }

  const totalW = panels.length * thumbW + (panels.length + 1) * gap;
  const totalH = thumbH + gap * 2;

  await sharp({
    create: { width: totalW, height: totalH, channels: 4, background: { r: 12, g: 15, b: 26, alpha: 1 } },
  })
    .composite(panels.map((input, idx) => ({ input, left: gap + idx * (thumbW + gap), top: gap })))
    .png({ compressionLevel: 8 })
    .toFile(args.outputPath);
}

export async function processDiorama(options: ProcessDioramaOptions): Promise<DioramaCardManifest> {
  const {
    originalPath = null,
    backImagePath = null,
    extendedArtPath = null,
    layers,
    outputDir,
    title = path.basename(outputDir || 'diorama-card'),
    size = 640,
    foilMode = 'sar-etch',
    etch = 0.85,
    fxType = 'stars',
    slab = 'none',
    backStyle = 'dtcg-main',
    lightColor = '#fff4de',
    rimColor = '#63d8ff',
    nativeOneShotUsed = false,
  } = options;

  if (!layers.length) throw new Error('processDiorama requires at least 1 layer.');

  const layersOutDir = path.join(outputDir, 'layers');
  fs.mkdirSync(layersOutDir, { recursive: true });

  const refPath = originalPath && fs.existsSync(originalPath) ? originalPath : layers[0].srcPath;
  const refMeta = await sharp(refPath).metadata();
  const targetW = size;
  const targetH = Math.round(targetW * ((refMeta.height || 600) / Math.max(1, refMeta.width || 430)));

  const verifiedLayers: DioramaLayerManifestEntry[] = [];
  const normalizedPaths: string[] = [];

  for (let i = 0; i < layers.length; i++) {
    const l = layers[i];
    const id = l.id || `L${i + 1}`;
    const fileName = `${id}.png`;
    const outPath = path.join(layersOutDir, fileName);

    let pipeline = sharp(l.srcPath).resize(targetW, targetH, { kernel: 'lanczos3', fit: 'fill' }).ensureAlpha();
    if (l.opaque) pipeline = pipeline.flatten({ background: '#0b1020' }).ensureAlpha();
    await pipeline.png({ compressionLevel: 8 }).toFile(outPath);

    const alphaStats = await inspectAlpha(outPath);
    normalizedPaths.push(outPath);

    verifiedLayers.push({
      id,
      role: l.role || (i === 0 ? 'background' : 'hero'),
      label: l.label || id,
      file: `layers/${fileName}`,
      z: typeof l.z === 'number' ? l.z : Number((-0.18 + i * 0.085).toFixed(3)),
      opaque: Boolean(l.opaque),
      foilWeight: typeof l.foilWeight === 'number' ? l.foilWeight : i === 0 ? 0.92 : 0.56,
      metallic: typeof l.metallic === 'number' ? l.metallic : i === 0 ? 0.25 : 0.9,
      pinFlat: Boolean(l.pinFlat || l.role === 'hud'),
      popout: Boolean(l.popout || l.role === 'popout'),
      motion: l.motion || { bobX: 0, bobY: 0, rotDeg: 0, alphaPulse: 0 },
      qa: {
        transparentRatio: alphaStats.transparentRatio,
        hasGenuineTransparency: alphaStats.hasGenuineTransparency,
        warning:
          !l.opaque && !alphaStats.hasGenuineTransparency
            ? 'Expected native RGBA transparency, but image appears mostly opaque.'
            : null,
      },
    });
  }

  let flatOriginalFile: string | null = null;
  if (originalPath && fs.existsSync(originalPath)) {
    flatOriginalFile = 'original_clean.png';
    await sharp(originalPath)
      .resize(targetW, targetH, { kernel: 'lanczos3', fit: 'fill' })
      .ensureAlpha()
      .png({ compressionLevel: 8 })
      .toFile(path.join(outputDir, flatOriginalFile));
  }

  let backImageFile: string | undefined;
  if (backImagePath && fs.existsSync(backImagePath)) {
    backImageFile = 'card_back.png';
    await sharp(backImagePath)
      .resize(targetW, targetH, { kernel: 'lanczos3', fit: 'cover' })
      .png({ compressionLevel: 8 })
      .toFile(path.join(outputDir, backImageFile));
  }

  let extendedArtFile: string | undefined;
  if (extendedArtPath && fs.existsSync(extendedArtPath)) {
    extendedArtFile = 'extended_art.png';
    await sharp(extendedArtPath)
      .resize(Math.round(targetW * 1.15), Math.round(targetH * 1.15), { kernel: 'lanczos3', fit: 'cover' })
      .png({ compressionLevel: 8 })
      .toFile(path.join(outputDir, extendedArtFile));
  }

  await buildQaContactSheet({
    originalPath: flatOriginalFile ? path.join(outputDir, flatOriginalFile) : null,
    layerPaths: normalizedPaths,
    width: targetW,
    height: targetH,
    outputPath: path.join(outputDir, 'qa_layers_composite.png'),
  });

  const manifest: DioramaCardManifest = {
    schema: 'bananatcg/v1',
    mode: 'diorama',
    title,
    aspectRatio: Number((targetW / targetH).toFixed(4)),
    size: [targetW, targetH],
    original: flatOriginalFile,
    ...(backImageFile ? { backImage: backImageFile } : {}),
    ...(extendedArtFile ? { extendedArtImage: extendedArtFile } : {}),
    qaComposite: 'qa_layers_composite.png',
    nativeOneShotUsed,
    params: {
      depth: 1.15,
      normalScale: 1.55,
      relief: 1.15,
      lightPower: 1.46,
      lightColor,
      rimColor,
      ambient: 0.26,
      metallic: 0.95,
      shadowStr: 0.78,
      foil: 0.88,
      etch,
      foilMode,
      fxType,
      slab,
      backStyle,
    },
    layers: verifiedLayers,
  };

  fs.writeFileSync(path.join(outputDir, 'card.manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}
