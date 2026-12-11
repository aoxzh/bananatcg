/**
 * BananaTCG G-Buffer Calibrator & TCG Anti-Tear Height Processor (TypeScript)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { CardBackStyle, FoilMode, GbufferCardManifest, SlabStyle } from './types.js';

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function detectGridBounds(rgba: Buffer, W: number, H: number) {
  const colVar = new Float32Array(W);
  const rowVar = new Float32Array(H);

  for (let x = 0; x < W; x++) {
    let sum = 0;
    let sum2 = 0;
    let n = 0;
    for (let y = 0; y < H; y += 2) {
      const i = (y * W + x) * 4;
      const g = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
      sum += g;
      sum2 += g * g;
      n++;
    }
    const m = sum / n;
    colVar[x] = Math.sqrt(Math.max(0, sum2 / n - m * m));
  }

  for (let y = 0; y < H; y++) {
    let sum = 0;
    let sum2 = 0;
    let n = 0;
    for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4;
      const g = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
      sum += g;
      sum2 += g * g;
      n++;
    }
    const m = sum / n;
    rowVar[y] = Math.sqrt(Math.max(0, sum2 / n - m * m));
  }

  const maxTrimX = Math.floor(W * 0.045);
  const maxTrimY = Math.floor(H * 0.045);
  const flatThresh = 3.2;

  let left = 0;
  while (left < maxTrimX && colVar[left] < flatThresh) left++;
  let right = W - 1;
  while (right > W - 1 - maxTrimX && colVar[right] < flatThresh) right--;
  let top = 0;
  while (top < maxTrimY && rowVar[top] < flatThresh) top++;
  let bottom = H - 1;
  while (bottom > H - 1 - maxTrimY && rowVar[bottom] < flatThresh) bottom--;

  const midX = Math.floor((left + right) / 2);
  const midY = Math.floor((top + bottom) / 2);
  let gutterLeft = midX;
  let gutterRight = midX;
  let gutterTop = midY;
  let gutterBottom = midY;

  const searchR = 14;
  let minColV = Infinity;
  let bestMidX = midX;
  for (let x = midX - searchR; x <= midX + searchR; x++) {
    if (x > left && x < right && colVar[x] < minColV) {
      minColV = colVar[x];
      bestMidX = x;
    }
  }
  if (minColV < flatThresh * 1.4) {
    gutterLeft = bestMidX;
    gutterRight = bestMidX;
    while (gutterLeft > midX - searchR && colVar[gutterLeft] < flatThresh * 1.6) gutterLeft--;
    while (gutterRight < midX + searchR && colVar[gutterRight] < flatThresh * 1.6) gutterRight++;
  }

  let minRowV = Infinity;
  let bestMidY = midY;
  for (let y = midY - searchR; y <= midY + searchR; y++) {
    if (y > top && y < bottom && rowVar[y] < minRowV) {
      minRowV = rowVar[y];
      bestMidY = y;
    }
  }
  if (minRowV < flatThresh * 1.4) {
    gutterTop = bestMidY;
    gutterBottom = bestMidY;
    while (gutterTop > midY - searchR && rowVar[gutterTop] < flatThresh * 1.6) gutterTop--;
    while (gutterBottom < midY + searchR && rowVar[gutterBottom] < flatThresh * 1.6) gutterBottom++;
  }

  const inset = 2;
  const q1: Rect = { left: left + inset, top: top + inset, width: gutterLeft - left - inset * 2, height: gutterTop - top - inset * 2 };
  const q2: Rect = { left: gutterRight + inset, top: top + inset, width: right - gutterRight - inset * 2, height: gutterTop - top - inset * 2 };
  const q3: Rect = { left: left + inset, top: gutterBottom + inset, width: gutterLeft - left - inset * 2, height: bottom - gutterBottom - inset * 2 };
  const q4: Rect = { left: gutterRight + inset, top: gutterBottom + inset, width: right - gutterRight - inset * 2, height: bottom - gutterBottom - inset * 2 };

  return {
    q1,
    q2,
    q3,
    q4,
    trimmed: { left, right: W - 1 - right, top, bottom: H - 1 - bottom },
    gutters: { x: gutterRight - gutterLeft, y: gutterBottom - gutterTop },
  };
}

function rgbaToLuma(rgba: Buffer, W: number, H: number): Float32Array {
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    out[i] = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
  }
  return out;
}

function rgbaToNormalSignal(rgba: Buffer, W: number, H: number): Float32Array {
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    const nx = (rgba[p] / 255) * 2 - 1;
    const ny = (rgba[p + 1] / 255) * 2 - 1;
    const nz = (rgba[p + 2] / 255) * 2 - 1;
    out[i] = Math.hypot(nx, ny, nz - 1);
  }
  return out;
}

function sobelMagnitude(field: Float32Array, W: number, H: number): Float32Array {
  const mag = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) {
    const row = y * W;
    for (let x = 1; x < W - 1; x++) {
      const gx =
        -field[row - W + x - 1] + field[row - W + x + 1] -
        2 * field[row + x - 1] + 2 * field[row + x + 1] -
        field[row + W + x - 1] + field[row + W + x + 1];
      const gy =
        -field[row - W + x - 1] - 2 * field[row - W + x] - field[row - W + x + 1] +
        field[row + W + x - 1] + 2 * field[row + W + x] + field[row + W + x + 1];
      mag[row + x] = Math.hypot(gx, gy);
    }
  }
  return mag;
}

function downsampleField(field: Float32Array, W: number, H: number, factor: number) {
  const w2 = Math.floor(W / factor);
  const h2 = Math.floor(H / factor);
  const out = new Float32Array(w2 * h2);
  for (let y = 0; y < h2; y++) {
    for (let x = 0; x < w2; x++) {
      let sum = 0;
      for (let dy = 0; dy < factor; dy++) {
        for (let dx = 0; dx < factor; dx++) {
          sum += field[(y * factor + dy) * W + (x * factor + dx)];
        }
      }
      out[y * w2 + x] = sum / (factor * factor);
    }
  }
  return { data: out, width: w2, height: h2 };
}

function boxBlurFloat(src: Float32Array, W: number, H: number, radius: number): Float32Array {
  if (radius <= 0) return new Float32Array(src);
  const tmp = new Float32Array(W * H);
  const dst = new Float32Array(W * H);
  const win = radius * 2 + 1;

  for (let y = 0; y < H; y++) {
    const row = y * W;
    let sum = 0;
    for (let dx = -radius; dx <= radius; dx++) sum += src[row + clamp(dx, 0, W - 1)];
    for (let x = 0; x < W; x++) {
      tmp[row + x] = sum / win;
      sum += src[row + clamp(x + radius + 1, 0, W - 1)] - src[row + clamp(x - radius, 0, W - 1)];
    }
  }

  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let dy = -radius; dy <= radius; dy++) sum += tmp[clamp(dy, 0, H - 1) * W + x];
    for (let y = 0; y < H; y++) {
      dst[y * W + x] = sum / win;
      sum += tmp[clamp(y + radius + 1, 0, H - 1) * W + x] - tmp[clamp(y - radius, 0, H - 1) * W + x];
    }
  }
  return dst;
}

function findOptimalShift(refEdges: Float32Array, tgtEdges: Float32Array, W: number, H: number, maxShift = 18) {
  const factor = W > 420 ? 3 : 2;
  const rDs = downsampleField(refEdges, W, H, factor);
  const tDs = downsampleField(tgtEdges, W, H, factor);
  const rBlur = boxBlurFloat(rDs.data, rDs.width, rDs.height, 2);
  const tBlur = boxBlurFloat(tDs.data, tDs.width, tDs.height, 2);

  const cw = rDs.width;
  const ch = rDs.height;
  const range = Math.ceil(maxShift / factor);
  const margin = range + 4;

  const evalScore = (ref: Float32Array, tgt: Float32Array, w: number, h: number, dx: number, dy: number, pad: number) => {
    let dot = 0;
    let nr = 0;
    let nt = 0;
    for (let y = pad; y < h - pad; y++) {
      const rRow = y * w;
      const tRow = (y - dy) * w;
      for (let x = pad; x < w - pad; x++) {
        const rv = ref[rRow + x];
        const tv = tgt[tRow + (x - dx)];
        dot += rv * tv;
        nr += rv * rv;
        nt += tv * tv;
      }
    }
    return dot / (Math.sqrt(nr * nt) + 1e-8);
  };

  let bestScore = -1;
  let bestDx = 0;
  let bestDy = 0;
  for (let dy = -range; dy <= range; dy++) {
    for (let dx = -range; dx <= range; dx++) {
      const score = evalScore(rBlur, tBlur, cw, ch, dx, dy, margin);
      if (score > bestScore) {
        bestScore = score;
        bestDx = dx;
        bestDy = dy;
      }
    }
  }

  const fPad = maxShift + 8;
  const rFine = boxBlurFloat(refEdges, W, H, 1);
  const tFine = boxBlurFloat(tgtEdges, W, H, 1);
  let fDx = bestDx * factor;
  let fDy = bestDy * factor;
  let fScore = evalScore(rFine, tFine, W, H, fDx, fDy, fPad);

  for (let dy = fDy - factor; dy <= fDy + factor; dy++) {
    for (let dx = fDx - factor; dx <= fDx + factor; dx++) {
      if (Math.abs(dx) > maxShift || Math.abs(dy) > maxShift) continue;
      const s = evalScore(rFine, tFine, W, H, dx, dy, fPad);
      if (s > fScore) {
        fScore = s;
        fDx = dx;
        fDy = dy;
      }
    }
  }

  const zeroScore = evalScore(rFine, tFine, W, H, 0, 0, fPad);
  if (fScore < zeroScore + 0.008) {
    return { dx: 0, dy: 0, score: zeroScore };
  }
  return { dx: fDx, dy: fDy, score: fScore };
}

function shiftRGBA(rgba: Buffer, W: number, H: number, dx: number, dy: number): Buffer {
  if (dx === 0 && dy === 0) return Buffer.from(rgba);
  const out = Buffer.alloc(rgba.length);
  for (let y = 0; y < H; y++) {
    const sy = clamp(y - dy, 0, H - 1);
    for (let x = 0; x < W; x++) {
      const sx = clamp(x - dx, 0, W - 1);
      const di = (y * W + x) * 4;
      const si = (sy * W + sx) * 4;
      out[di] = rgba[si];
      out[di + 1] = rgba[si + 1];
      out[di + 2] = rgba[si + 2];
      out[di + 3] = rgba[si + 3];
    }
  }
  return out;
}

function dilateMaxFloat(src: Float32Array, W: number, H: number, radius: number): Float32Array {
  if (radius <= 0) return new Float32Array(src);
  const tmp = new Float32Array(W * H);
  const dst = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      let mx = 0;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(W - 1, x + radius);
      for (let k = x0; k <= x1; k++) {
        if (src[row + k] > mx) mx = src[row + k];
      }
      tmp[row + x] = mx;
    }
  }
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      let mx = 0;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(H - 1, y + radius);
      for (let k = y0; k <= y1; k++) {
        if (tmp[k * W + x] > mx) mx = tmp[k * W + x];
      }
      dst[y * W + x] = mx;
    }
  }
  return dst;
}

function bilateralSmooth(src: Float32Array, W: number, H: number, radius: number, sigmaSpace: number, sigmaRange: number): Float32Array {
  const dst = new Float32Array(W * H);
  const inv2S = 1 / (2 * sigmaSpace * sigmaSpace);
  const inv2R = 1 / (2 * sigmaRange * sigmaRange);
  const spKernel: Array<{ dx: number; dy: number; w: number }> = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      spKernel.push({ dx, dy, w: Math.exp(-(dx * dx + dy * dy) * inv2S) });
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = src[y * W + x];
      let sum = 0;
      let wSum = 0;
      for (let k = 0; k < spKernel.length; k++) {
        const { dx, dy, w } = spKernel[k];
        const v = src[clamp(y + dy, 0, H - 1) * W + clamp(x + dx, 0, W - 1)];
        const d = v - c;
        const wt = w * Math.exp(-(d * d) * inv2R);
        sum += v * wt;
        wSum += wt;
      }
      dst[y * W + x] = sum / (wSum + 1e-8);
    }
  }
  return dst;
}

function percentileNormalize(field: Float32Array, loPct = 0.015, hiPct = 0.992): Float32Array {
  const hist = new Uint32Array(256);
  for (let i = 0; i < field.length; i++) hist[clamp(Math.round(field[i] * 255), 0, 255)]++;
  const total = field.length;
  let acc = 0;
  let lo = 0;
  let hi = 255;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= total * loPct) { lo = i; break; }
  }
  acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= total * hiPct) { hi = i; break; }
  }
  const loF = lo / 255;
  const span = Math.max(0.15, (hi - lo) / 255);
  const out = new Float32Array(field.length);
  for (let i = 0; i < field.length; i++) out[i] = clamp((field[i] - loF) / span, 0, 1);
  return out;
}

function edgeAntiTearSmooth(depthRaw: Float32Array, maskField: Float32Array, W: number, H: number, smoothStrength = 1.0, cliffBevel = 0.72): Float32Array {
  const norm = percentileNormalize(depthRaw);
  const dilated = dilateMaxFloat(norm, W, H, Math.max(1, Math.round(2 * smoothStrength)));
  const blended = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const m = maskField[i];
    blended[i] = m > 0.15 && m < 0.92 ? Math.max(norm[i], norm[i] * 0.58 + dilated[i] * 0.42) : norm[i];
  }
  const bilat = bilateralSmooth(blended, W, H, Math.max(2, Math.round(4 * smoothStrength)), 2.8 * smoothStrength, 0.11);
  const grad = sobelMagnitude(bilat, W, H);
  const softBevel = boxBlurFloat(bilat, W, H, Math.max(3, Math.round(6 * smoothStrength)));
  const finalDepth = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const cliffFactor = clamp((grad[i] - 0.16) * 2.2, 0, 1) * cliffBevel;
    finalDepth[i] = clamp(bilat[i] * (1 - cliffFactor) + softBevel[i] * cliffFactor, 0, 1);
  }
  return boxBlurFloat(finalDepth, W, H, 1);
}

function calibrateNormalMap(normalRGBA: Buffer, depthSmooth: Float32Array, albedoLuma: Float32Array, W: number, H: number, microRelief = 0.18) {
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (let y = 2; y < H - 2; y += 2) {
    for (let x = 2; x < W - 2; x += 2) {
      const i = y * W + x;
      const dDx = (depthSmooth[i + 1] - depthSmooth[i - 1]) * 0.5;
      const dDy = (depthSmooth[i + W] - depthSmooth[i - W]) * 0.5;
      if (Math.hypot(dDx, dDy) < 0.008) continue;
      const p = i * 4;
      const nx = (normalRGBA[p] / 255) * 2 - 1;
      const ny = (normalRGBA[p + 1] / 255) * 2 - 1;
      sumX += nx * -dDx;
      sumY += ny * dDy;
      count++;
    }
  }
  const corrX = count ? sumX / count : 0;
  const corrY = count ? sumY / count : 0;
  const flipY = corrY < -0.0001;
  const flipX = corrX < -0.0001;

  const out = Buffer.alloc(normalRGBA.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const p = i * 4;
      let nx = (normalRGBA[p] / 255) * 2 - 1;
      let ny = (normalRGBA[p + 1] / 255) * 2 - 1;
      let nz = (normalRGBA[p + 2] / 255) * 2 - 1;
      if (flipX) nx = -nx;
      if (flipY) ny = -ny;
      nz = Math.max(nz, 0.24);
      if (microRelief > 0 && x > 0 && x < W - 1 && y > 0 && y < H - 1) {
        const gx = (albedoLuma[i + 1] - albedoLuma[i - 1]) * 0.5;
        const gy = (albedoLuma[i + W] - albedoLuma[i - W]) * 0.5;
        nx += -gx * microRelief * 1.4;
        ny += gy * microRelief * 1.4;
      }
      const len = Math.hypot(nx, ny, nz) || 1;
      out[p] = clamp(Math.round(((nx / len) * 0.5 + 0.5) * 255), 0, 255);
      out[p + 1] = clamp(Math.round(((ny / len) * 0.5 + 0.5) * 255), 0, 255);
      out[p + 2] = clamp(Math.round(((nz / len) * 0.5 + 0.5) * 255), 0, 255);
      out[p + 3] = 255;
    }
  }
  return { rgba: out, flipX, flipY, corrX, corrY };
}

function cleanMaskField(maskRaw: Float32Array, W: number, H: number): Float32Array {
  const blurred = boxBlurFloat(maskRaw, W, H, 1);
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const t = clamp((blurred[i] - 0.14) / 0.72, 0, 1);
    out[i] = t * t * (3 - 2 * t);
  }
  return out;
}

function floatToGrayRGBA(field: Float32Array, W: number, H: number): Buffer {
  const buf = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = clamp(Math.round(field[i] * 255), 0, 255);
    const p = i * 4;
    buf[p] = buf[p + 1] = buf[p + 2] = v;
    buf[p + 3] = 255;
  }
  return buf;
}

function buildVerifyOverlay(albedoRGBA: Buffer, depthSmooth: Float32Array, maskField: Float32Array, W: number, H: number): Buffer {
  const dEdge = sobelMagnitude(depthSmooth, W, H);
  const mEdge = sobelMagnitude(maskField, W, H);
  const out = Buffer.alloc(albedoRGBA.length);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    const de = clamp(dEdge[i] * 3.5, 0, 1);
    const me = clamp(mEdge[i] * 3.0, 0, 1);
    out[p] = clamp(Math.round(albedoRGBA[p] * (1 - me * 0.7) + 255 * me * 0.8), 0, 255);
    out[p + 1] = clamp(Math.round(albedoRGBA[p + 1] * (1 - de * 0.65) + 255 * de * 0.85), 0, 255);
    out[p + 2] = clamp(Math.round(albedoRGBA[p + 2] * (1 - de * 0.5) + 255 * de * 0.9), 0, 255);
    out[p + 3] = 255;
  }
  return out;
}

export interface ProcessGbufferOptions {
  inputPath: string;
  outputDir: string;
  hiResAlbedoPath?: string | null;
  backImagePath?: string | null;
  extendedArtPath?: string | null;
  size?: number;
  title?: string;
  foilMode?: FoilMode | string;
  etch?: number;
  slab?: SlabStyle | string;
  backStyle?: CardBackStyle | string;
  lightColor?: string;
  rimColor?: string;
  smoothStrength?: number;
  cliffBevel?: number;
  microRelief?: number;
  upscaledWithNanoBanana?: boolean;
}

export async function processGbuffer(options: ProcessGbufferOptions): Promise<GbufferCardManifest> {
  const {
    inputPath,
    outputDir,
    hiResAlbedoPath = null,
    backImagePath = null,
    extendedArtPath = null,
    size = 640,
    title = path.basename(outputDir || 'card'),
    foilMode = 'sar-etch',
    etch = 0.85,
    slab = 'none',
    backStyle = 'dtcg-main',
    lightColor = '#fff4de',
    rimColor = '#63d8ff',
    smoothStrength = 1.0,
    cliffBevel = 0.72,
    microRelief = 0.18,
    upscaledWithNanoBanana = false,
  } = options;

  fs.mkdirSync(outputDir, { recursive: true });

  const { data: rawData, info: rawInfo } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = detectGridBounds(rawData, rawInfo.width, rawInfo.height);
  const targetW = size;
  let targetH = Math.round(targetW * (grid.q1.height / Math.max(1, grid.q1.width)));

  if (hiResAlbedoPath && fs.existsSync(hiResAlbedoPath)) {
    const origMeta = await sharp(hiResAlbedoPath).metadata();
    if (origMeta.width && origMeta.height) {
      targetH = Math.round(targetW * (origMeta.height / origMeta.width));
    }
  }

  const extractQuad = async (rect: Rect) =>
    sharp(inputPath)
      .extract({
        left: Math.max(0, Math.round(rect.left)),
        top: Math.max(0, Math.round(rect.top)),
        width: Math.max(16, Math.round(rect.width)),
        height: Math.max(16, Math.round(rect.height)),
      })
      .resize(targetW, targetH, { kernel: 'lanczos3', fit: 'fill' })
      .ensureAlpha()
      .raw()
      .toBuffer();

  const [q1Raw, q2Raw, q3Raw, q4Raw] = await Promise.all([
    extractQuad(grid.q1),
    extractQuad(grid.q2),
    extractQuad(grid.q3),
    extractQuad(grid.q4),
  ]);

  let albedoBuf = q1Raw;
  let hiResGrafted = false;
  if (hiResAlbedoPath && fs.existsSync(hiResAlbedoPath)) {
    albedoBuf = await sharp(hiResAlbedoPath)
      .flatten({ background: '#0b1020' })
      .resize(targetW, targetH, { kernel: 'lanczos3', fit: 'fill' })
      .ensureAlpha()
      .raw()
      .toBuffer();
    hiResGrafted = true;
  }

  const albedoLuma = rgbaToLuma(albedoBuf, targetW, targetH);
  const albedoEdges = sobelMagnitude(albedoLuma, targetW, targetH);
  const depthEdges = sobelMagnitude(rgbaToLuma(q2Raw, targetW, targetH), targetW, targetH);
  const normalEdges = sobelMagnitude(rgbaToNormalSignal(q3Raw, targetW, targetH), targetW, targetH);
  const maskEdges = sobelMagnitude(rgbaToLuma(q4Raw, targetW, targetH), targetW, targetH);

  const shiftDepth = findOptimalShift(albedoEdges, depthEdges, targetW, targetH);
  const shiftNormal = findOptimalShift(albedoEdges, normalEdges, targetW, targetH);
  const shiftMask = findOptimalShift(albedoEdges, maskEdges, targetW, targetH);

  const q2Aligned = shiftRGBA(q2Raw, targetW, targetH, shiftDepth.dx, shiftDepth.dy);
  const q3Aligned = shiftRGBA(q3Raw, targetW, targetH, shiftNormal.dx, shiftNormal.dy);
  const q4Aligned = shiftRGBA(q4Raw, targetW, targetH, shiftMask.dx, shiftMask.dy);

  const maskField = cleanMaskField(rgbaToLuma(q4Aligned, targetW, targetH), targetW, targetH);
  const depthSmooth = edgeAntiTearSmooth(rgbaToLuma(q2Aligned, targetW, targetH), maskField, targetW, targetH, smoothStrength, cliffBevel);
  const normalCal = calibrateNormalMap(q3Aligned, depthSmooth, albedoLuma, targetW, targetH, microRelief);

  const depthSmoothRGBA = floatToGrayRGBA(depthSmooth, targetW, targetH);
  const maskRGBA = floatToGrayRGBA(maskField, targetW, targetH);
  const verifyRGBA = buildVerifyOverlay(albedoBuf, depthSmooth, maskField, targetW, targetH);

  const [albedoPng, depthPng, normalPng, maskPng] = await Promise.all([
    sharp(albedoBuf, { raw: { width: targetW, height: targetH, channels: 4 } }).png({ compressionLevel: 8 }).toBuffer(),
    sharp(depthSmoothRGBA, { raw: { width: targetW, height: targetH, channels: 4 } }).png({ compressionLevel: 8 }).toBuffer(),
    sharp(normalCal.rgba, { raw: { width: targetW, height: targetH, channels: 4 } }).png({ compressionLevel: 8 }).toBuffer(),
    sharp(maskRGBA, { raw: { width: targetW, height: targetH, channels: 4 } }).png({ compressionLevel: 8 }).toBuffer(),
  ]);

  await Promise.all([
    fs.promises.writeFile(path.join(outputDir, 'albedo.png'), albedoPng),
    fs.promises.writeFile(path.join(outputDir, 'depth_smooth.png'), depthPng),
    fs.promises.writeFile(path.join(outputDir, 'normal.png'), normalPng),
    fs.promises.writeFile(path.join(outputDir, 'mask.png'), maskPng),
    sharp(verifyRGBA, { raw: { width: targetW, height: targetH, channels: 4 } })
      .png({ compressionLevel: 8 })
      .toFile(path.join(outputDir, '_verify_alignment.png')),
    sharp({
      create: { width: targetW * 2, height: targetH * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } },
    })
      .composite([
        { input: albedoPng, left: 0, top: 0 },
        { input: depthPng, left: targetW, top: 0 },
        { input: normalPng, left: 0, top: targetH },
        { input: maskPng, left: targetW, top: targetH },
      ])
      .png({ compressionLevel: 8 })
      .toFile(path.join(outputDir, 'gbuffer_2x2.png')),
  ]);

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

  const manifest: GbufferCardManifest = {
    schema: 'bananatcg/v1',
    mode: 'gbuffer',
    title,
    aspectRatio: Number((targetW / targetH).toFixed(4)),
    quadrantSize: [targetW, targetH],
    sheet: 'gbuffer_2x2.png',
    ...(backImageFile ? { backImage: backImageFile } : {}),
    ...(extendedArtFile ? { extendedArtImage: extendedArtFile } : {}),
    params: {
      depth: 0.096,
      normalScale: 1.68,
      relief: 1.15,
      lightPower: 1.48,
      lightColor,
      rimColor,
      ambient: 0.24,
      metallic: 0.96,
      shadowStr: 0.78,
      foil: 0.9,
      etch,
      foilMode,
      slab,
      backStyle,
    },
    calibration: {
      hiResGrafted,
      upscaledWithNanoBanana,
      trimmed: grid.trimmed,
      gutters: grid.gutters,
      shifts: {
        depth: { dx: shiftDepth.dx, dy: shiftDepth.dy, score: Number(shiftDepth.score.toFixed(4)) },
        normal: { dx: shiftNormal.dx, dy: shiftNormal.dy, score: Number(shiftNormal.score.toFixed(4)) },
        mask: { dx: shiftMask.dx, dy: shiftMask.dy, score: Number(shiftMask.score.toFixed(4)) },
      },
      normalPolarity: {
        flipX: normalCal.flipX,
        flipY: normalCal.flipY,
        corrX: Number(normalCal.corrX.toFixed(5)),
        corrY: Number(normalCal.corrY.toFixed(5)),
      },
    },
  };

  fs.writeFileSync(path.join(outputDir, 'card.manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}
