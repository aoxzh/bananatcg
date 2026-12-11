/**
 * Lossless Paper-Relief Shadowbox (纸质浮雕 / シャドーボックス) Processor.
 *
 * LOSSLESS PIXEL-FAITHFUL DESIGN:
 *   - Uses Nano Banana 3 strictly for (1) a pixel-aligned 4-color flat cutout stencil mask
 *     and (2) a clean recessed background behind occluded silhouettes.
 *   - Cuts ALL foreground characters, midground artwork, badges, frames, and text 100%
 *     directly from the original spotless TCG card pixels — preserving crisp artwork & text!
 *   - Automatically trims white outer padding from user-uploaded card backs!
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
  SlabStyle,
} from './types.js';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function boxBlurFloat(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r <= 0) return new Float32Array(src);
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let s = 0;
    for (let k = -r; k <= r; k++) s += src[row + clamp(k, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = s / win;
      s += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += tmp[clamp(k, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = s / win;
      s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return dst;
}

function classifyMaskPixel(r: number, g: number, b: number): number {
  const d0 = r * r + g * g + b * b;
  const d1 = r * r + g * g + (255 - b) * (255 - b);
  const d2 = r * r + (255 - g) * (255 - g) + b * b;
  const d3 = (255 - r) * (255 - r) + g * g + b * b;
  if (d3 <= d0 && d3 <= d1 && d3 <= d2) return 3;
  if (d2 <= d0 && d2 <= d1) return 2;
  if (d1 <= d0) return 1;
  return 0;
}

function majorityDespeckle(labels: Uint8Array, w: number, h: number, passes = 2): Uint8Array {
  const cur = new Uint8Array(labels);
  const next = new Uint8Array(w * h);
  const counts = new Uint8Array(4);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        counts[0] = counts[1] = counts[2] = counts[3] = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = clamp(y + dy, 0, h - 1);
          for (let dx = -1; dx <= 1; dx++) {
            const nx = clamp(x + dx, 0, w - 1);
            counts[cur[ny * w + nx]]++;
          }
        }
        let bestL = cur[y * w + x];
        let bestC = counts[bestL];
        for (let l = 0; l < 4; l++) {
          if (counts[l] > bestC) {
            bestC = counts[l];
            bestL = l;
          }
        }
        next[y * w + x] = bestL;
      }
    }
    cur.set(next);
  }
  return cur;
}

function bleedLayerUnderOccluder(
  rgba: Buffer,
  alphaMask: Uint8Array,
  allowedMask: Uint8Array,
  w: number,
  h: number,
  steps = 15
): { rgba: Buffer; mask: Uint8Array } {
  const out = Buffer.from(rgba);
  const filled = new Uint8Array(alphaMask);
  const nextFilled = new Uint8Array(w * h);
  const nextBuf = Buffer.from(out);

  for (let s = 0; s < steps; s++) {
    nextFilled.set(filled);
    nextBuf.set(out);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (filled[idx] || !allowedMask[idx]) continue;
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const ni = (y + dy) * w + (x + dx);
            if (filled[ni]) {
              const np = ni * 4;
              sr += out[np];
              sg += out[np + 1];
              sb += out[np + 2];
              cnt++;
            }
          }
        }
        if (cnt > 0) {
          const p = idx * 4;
          nextBuf[p] = Math.round(sr / cnt);
          nextBuf[p + 1] = Math.round(sg / cnt);
          nextBuf[p + 2] = Math.round(sb / cnt);
          nextBuf[p + 3] = 255;
          nextFilled[idx] = 1;
        }
      }
    }
    filled.set(nextFilled);
    out.set(nextBuf);
  }
  return { rgba: out, mask: filled };
}

function sobelEdgesLuma(rgba: Buffer, w: number, h: number): Float32Array {
  const l = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    l[i] = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
  }
  const e = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -l[i - w - 1] + l[i - w + 1] - 2 * l[i - 1] + 2 * l[i + 1] - l[i + w - 1] + l[i + w + 1];
      const gy = -l[i - w - 1] - 2 * l[i - w] - l[i - w + 1] + l[i + w - 1] + 2 * l[i + w] + l[i + w + 1];
      e[i] = Math.hypot(gx, gy);
    }
  }
  return e;
}

function labelBoundaries(labels: Uint8Array, w: number, h: number): Float32Array {
  const e = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const c = labels[i];
      if (labels[i - 1] !== c || labels[i + 1] !== c || labels[i - w] !== c || labels[i + w] !== c) {
        e[i] = 1;
      }
    }
  }
  return boxBlurFloat(e, w, h, 2);
}

function alignLabelsFine(origEdges: Float32Array, labels: Uint8Array, w: number, h: number, maxShift = 2) {
  const oe = boxBlurFloat(origEdges, w, h, 2);
  const le = labelBoundaries(labels, w, h);
  let best = { dx: 0, dy: 0, score: -1 };
  for (let dy = -maxShift; dy <= maxShift; dy++) {
    for (let dx = -maxShift; dx <= maxShift; dx++) {
      let dot = 0;
      let na = 0;
      let nb = 0;
      for (let y = 12; y < h - 12; y += 2) {
        for (let x = 12; x < w - 12; x += 2) {
          const v1 = oe[y * w + x];
          const v2 = le[(y - dy) * w + (x - dx)];
          dot += v1 * v2;
          na += v1 * v1;
          nb += v2 * v2;
        }
      }
      const sc = dot / (Math.sqrt(na * nb) + 1e-8);
      if (sc > best.score) best = { dx, dy, score: sc };
    }
  }
  if (best.dx === 0 && best.dy === 0) return { labels, ...best };
  const shifted = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = clamp(y - best.dy, 0, h - 1);
    for (let x = 0; x < w; x++) {
      const sx = clamp(x - best.dx, 0, w - 1);
      shifted[y * w + x] = labels[sy * w + sx];
    }
  }
  return { labels: shifted, ...best };
}

/**
 * Automatically trims white or transparent outer scan margins around a card-back image
 * so uploaded backs fit flush onto the 3D back face.
 */
export async function trimCardMarginsToPng(
  inputPathOrBuf: string | Buffer,
  targetW: number,
  targetH: number,
  outPath: string
): Promise<void> {
  const { data, info } = await sharp(inputPathOrBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const isMargin = (x: number, y: number) => {
    const p = (y * W + x) * 4;
    return data[p + 3] < 20 || (data[p] > 240 && data[p + 1] > 240 && data[p + 2] > 240);
  };
  let minX = W;
  let maxX = 0;
  let minY = H;
  let maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!isMargin(x, y)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  let pipe = sharp(inputPathOrBuf);
  if (maxX > minX + 32 && maxY > minY + 32 && (minX > 4 || minY > 4 || maxX < W - 5 || maxY < H - 5)) {
    const pad = 2;
    const left = clamp(minX + pad, 0, W - 2);
    const top = clamp(minY + pad, 0, H - 2);
    const cw = Math.max(16, maxX - minX + 1 - pad * 2);
    const ch = Math.max(16, maxY - minY + 1 - pad * 2);
    pipe = pipe.extract({ left, top, width: Math.min(cw, W - left), height: Math.min(ch, H - top) });
  }
  await pipe.resize(targetW, targetH, { fit: 'fill', kernel: 'lanczos3' }).png({ compressionLevel: 8 }).toFile(outPath);
}

/**
 * Build a matching-dimension lossless binary PNG hard mask from a 4-color paper stencil.
 * White (255) = occluded foreground/midground/HUD pixels for Nano Banana 3 surgical inpainting;
 * Black (0) = visible background pixels preserved 100% untouched.
 */
export async function buildOcclusionMaskFromStencil(
  stencilInput: Buffer | string,
  targetWidth: number,
  targetHeight: number,
  dilatePx = 6
): Promise<Buffer> {
  const raw = await sharp(stencilInput)
    .resize(targetWidth, targetHeight, { fit: 'fill', kernel: 'nearest' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const labels = new Uint8Array(targetWidth * targetHeight);
  for (let i = 0; i < targetWidth * targetHeight; i++) {
    const p = i * 4;
    labels[i] = classifyMaskPixel(raw[p], raw[p + 1], raw[p + 2]);
  }
  const clean = majorityDespeckle(labels, targetWidth, targetHeight, 2);

  // Foreground/midground/HUD pixels (label > 0) become white edit regions (1); background (0) stays preserved (0)
  let fg = new Uint8Array(targetWidth * targetHeight);
  for (let i = 0; i < clean.length; i++) fg[i] = clean[i] > 0 ? 1 : 0;

  // Dilate mask slightly so seam edges around character silhouettes blend invisibly
  const r = Math.max(0, Math.min(20, Math.round(dilatePx)));
  for (let step = 0; step < r; step++) {
    const next = new Uint8Array(fg);
    for (let y = 0; y < targetHeight; y++) {
      for (let x = 0; x < targetWidth; x++) {
        const idx = y * targetWidth + x;
        if (fg[idx]) continue;
        if (
          (x > 0 && fg[idx - 1]) ||
          (x + 1 < targetWidth && fg[idx + 1]) ||
          (y > 0 && fg[idx - targetWidth]) ||
          (y + 1 < targetHeight && fg[idx + targetWidth])
        ) {
          next[idx] = 1;
        }
      }
    }
    fg = next;
  }

  const rgba = Buffer.alloc(targetWidth * targetHeight * 4);
  for (let i = 0; i < fg.length; i++) {
    const v = fg[i] ? 255 : 0;
    const p = i * 4;
    rgba[p] = v;
    rgba[p + 1] = v;
    rgba[p + 2] = v;
    rgba[p + 3] = 255;
  }
  return sharp(rgba, { raw: { width: targetWidth, height: targetHeight, channels: 4 } })
    .png({ compressionLevel: 6 })
    .toBuffer();
}

export interface ProcessPaperReliefOptions {
  originalPath: string;
  maskPath: string;
  bgPath: string;
  outputDir: string;
  backImagePath?: string | null;
  extendedArtPath?: string | null;
  size?: number;
  title?: string;
  foilMode?: FoilMode;
  slab?: SlabStyle;
  backStyle?: CardBackStyle;
  fxType?: FxType;
  lightColor?: string;
  rimColor?: string;
  maxAlignShift?: number;
}

export async function processPaperRelief(options: ProcessPaperReliefOptions): Promise<DioramaCardManifest> {
  const {
    originalPath,
    maskPath,
    bgPath,
    outputDir,
    backImagePath = null,
    extendedArtPath = null,
    size = 500,
    title = 'Paper-Relief TCG Card',
    foilMode = 'paper-relief',
    slab = 'none',
    backStyle = 'dtcg-main',
    fxType = 'none',
    lightColor = '#fffcf5',
    rimColor = '#f4efe6',
    maxAlignShift = 2,
  } = options;

  const layersDir = path.join(outputDir, 'layers');
  fs.mkdirSync(layersDir, { recursive: true });

  const meta = await sharp(originalPath).metadata();
  const targetW = size;
  const targetH = Math.round(targetW * ((meta.height || 600) / Math.max(1, meta.width || 430)));

  const origBuf = await sharp(originalPath).resize(targetW, targetH, { fit: 'fill', kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();
  const maskBuf = await sharp(maskPath).resize(targetW, targetH, { fit: 'fill', kernel: 'nearest' }).ensureAlpha().raw().toBuffer();
  const bgBuf = await sharp(bgPath).resize(targetW, targetH, { fit: 'cover', kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();

  const rawLabels = new Uint8Array(targetW * targetH);
  for (let i = 0; i < targetW * targetH; i++) {
    const p = i * 4;
    rawLabels[i] = classifyMaskPixel(maskBuf[p], maskBuf[p + 1], maskBuf[p + 2]);
  }
  const cleanLabels = majorityDespeckle(rawLabels, targetW, targetH, 2);
  const origEdges = sobelEdgesLuma(origBuf, targetW, targetH);
  const aligned = alignLabelsFine(origEdges, cleanLabels, targetW, targetH, maxAlignShift);
  const L = aligned.labels;

  // L0: 100% original background pixels where L==0, seamlessly feathered into clean AI BG where occluded
  const l0Float = new Float32Array(targetW * targetH);
  for (let i = 0; i < targetW * targetH; i++) l0Float[i] = L[i] === 0 ? 1.0 : 0.0;
  const l0Blend = boxBlurFloat(l0Float, targetW, targetH, 3);
  const L0 = Buffer.alloc(targetW * targetH * 4);
  for (let i = 0; i < targetW * targetH; i++) {
    const p = i * 4;
    const t = l0Blend[i];
    L0[p] = clamp(Math.round(origBuf[p] * t + bgBuf[p] * (1 - t)), 0, 255);
    L0[p + 1] = clamp(Math.round(origBuf[p + 1] * t + bgBuf[p + 1] * (1 - t)), 0, 255);
    L0[p + 2] = clamp(Math.round(origBuf[p + 2] * t + bgBuf[p + 2] * (1 - t)), 0, 255);
    L0[p + 3] = 255;
  }

  const cutTier = (targetLabel: number): { buf: Buffer; transparentRatio: number } => {
    const baseMask = new Uint8Array(targetW * targetH);
    const higherMask = new Uint8Array(targetW * targetH);
    const rgba = Buffer.alloc(targetW * targetH * 4);
    for (let i = 0; i < targetW * targetH; i++) {
      if (L[i] === targetLabel) {
        baseMask[i] = 1;
        const p = i * 4;
        rgba[p] = origBuf[p];
        rgba[p + 1] = origBuf[p + 1];
        rgba[p + 2] = origBuf[p + 2];
        rgba[p + 3] = 255;
      } else if (L[i] > targetLabel) {
        higherMask[i] = 1;
      }
    }

    const bled =
      targetLabel < 3
        ? bleedLayerUnderOccluder(rgba, baseMask, higherMask, targetW, targetH, 15)
        : { rgba, mask: baseMask };

    const aFloat = new Float32Array(targetW * targetH);
    for (let i = 0; i < targetW * targetH; i++) aFloat[i] = bled.mask[i] ? 1.0 : 0.0;
    const aSmooth = boxBlurFloat(aFloat, targetW, targetH, 1);

    const out = Buffer.from(bled.rgba);
    let transparentPx = 0;
    for (let i = 0; i < targetW * targetH; i++) {
      const a = bled.mask[i] ? Math.max(0.75, aSmooth[i]) : aSmooth[i] * 0.85;
      const alphaByte = a > 0.08 ? clamp(Math.round(a * 255), 0, 255) : 0;
      out[i * 4 + 3] = alphaByte;
      if (alphaByte < 20) transparentPx++;
      if (alphaByte > 0 && !bled.mask[i]) {
        out[i * 4] = origBuf[i * 4];
        out[i * 4 + 1] = origBuf[i * 4 + 1];
        out[i * 4 + 2] = origBuf[i * 4 + 2];
      }
    }
    return { buf: out, transparentRatio: Number((transparentPx / (targetW * targetH)).toFixed(4)) };
  };

  const t1 = cutTier(1);
  const t2 = cutTier(2);
  const t3 = cutTier(3);

  const specs = [
    { id: 'L1_bg', role: 'background', label: 'Recessed Cardstock Background', z: -0.26, paperThick: 0, opaque: true, foilWeight: 0.25, metallic: 0.15, pinFlat: false, buf: L0, tr: 0 },
    { id: 'L2_mid', role: 'midground', label: 'Midground Paper Cutout', z: -0.15, paperThick: 1.4, opaque: false, foilWeight: 0.45, metallic: 0.35, pinFlat: false, buf: t1.buf, tr: t1.transparentRatio },
    { id: 'L3_hero', role: 'hero', label: 'Foreground Hero Paper Cutout', z: -0.055, paperThick: 1.7, opaque: false, foilWeight: 0.55, metallic: 0.45, pinFlat: false, buf: t2.buf, tr: t2.transparentRatio },
    { id: 'L4_hud', role: 'hud', label: 'Front Frame, Badges & Typography', z: 0.0, paperThick: 0, opaque: false, foilWeight: 0.65, metallic: 0.5, pinFlat: true, buf: t3.buf, tr: t3.transparentRatio },
  ];

  const layerEntries: DioramaLayerManifestEntry[] = [];
  const layerPngBufs: Buffer[] = [];

  for (const sp of specs) {
    const relFile = `layers/${sp.id}.png`;
    const pngBuf = await sharp(sp.buf, { raw: { width: targetW, height: targetH, channels: 4 } })
      .png({ compressionLevel: 8 })
      .toBuffer();
    fs.writeFileSync(path.join(outputDir, relFile), pngBuf);
    layerPngBufs.push(pngBuf);

    layerEntries.push({
      id: sp.id,
      role: sp.role,
      label: sp.label,
      file: relFile,
      z: sp.z,
      paperThick: sp.paperThick,
      opaque: sp.opaque,
      foilWeight: sp.foilWeight,
      metallic: sp.metallic,
      pinFlat: sp.pinFlat,
      popout: false,
      motion: { bobX: 0, bobY: 0, rotDeg: 0, alphaPulse: 0 },
      qa: {
        transparentRatio: sp.tr,
        hasGenuineTransparency: !sp.opaque && sp.tr > 0.08,
        warning: null,
      },
    });
  }

  // Save crisp original reference
  await sharp(origBuf, { raw: { width: targetW, height: targetH, channels: 4 } })
    .png({ compressionLevel: 8 })
    .toFile(path.join(outputDir, 'original_clean.png'));

  // Build QA contact strip (4 layers side-by-side)
  const tileW = 240;
  const tileH = Math.round(tileW * (targetH / targetW));
  const resized = await Promise.all(layerPngBufs.map((b) => sharp(b).resize(tileW, tileH).png().toBuffer()));
  await sharp({
    create: { width: tileW * 4 + 40, height: tileH + 16, channels: 4, background: { r: 24, g: 27, b: 36, alpha: 1 } },
  })
    .composite(resized.map((input, idx) => ({ input, left: 8 + idx * (tileW + 8), top: 8 })))
    .png({ compressionLevel: 8 })
    .toFile(path.join(outputDir, 'qa_layers_composite.png'));

  let backImageFile: string | undefined;
  if (backImagePath && fs.existsSync(backImagePath)) {
    backImageFile = 'card_back.png';
    await trimCardMarginsToPng(backImagePath, targetW, targetH, path.join(outputDir, backImageFile));
  }

  let extendedArtFile: string | undefined;
  if (extendedArtPath && fs.existsSync(extendedArtPath)) {
    extendedArtFile = 'extended_art.png';
    await sharp(extendedArtPath)
      .resize(Math.round(targetW * 1.15), Math.round(targetH * 1.15), { kernel: 'lanczos3', fit: 'cover' })
      .png({ compressionLevel: 8 })
      .toFile(path.join(outputDir, extendedArtFile));
  }

  const manifest: DioramaCardManifest = {
    schema: 'bananatcg/v1',
    mode: 'diorama',
    title,
    aspectRatio: Number((targetW / targetH).toFixed(4)),
    size: [targetW, targetH],
    original: 'original_clean.png',
    ...(backImageFile ? { backImage: backImageFile } : {}),
    ...(extendedArtFile ? { extendedArtImage: extendedArtFile } : {}),
    qaComposite: 'qa_layers_composite.png',
    params: {
      depth: 1.05,
      dioramaDepth: 1.05,
      paperThick: 1.1,
      paperGrain: 1.0,
      normalScale: 1.0,
      relief: 1.0,
      lightPower: 1.12,
      lightColor,
      rimColor,
      ambient: 0.72,
      metallic: 0.35,
      shadowStr: 1.05,
      foil: 0.25,
      etch: 0.35,
      foilMode,
      fxType,
      slab,
      backStyle,
    },
    layers: layerEntries,
  };

  fs.writeFileSync(path.join(outputDir, 'card.manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}
