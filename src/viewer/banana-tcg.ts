/**
 * <banana-tcg> — Strict TypeScript Zero-Dependency WebGL 3D Holographic TCG Card Web Component
 *
 * Supports:
 *   - 40-Step G-Buffer POM Mode with 3-Tier Per-Element Sculpted Relief & Cavity AO
 *   - Multi-Layer Pop-Out 3D Shadowbox Diorama Mode with Volumetric Extruded Side-Walls
 *   - Instant Zero-API Local Multi-Cue Emboss Mode (`flat-src`)
 *   - Authentic TCG Crafts: PTCG SAR Fingerprint Etching, DTCG SP 24K Gold Relief, OPCG Manga Radial Etch, Cosmos Swirl
 *   - Clean Collector Cases (Default `none` = pure unobstructed card; plus `onetouch`, `extended`, `ars`, `bgs-black`, `psa`)
 *   - First-class Custom Card Back upload (`back-src`) + 8 copyright-safe TCG collector backs
 *   - Pure-TS Browser-Side 3D Perspective Animated GIF Export (`exportGif`) & Live Snapshot Manifest (`exportSnapshotManifest`)
 */
import type {
  CardBackStyle,
  CardManifest,
  CardMode,
  CardRenderParams,
  DioramaLayerManifestEntry,
  FoilMode,
  SlabStyle,
  SpinMode,
} from '../core/types.js';
import { DIORAMA_FRAG_SRC, GBUFFER_FRAG_SRC, VERT_SRC } from './shaders.js';
import { BACK_STYLE_KEYS, CARD_BACKS } from './card-backs.js';
import {
  encode3dCardGif,
  rasterizeBackToCanvas,
  type Export3dGifOptions,
  type GifExportMode,
} from './gif-exporter.js';
import { buildStandaloneCardHtml } from './standalone-html.js';

export const FOIL_MAP: Record<string, number> = {
  'sar-etch': 0,
  'dtcg-sp': 1,
  'opcg-manga': 2,
  cosmos: 3,
  gold: 4,
  prism: 5,
  'sec-dual': 1,
  pbr: 6,
  'paper-relief': 7,
  'paper-gold': 8,
};

const FOIL_NAMES: FoilMode[] = [
  'sar-etch',
  'dtcg-sp',
  'opcg-manga',
  'cosmos',
  'gold',
  'prism',
  'pbr',
  'paper-relief',
  'paper-gold',
];

/**
 * Browser-side auto-trim for uploaded card-back scans that carry white or transparent outer padding.
 */
export async function trimWhiteMarginsDataUri(dataUri: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const W = img.naturalWidth || img.width;
      const H = img.naturalHeight || img.height;
      if (W < 32 || H < 32) { resolve(dataUri); return; }
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, W, H).data;
      const isBg = (x: number, y: number) => {
        const p = (y * W + x) * 4;
        return d[p + 3] < 20 || (d[p] > 240 && d[p + 1] > 240 && d[p + 2] > 240);
      };
      let minX = W, maxX = 0, minY = H, maxY = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (!isBg(x, y)) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX > minX + 32 && maxY > minY + 32 && (minX > 4 || minY > 4 || maxX < W - 5 || maxY < H - 5)) {
        const pad = 2;
        const sx = Math.min(W - 2, minX + pad);
        const sy = Math.min(H - 2, minY + pad);
        const sw = Math.max(16, Math.min(W - sx, maxX - minX + 1 - pad * 2));
        const sh = Math.max(16, Math.min(H - sy, maxY - minY + 1 - pad * 2));
        const out = document.createElement('canvas');
        out.width = sw;
        out.height = sh;
        out.getContext('2d')!.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(out.toDataURL('image/png'));
      } else {
        resolve(dataUri);
      }
    };
    img.onerror = () => resolve(dataUri);
    img.src = dataUri;
  });
}

export const DEBUG_MAP: Record<string, number> = {
  final: 0,
  albedo: 1,
  depth: 2,
  normal: 3,
  mask: 4,
  sheet2x2: 5,
  clay: 6,
  exploded: 7,
};

const VALID_SLABS = new Set<SlabStyle>(['none', 'onetouch', 'ars', 'bgs-black', 'psa', 'extended']);

function normalizeSlab(val: string | null | undefined): SlabStyle {
  if (!val || val === 'none') return 'none';
  if (val === 'graded') return 'psa';
  if (val === 'obsidian') return 'bgs-black';
  return VALID_SLABS.has(val as SlabStyle) ? (val as SlabStyle) : 'none';
}

function parseHexColor(hex: string | null | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  }
  return fallback;
}

function rgbToHex(rgb: [number, number, number]): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return `#${c(rgb[0])}${c(rgb[1])}${c(rgb[2])}`;
}

function sourceToDataUri(source: HTMLImageElement | HTMLCanvasElement): string {
  if (source instanceof HTMLCanvasElement) {
    return source.toDataURL('image/png');
  }
  const c = document.createElement('canvas');
  c.width = source.naturalWidth || source.width || 512;
  c.height = source.naturalHeight || source.height || 720;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

function fastBoxBlur(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius <= 0) return new Float32Array(src);
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let k = -radius; k <= radius; k++) sum += src[row + Math.max(0, Math.min(w - 1, k))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / win;
      const addX = Math.min(w - 1, x + radius + 1);
      const subX = Math.max(0, x - radius);
      sum += src[row + addX] - src[row + subX];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let k = -radius; k <= radius; k++) sum += tmp[Math.max(0, Math.min(h - 1, k)) * w + x];
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum / win;
      const addY = Math.min(h - 1, y + radius + 1);
      const subY = Math.max(0, y - radius);
      sum += tmp[addY * w + x] - tmp[subY * w + x];
    }
  }
  return dst;
}

function browserAntiTearProcess(img: HTMLImageElement | HTMLCanvasElement): HTMLCanvasElement {
  const w = img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
  const h = img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;
  const qw = Math.floor(w / 2);
  const qh = Math.floor(h / 2);
  const canvas = document.createElement('canvas');
  canvas.width = qw * 2;
  canvas.height = qh * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const dData = ctx.getImageData(qw, 0, qw, qh);
  const src = dData.data;
  const gray = new Float32Array(qw * qh);
  for (let i = 0; i < qw * qh; i++) gray[i] = src[i * 4] / 255;

  const blur = fastBoxBlur(gray, qw, qh, 2);
  for (let i = 0; i < qw * qh; i++) {
    const v = Math.max(0, Math.min(255, Math.round((gray[i] * 0.58 + blur[i] * 0.42) * 255)));
    src[i * 4] = src[i * 4 + 1] = src[i * 4 + 2] = v;
  }
  ctx.putImageData(dData, qw, 0);
  return canvas;
}

/**
 * Multi-Cue Zero-API Sculpted Relief G-Buffer Synthesizer.
 * Separates dark recessed backgrounds from high-contrast foreground silhouettes,
 * TCG borders, embossed badges, and fine element highlights so even flat PNG drops
 * immediately exhibit unmistakable per-element 3D relief & embossing.
 */
function synthesizeLocalGbufferFromFlatCard(img: HTMLImageElement | HTMLCanvasElement): HTMLCanvasElement {
  const natW = (img instanceof HTMLImageElement ? img.naturalWidth : img.width) || 430;
  const natH = (img instanceof HTMLImageElement ? img.naturalHeight : img.height) || 600;
  const maxW = 540;
  const scale = natW > maxW ? maxW / natW : 1;
  const qw = Math.max(128, Math.round(natW * scale));
  const qh = Math.max(128, Math.round(natH * scale));

  const qCanvas = document.createElement('canvas');
  qCanvas.width = qw;
  qCanvas.height = qh;
  const qCtx = qCanvas.getContext('2d')!;
  qCtx.fillStyle = '#090d1c';
  qCtx.fillRect(0, 0, qw, qh);
  qCtx.drawImage(img, 0, 0, qw, qh);

  const src = qCtx.getImageData(0, 0, qw, qh).data;
  const luma = new Float32Array(qw * qh);
  const sat = new Float32Array(qw * qh);

  for (let i = 0; i < qw * qh; i++) {
    const p = i * 4;
    const r = src[p] / 255;
    const g = src[p + 1] / 255;
    const b = src[p + 2] / 255;
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sat[i] = (mx - mn) / (mx + 0.001);
  }

  // Sobel edge energy captures crisp character outlines, armor, text, badges & frame lines
  const edge = new Float32Array(qw * qh);
  for (let y = 1; y < qh - 1; y++) {
    for (let x = 1; x < qw - 1; x++) {
      const i = y * qw + x;
      const gx =
        -luma[i - qw - 1] + luma[i - qw + 1] -
        2 * luma[i - 1] + 2 * luma[i + 1] -
        luma[i + qw - 1] + luma[i + qw + 1];
      const gy =
        -luma[i - qw - 1] - 2 * luma[i - qw] - luma[i - qw + 1] +
        luma[i + qw - 1] + 2 * luma[i + qw] + luma[i + qw + 1];
      edge[i] = Math.min(1, Math.hypot(gx, gy) * 1.15);
    }
  }

  const localDetail = fastBoxBlur(edge, qw, qh, 4);
  const fgEnergy = fastBoxBlur(edge, qw, qh, 16);
  const lumaBroad = fastBoxBlur(luma, qw, qh, 14);

  const rawDepth = new Float32Array(qw * qh);
  const mask = new Float32Array(qw * qh);
  let minD = 99;
  let maxD = -99;

  for (let y = 0; y < qh; y++) {
    const uvy = y / qh;
    const ny = (uvy - 0.44) * 1.85;
    for (let x = 0; x < qw; x++) {
      const uvx = x / qw;
      const nx = (uvx - 0.5) * 2.0;
      const i = y * qw + x;
      const radial = Math.max(0, 1.0 - Math.hypot(nx * 0.90, ny * 0.84));
      const edgeDist = Math.min(Math.min(uvx, 1 - uvx), Math.min(uvy, 1 - uvy));
      // Raised embossed TCG outer card frame ridge around 2%..6.5% margin
      const frameRaise = edgeDist > 0.012 && edgeDist < 0.068
        ? Math.sin(((edgeDist - 0.012) / 0.056) * Math.PI) * 0.28
        : 0;
      // Local contrast pop lifts bright foreground details above surrounding dark areas
      const localPop = Math.max(-0.18, Math.min(0.32, (luma[i] - lumaBroad[i]) * 0.85));
      const d =
        0.10 +
        radial * radial * 0.28 +
        Math.min(1, fgEnergy[i] * 2.8) * 0.36 +
        Math.min(1, localDetail[i] * 2.2) * 0.22 +
        luma[i] * 0.24 +
        sat[i] * 0.14 +
        localPop +
        frameRaise;
      rawDepth[i] = d;
      if (d < minD) minD = d;
      if (d > maxD) maxD = d;

      const m = radial * 0.48 + sat[i] * 0.38 + Math.min(1, localDetail[i] * 2.4) * 0.32 + frameRaise * 1.8 + (luma[i] > 0.72 ? 0.28 : 0);
      mask[i] = Math.max(0, Math.min(1, m));
    }
  }

  const span = Math.max(0.2, maxD - minD);
  const normD = new Float32Array(qw * qh);
  for (let i = 0; i < qw * qh; i++) {
    const t = Math.max(0, Math.min(1, (rawDepth[i] - minD) / span));
    // Gentle S-curve deepens valleys and lifts foreground elements distinctly
    normD[i] = 0.05 + 0.92 * (t * t * (3 - 2 * t));
  }
  const smoothD = fastBoxBlur(normD, qw, qh, 1);

  const out = document.createElement('canvas');
  out.width = qw * 2;
  out.height = qh * 2;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(qCanvas, 0, 0);

  const depthImg = ctx.createImageData(qw, qh);
  const normImg = ctx.createImageData(qw, qh);
  const maskImg = ctx.createImageData(qw, qh);

  for (let y = 0; y < qh; y++) {
    for (let x = 0; x < qw; x++) {
      const i = y * qw + x;
      const p = i * 4;
      const dv = Math.round(Math.max(0, Math.min(1, smoothD[i])) * 255);
      depthImg.data[p] = depthImg.data[p + 1] = depthImg.data[p + 2] = dv;
      depthImg.data[p + 3] = 255;
      const mv = Math.round(Math.max(0, Math.min(1, mask[i])) * 255);
      maskImg.data[p] = maskImg.data[p + 1] = maskImg.data[p + 2] = mv;
      maskImg.data[p + 3] = 255;

      const xl1 = Math.max(0, x - 1);
      const xr1 = Math.min(qw - 1, x + 1);
      const yt1 = Math.max(0, y - 1);
      const yb1 = Math.min(qh - 1, y + 1);
      const xl3 = Math.max(0, x - 3);
      const xr3 = Math.min(qw - 1, x + 3);
      const yt3 = Math.max(0, y - 3);
      const yb3 = Math.min(qh - 1, y + 3);

      const gx =
        (luma[y * qw + xr1] - luma[y * qw + xl1]) * 2.8 +
        (smoothD[y * qw + xr1] - smoothD[y * qw + xl1]) * 3.8 +
        (smoothD[y * qw + xr3] - smoothD[y * qw + xl3]) * 2.6;
      const gy =
        (luma[yb1 * qw + x] - luma[yt1 * qw + x]) * 2.8 +
        (smoothD[yb1 * qw + x] - smoothD[yt1 * qw + x]) * 3.8 +
        (smoothD[yb3 * qw + x] - smoothD[yt3 * qw + x]) * 2.6;
      const len = Math.hypot(-gx, gy, 0.78) || 1;
      normImg.data[p] = Math.round(((-gx / len) * 0.5 + 0.5) * 255);
      normImg.data[p + 1] = Math.round(((gy / len) * 0.5 + 0.5) * 255);
      normImg.data[p + 2] = Math.round(((0.78 / len) * 0.5 + 0.5) * 255);
      normImg.data[p + 3] = 255;
    }
  }

  ctx.putImageData(depthImg, qw, 0);
  ctx.putImageData(normImg, 0, qh);
  ctx.putImageData(maskImg, qw, qh);
  return out;
}

interface GLProgramBundle {
  prog: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  posLoc: number;
}

interface DioramaTextureItem {
  tex: WebGLTexture | null;
  source: HTMLImageElement | HTMLCanvasElement;
  width: number;
  height: number;
  meta: DioramaLayerManifestEntry;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  r: number;
  speedY: number;
  sway: number;
  phase: number;
  rot: number;
}

export class BananaTcgElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      'src', 'flat-src', 'manifest', 'back-src', 'back-style', 'extended-art-src',
      'depth', 'normal-scale', 'relief', 'paper-thick', 'paper-grain',
      'light-intensity', 'light-color', 'rim-color',
      'ambient', 'metallic', 'shadow', 'foil', 'foil-mode', 'etch', 'fx',
      'slab', 'slab-grade', 'slab-title', 'slab-set',
      'tilt-max', 'spin-mode', 'reveal', 'debug-mode',
      'auto-smooth', 'gyro', 'interactive',
    ];
  }

  private _mode: CardMode = 'gbuffer';
  private _state = {
    depth: 0.068,
    dioramaDepth: 1.05,
    normalScale: 1.0,
    relief: 1.0,
    paperThick: 1.1,
    paperGrain: 1.0,
    lightPower: 1.15,
    lightColor: [1.0, 0.985, 0.95] as [number, number, number],
    rimColor: [0.95, 0.93, 0.89] as [number, number, number],
    ambient: 0.58,
    metallic: 0.42,
    shadowStr: 1.05,
    foil: 0.55,
    etch: 0.45,
    foilMode: 7,
    fx: 'none',
    slab: 'none' as SlabStyle,
    slabGrade: '10',
    slabTitle: 'COLLECTOR CARD',
    slabSet: 'COLLECTOR ARCHIVE',
    backStyle: 'dtcg-main' as CardBackStyle,
    backCustomSrc: '',
    extendedArtSrc: '',
    tiltMax: 28,
    reveal: 1.0,
    targetReveal: 1.0,
    wavePos: 2.0,
    debugMode: 0,
    spinMode: 'float' as SpinMode,
    autoSmooth: false,
    gyroEnabled: false,
    interactive: true,
  };

  private _orbit = {
    baseYaw: 0, basePitch: 0, hoverYaw: 0, hoverPitch: 0,
    curYaw: 0, curPitch: 0, velYaw: 0, velPitch: 0,
    dragging: false, hovering: false, lastX: 0, lastY: 0,
  };
  private _light = { x: 0.55, y: 0.65, z: 1.20, tx: 0.55, ty: 0.65, manual: false };
  private _texSize: [number, number] = [1280, 1792];
  private _hasGbuffer = false;
  private _lastGbufferSource: HTMLImageElement | HTMLCanvasElement | null = null;
  private _lastManifest: CardManifest | null = null;
  private _dioramaLayers: DioramaTextureItem[] = [];
  private _particles: Particle[] = [];
  private _awakeningAnim: { start: number; holdFlatMs: number; sweepMs: number; showcaseTilt: boolean } | null = null;
  private _exporting = false;
  private _startTime = performance.now();
  private _lastFrame = this._startTime;
  private _raf = 0;
  private _resizeObserver?: ResizeObserver;

  private _gl: WebGLRenderingContext | null = null;
  private _quadBuf: WebGLBuffer | null = null;
  private _gbProg: GLProgramBundle | null = null;
  private _dioProg: GLProgramBundle | null = null;
  private _gbTex: WebGLTexture | null = null;

  private _stage!: HTMLDivElement;
  private _card3d!: HTMLDivElement;
  private _slabShell!: HTMLDivElement;
  private _extendedArtImg!: HTMLImageElement;
  private _slabSetEl!: HTMLSpanElement;
  private _slabTitleEl!: HTMLSpanElement;
  private _slabGradeNumEl!: HTMLSpanElement;
  private _slabGradeTagEl!: HTMLSpanElement;
  private _canvas!: HTMLCanvasElement;
  private _fxCanvas!: HTMLCanvasElement;
  private _fxCtx!: CanvasRenderingContext2D;
  private _backArtSlot!: HTMLDivElement;
  private _backCustomImg!: HTMLImageElement;
  private _backGlare!: HTMLDivElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host {
          display: block;
          position: relative;
          width: 100%;
          max-width: 440px;
          aspect-ratio: 430 / 600;
          user-select: none;
          touch-action: none;
          -webkit-tap-highlight-color: transparent;
        }
        :host([slab="onetouch"]), :host([slab="extended"]) { aspect-ratio: 476 / 664; }
        :host([slab="ars"]) { aspect-ratio: 486 / 748; }
        :host([slab="bgs-black"]), :host([slab="psa"]) { aspect-ratio: 484 / 742; }

        .stage { position: relative; width: 100%; height: 100%; perspective: 1200px; cursor: grab; }
        .stage.dragging { cursor: grabbing; }
        .card-3d { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; will-change: transform; }

        .slab-shell {
          position: absolute;
          inset: 0;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          border-radius: 18px;
          transform-style: preserve-3d;
          transition: padding 0.24s ease, background 0.24s ease, box-shadow 0.24s ease;
        }
        .slab-shell[data-slab="none"] { padding: 0; gap: 0; background: transparent; box-shadow: none; }

        /* 1. Crystal Magnetic One-Touch Case (Zero text clutter) */
        .slab-shell[data-slab="onetouch"] {
          padding: 26px 18px 18px;
          gap: 0;
          background: linear-gradient(145deg, rgba(255,255,255,0.22), rgba(226,232,240,0.06) 46%, rgba(148,163,184,0.12));
          border: 1.5px solid rgba(255,255,255,0.44);
          box-shadow: 0 32px 62px -18px rgba(0,0,0,0.82), inset 0 1.5px 2px rgba(255,255,255,0.68);
        }

        /* 2. Japanese ARS Heavy Crystal Slab (Flex column — mathematically zero card overlap!) */
        .slab-shell[data-slab="ars"] {
          padding: 16px 18px 16px;
          gap: 12px;
          border-radius: 16px;
          background: linear-gradient(155deg, rgba(248,250,252,0.22), rgba(148,163,184,0.06) 48%, rgba(255,255,255,0.16));
          border: 1.5px solid rgba(255,255,255,0.48);
          box-shadow: 0 36px 68px -18px rgba(0,0,0,0.86), inset 0 2px 3px rgba(255,255,255,0.72);
        }

        /* 3. BGS Black Label Smoked Crystal Slab */
        .slab-shell[data-slab="bgs-black"] {
          padding: 16px 18px 16px;
          gap: 12px;
          border-radius: 15px;
          background: linear-gradient(150deg, rgba(226,232,240,0.18), rgba(15,23,42,0.28) 50%, rgba(255,255,255,0.14));
          border: 1.5px solid rgba(255,255,255,0.38);
          box-shadow: 0 34px 66px -18px rgba(0,0,0,0.88), inset 0 1.5px 2px rgba(255,255,255,0.52);
        }

        /* 4. Classic Slim PSA Archival Slab */
        .slab-shell[data-slab="psa"] {
          padding: 16px 18px 16px;
          gap: 12px;
          border-radius: 14px;
          background: linear-gradient(150deg, rgba(255,255,255,0.20), rgba(203,213,225,0.07) 52%, rgba(255,255,255,0.14));
          border: 1.5px solid rgba(255,255,255,0.42);
          box-shadow: 0 30px 60px -18px rgba(0,0,0,0.82), inset 0 1px 2px rgba(255,255,255,0.62);
        }

        /* 5. Real Extended-Art Acrylic Display Frame */
        .slab-shell[data-slab="extended"] {
          padding: 24px;
          gap: 0;
          border-radius: 18px;
          background:
            radial-gradient(circle at 30% 20%, rgba(56,189,248,0.26), transparent 55%),
            radial-gradient(circle at 75% 80%, rgba(250,204,21,0.22), transparent 55%),
            rgba(12, 18, 34, 0.86);
          border: 1.5px solid rgba(255,255,255,0.38);
          box-shadow: 0 34px 68px -18px rgba(0,0,0,0.86), inset 0 1.5px 2px rgba(255,255,255,0.58);
        }

        .extended-art-bg {
          display: none;
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 16px;
          pointer-events: none;
          backface-visibility: hidden;
          transform: translateZ(-1px);
          filter: brightness(0.95) saturate(1.08);
        }
        .slab-shell[data-slab="extended"] .extended-art-bg:not([hidden]) { display: block; }

        .magnet-stud {
          display: none;
          position: absolute;
          top: 5px;
          left: 50%;
          transform: translateX(-50%) translateZ(4px);
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #fef9c3, #d4af37 55%, #785511);
          box-shadow: inset 0 1px 2px rgba(255,255,255,0.75), 0 1px 4px rgba(0,0,0,0.55);
          backface-visibility: hidden;
        }
        .slab-shell[data-slab="onetouch"] .magnet-stud { display: block; }

        .corner-screws { display: none; pointer-events: none; }
        .slab-shell[data-slab="extended"] .corner-screws { display: block; }
        .screw {
          position: absolute;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #ffffff, #94a3b8 60%, #334155);
          box-shadow: 0 1px 3px rgba(0,0,0,0.65);
          transform: translateZ(4px);
          backface-visibility: hidden;
        }
        .screw.tl { top: 8px; left: 8px; }
        .screw.tr { top: 8px; right: 8px; }
        .screw.bl { bottom: 8px; left: 8px; }
        .screw.br { bottom: 8px; right: 8px; }

        .slab-plaque {
          display: none;
          position: relative;
          flex-shrink: 0;
          width: 100%;
          min-height: 54px;
          box-sizing: border-box;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          transform: translateZ(4px);
          backface-visibility: hidden;
          pointer-events: none;
        }
        .slab-shell[data-slab="ars"] .slab-plaque {
          display: flex;
          order: 2;
          padding: 8px 14px;
          border-radius: 4px;
          background: linear-gradient(125deg, #e2e8f0, #f8fafc 38%, #cbd5e1 68%, #94a3b8);
          border: 1px solid rgba(255,255,255,0.82);
          color: #0f172a;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 6px rgba(0,0,0,0.35);
        }
        .slab-shell[data-slab="bgs-black"] .slab-plaque {
          display: flex;
          order: 0;
          padding: 8px 12px;
          border-radius: 4px;
          background: linear-gradient(145deg, #111318, #06070a);
          border: 1px solid rgba(212, 175, 55, 0.72);
          color: #f3d478;
          box-shadow: inset 0 0 0 1px rgba(212,175,55,0.18), 0 2px 8px rgba(0,0,0,0.6);
        }
        .slab-shell[data-slab="psa"] .slab-plaque {
          display: flex;
          order: 0;
          padding: 7px 12px;
          border-radius: 3px;
          background: linear-gradient(180deg, #ffffff, #f8fafc);
          border: 1.5px solid #dc2626;
          color: #0f172a;
          box-shadow: inset 0 0 0 1px rgba(220,38,38,0.16), 0 1px 4px rgba(0,0,0,0.28);
        }

        .plaque-left { display: flex; flex-direction: column; min-width: 0; gap: 1px; }
        .plaque-set { font: 600 8px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.14em; opacity: 0.65; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .plaque-title { font: 700 10.5px/1.25 system-ui, -apple-system, sans-serif; letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .plaque-subgrades { display: none; font: 600 7.5px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.12em; opacity: 0.78; margin-top: 2px; }
        .slab-shell[data-slab="bgs-black"] .plaque-subgrades { display: block; }
        .plaque-grade { flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; line-height: 1; }
        .plaque-grade-tag { font: 700 7px/1.1 system-ui, sans-serif; letter-spacing: 0.16em; opacity: 0.68; text-transform: uppercase; }
        .plaque-grade-num { font: 800 17px/1.05 Georgia, 'Times New Roman', serif; letter-spacing: 0.02em; }

        .card-inner { position: relative; order: 1; flex: 1; min-height: 0; width: 100%; transform-style: preserve-3d; }
        .face {
          position: absolute;
          inset: 0;
          border-radius: 14px;
          overflow: hidden;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          box-shadow: 0 28px 54px -16px rgba(0,0,0,0.82), 0 0 0 1px rgba(255,255,255,0.16);
        }
        .face-front { transform: translateZ(3px); background: #080b14; }
        .face-back { transform: rotateY(180deg) translateZ(3px); background: #070b17; }
        canvas.gl-canvas, canvas.fx-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; border-radius: inherit; }
        canvas.fx-canvas { pointer-events: none; mix-blend-mode: screen; }
        .back-art-slot, .back-custom-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .back-glare { position: absolute; inset: 0; pointer-events: none; mix-blend-mode: screen; opacity: 0.48; }

        .edge { position: absolute; background: linear-gradient(90deg, #f3efe6 0%, #dcd6c9 30%, #c8c1b2 50%, #dcd6c9 70%, #f5f1e8 100%); pointer-events: none; }
        .edge-left  { width: 6px; top: 12px; bottom: 12px; left: -3px; transform: rotateY(-90deg); }
        .edge-right { width: 6px; top: 12px; bottom: 12px; right: -3px; transform: rotateY(90deg); }
        .edge-top   { height: 6px; left: 12px; right: 12px; top: -3px; transform: rotateX(90deg); }
        .edge-bot   { height: 6px; left: 12px; right: 12px; bottom: -3px; transform: rotateX(-90deg); }
      </style>
      <div class="stage">
        <div class="card-3d">
          <div class="slab-shell" data-slab="none">
            <img class="extended-art-bg" hidden alt="Extended Art Backdrop"/>
            <div class="magnet-stud"></div>
            <div class="corner-screws">
              <span class="screw tl"></span><span class="screw tr"></span>
              <span class="screw bl"></span><span class="screw br"></span>
            </div>
            <div class="slab-plaque">
              <div class="plaque-left">
                <span class="plaque-set">COLLECTOR ARCHIVE</span>
                <span class="plaque-title">COLLECTOR CARD</span>
                <span class="plaque-subgrades">CTR 10 · CRN 10 · EDG 10 · SRF 10</span>
              </div>
              <div class="plaque-grade">
                <span class="plaque-grade-tag">GRADE</span>
                <span class="plaque-grade-num">10</span>
              </div>
            </div>
            <div class="card-inner">
              <div class="face face-front">
                <canvas class="gl-canvas"></canvas>
                <canvas class="fx-canvas"></canvas>
              </div>
              <div class="face face-back">
                <div class="back-art-slot"></div>
                <img class="back-custom-img" hidden alt="Card Back"/>
                <div class="back-glare"></div>
              </div>
              <div class="edge edge-left"></div>
              <div class="edge edge-right"></div>
              <div class="edge edge-top"></div>
              <div class="edge edge-bot"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    this._stage = root.querySelector('.stage')!;
    this._card3d = root.querySelector('.card-3d')!;
    this._slabShell = root.querySelector('.slab-shell')!;
    this._extendedArtImg = root.querySelector('.extended-art-bg')!;
    this._slabSetEl = root.querySelector('.plaque-set')!;
    this._slabTitleEl = root.querySelector('.plaque-title')!;
    this._slabGradeNumEl = root.querySelector('.plaque-grade-num')!;
    this._slabGradeTagEl = root.querySelector('.plaque-grade-tag')!;
    this._canvas = root.querySelector('.gl-canvas')!;
    this._fxCanvas = root.querySelector('.fx-canvas')!;
    this._fxCtx = this._fxCanvas.getContext('2d')!;
    this._backArtSlot = root.querySelector('.back-art-slot')!;
    this._backCustomImg = root.querySelector('.back-custom-img')!;
    this._backGlare = root.querySelector('.back-glare')!;

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerEnter = this._onPointerEnter.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);
    this._onDblClick = this._onDblClick.bind(this);
    this._onDeviceOrientation = this._onDeviceOrientation.bind(this);
    this._tick = this._tick.bind(this);
  }

  connectedCallback(): void {
    this._syncAllAttributes();
    this.setBackStyle(this._state.backStyle);
    this._initWebGL();
    this._initParticles();
    this._bindEvents();
    this._resizeObserver = new ResizeObserver(() => this._resize());
    this._resizeObserver.observe(this);
    this._resize();

    if (this.getAttribute('manifest')) void this.loadManifest(this.getAttribute('manifest')!);
    else if (this.getAttribute('src')) void this.loadGbuffer(this.getAttribute('src')!);
    else if (this.getAttribute('flat-src')) void this.loadFlatCard(this.getAttribute('flat-src')!);

    this._raf = requestAnimationFrame(this._tick);
  }

  disconnectedCallback(): void {
    cancelAnimationFrame(this._raf);
    this._resizeObserver?.disconnect();
    this._unbindEvents();
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    this._applyAttribute(name, newVal);
    if (!this._gl || !newVal) return;
    if (name === 'manifest') void this.loadManifest(newVal);
    else if (name === 'src') void this.loadGbuffer(newVal);
    else if (name === 'flat-src') void this.loadFlatCard(newVal);
  }

  private _syncAllAttributes(): void {
    for (const attr of BananaTcgElement.observedAttributes) {
      if (this.hasAttribute(attr)) this._applyAttribute(attr, this.getAttribute(attr));
    }
  }

  private _syncSlabTag(slab: SlabStyle): void {
    if (slab === 'ars') this._slabGradeTagEl.textContent = 'ARS GRADE';
    else if (slab === 'bgs-black') this._slabGradeTagEl.textContent = 'PRISTINE';
    else if (slab === 'psa') this._slabGradeTagEl.textContent = 'GEM MT';
    else this._slabGradeTagEl.textContent = 'GRADE';
  }

  private _applyAttribute(name: string, val: string | null): void {
    const s = this._state;
    const num = (fb: number) => (val === null || val === '' || Number.isNaN(Number(val)) ? fb : Number(val));
    switch (name) {
      case 'back-src': this.setBackImage(val || ''); break;
      case 'extended-art-src': this.setExtendedArtImage(val || ''); break;
      case 'back-style': this.setBackStyle((val as CardBackStyle) || 'dtcg-main'); break;
      case 'depth': s.depth = num(0.068); break;
      case 'normal-scale': s.normalScale = num(1.0); break;
      case 'relief': s.relief = num(1.0); break;
      case 'paper-thick': s.paperThick = num(1.1); break;
      case 'paper-grain': s.paperGrain = num(1.0); break;
      case 'light-intensity': s.lightPower = num(1.15); break;
      case 'light-color': s.lightColor = parseHexColor(val, [1.0, 0.985, 0.95]); break;
      case 'rim-color': s.rimColor = parseHexColor(val, [0.95, 0.93, 0.89]); break;
      case 'ambient': s.ambient = num(0.58); break;
      case 'metallic': s.metallic = num(0.42); break;
      case 'shadow': s.shadowStr = num(1.05); break;
      case 'foil': s.foil = num(0.55); break;
      case 'etch': s.etch = num(0.45); break;
      case 'foil-mode': s.foilMode = val && val in FOIL_MAP ? FOIL_MAP[val] : num(7); break;
      case 'fx': s.fx = val || 'none'; this._initParticles(); break;
      case 'slab': {
        const clean = normalizeSlab(val);
        s.slab = clean;
        this._slabShell.dataset.slab = clean;
        this._syncSlabTag(clean);
        break;
      }
      case 'slab-grade': s.slabGrade = val || '10'; this._slabGradeNumEl.textContent = s.slabGrade; break;
      case 'slab-title': s.slabTitle = val || 'COLLECTOR CARD'; this._slabTitleEl.textContent = s.slabTitle; break;
      case 'slab-set': s.slabSet = val || 'COLLECTOR ARCHIVE'; this._slabSetEl.textContent = s.slabSet; break;
      case 'tilt-max': s.tiltMax = num(28); break;
      case 'spin-mode': s.spinMode = ((val || 'float') as SpinMode); break;
      case 'reveal': s.reveal = s.targetReveal = Math.max(0, Math.min(1, num(1.0))); s.wavePos = 2.0; break;
      case 'debug-mode': s.debugMode = val && val in DEBUG_MAP ? DEBUG_MAP[val] : num(0); break;
      case 'auto-smooth': s.autoSmooth = val !== null && val !== 'false'; break;
      case 'gyro': s.gyroEnabled = val !== null && val !== 'false'; break;
      case 'interactive': s.interactive = val !== 'false'; break;
    }
  }

  getMode(): CardMode { return this._mode; }

  hasLoadedCard(): boolean {
    return this._mode === 'diorama' ? this._dioramaLayers.length > 0 : this._hasGbuffer;
  }

  getParams(): CardRenderParams {
    const s = this._state;
    return {
      depth: this._mode === 'diorama' ? s.dioramaDepth : s.depth,
      dioramaDepth: s.dioramaDepth,
      normalScale: s.normalScale,
      relief: s.relief,
      paperThick: s.paperThick,
      paperGrain: s.paperGrain,
      lightPower: s.lightPower,
      lightColor: rgbToHex(s.lightColor),
      rimColor: rgbToHex(s.rimColor),
      ambient: s.ambient,
      metallic: s.metallic,
      shadowStr: s.shadowStr,
      foil: s.foil,
      etch: s.etch,
      foilMode: FOIL_NAMES[s.foilMode] || 'paper-relief',
      fxType: s.fx,
      slab: s.slab,
      slabGrade: s.slabGrade,
      slabTitle: s.slabTitle,
      slabSet: s.slabSet,
      backStyle: s.backStyle,
      spinMode: s.spinMode,
    };
  }

  setBackImage(srcOrDataUri: string): void {
    this._state.backCustomSrc = srcOrDataUri || '';
    if (srcOrDataUri) {
      this._backCustomImg.src = srcOrDataUri;
      this._backCustomImg.hidden = false;
      this._backArtSlot.style.display = 'none';
    } else {
      this._backCustomImg.hidden = true;
      this._backArtSlot.style.display = '';
    }
  }

  setExtendedArtImage(srcOrDataUri: string): void {
    this._state.extendedArtSrc = srcOrDataUri || '';
    if (srcOrDataUri) {
      this._extendedArtImg.src = srcOrDataUri;
      this._extendedArtImg.hidden = false;
    } else {
      this._extendedArtImg.hidden = true;
      this._extendedArtImg.removeAttribute('src');
    }
  }

  setBackStyle(style: CardBackStyle | string): CardBackStyle {
    const key: CardBackStyle = style && style in CARD_BACKS ? (style as CardBackStyle) : 'dtcg-main';
    this._state.backStyle = key;
    this._backArtSlot.innerHTML = CARD_BACKS[key];
    this._state.backCustomSrc = '';
    this._backCustomImg.hidden = true;
    this._backArtSlot.style.display = '';
    return key;
  }

  cycleBackStyle(): CardBackStyle {
    const idx = BACK_STYLE_KEYS.indexOf(this._state.backStyle);
    return this.setBackStyle(BACK_STYLE_KEYS[(idx + 1) % BACK_STYLE_KEYS.length]);
  }

  setParams(patch: CardRenderParams = {}): void {
    const s = this._state;
    if (patch.backStyle) this.setBackStyle(patch.backStyle);
    if ('backSrc' in patch || 'backDataUri' in patch) this.setBackImage(patch.backSrc ?? patch.backDataUri ?? '');
    if ('extendedArtSrc' in patch || 'extendedArtDataUri' in patch) {
      this.setExtendedArtImage(patch.extendedArtSrc ?? patch.extendedArtDataUri ?? '');
    }
    if (patch.depth !== undefined) s.depth = Number(patch.depth);
    if (patch.dioramaDepth !== undefined) s.dioramaDepth = Number(patch.dioramaDepth);
    if (patch.normalScale !== undefined) s.normalScale = Number(patch.normalScale);
    if (patch.relief !== undefined) s.relief = Number(patch.relief);
    if (patch.paperThick !== undefined) s.paperThick = Number(patch.paperThick);
    if (patch.paperGrain !== undefined) s.paperGrain = Number(patch.paperGrain);
    if (patch.lightPower !== undefined) s.lightPower = Number(patch.lightPower);
    if (patch.lightColor !== undefined) s.lightColor = parseHexColor(patch.lightColor, s.lightColor);
    if (patch.rimColor !== undefined) s.rimColor = parseHexColor(patch.rimColor, s.rimColor);
    if (patch.ambient !== undefined) s.ambient = Number(patch.ambient);
    if (patch.metallic !== undefined) s.metallic = Number(patch.metallic);
    if (patch.shadowStr !== undefined) s.shadowStr = Number(patch.shadowStr);
    if (patch.foil !== undefined) s.foil = Number(patch.foil);
    if (patch.etch !== undefined) s.etch = Number(patch.etch);
    if (patch.foilMode !== undefined) {
      s.foilMode = typeof patch.foilMode === 'string' ? (FOIL_MAP[patch.foilMode] ?? 0) : Number(patch.foilMode);
    }
    if (patch.fx !== undefined || patch.fxType !== undefined) {
      s.fx = String(patch.fx ?? patch.fxType ?? 'none');
      this._initParticles();
    }
    if (patch.slab !== undefined) {
      const clean = normalizeSlab(String(patch.slab));
      s.slab = clean;
      this._slabShell.dataset.slab = clean;
      this._syncSlabTag(clean);
      if (clean === 'none') this.removeAttribute('slab');
      else this.setAttribute('slab', clean);
    }
    if (patch.slabGrade !== undefined) { s.slabGrade = String(patch.slabGrade); this._slabGradeNumEl.textContent = s.slabGrade; }
    if (patch.slabTitle !== undefined) { s.slabTitle = String(patch.slabTitle); this._slabTitleEl.textContent = s.slabTitle; }
    if (patch.slabSet !== undefined) { s.slabSet = String(patch.slabSet); this._slabSetEl.textContent = s.slabSet; }
    if (patch.tiltMax !== undefined) s.tiltMax = Number(patch.tiltMax);
    if (patch.reveal !== undefined) { s.reveal = s.targetReveal = Number(patch.reveal); s.wavePos = 2.0; }
    if (patch.debugMode !== undefined) {
      s.debugMode = typeof patch.debugMode === 'string' ? (DEBUG_MAP[patch.debugMode] ?? 0) : Number(patch.debugMode);
    }
    if (patch.spinMode !== undefined) s.spinMode = (patch.spinMode || 'none') as SpinMode;
    if (patch.autoSmooth !== undefined) s.autoSmooth = Boolean(patch.autoSmooth);
  }

  flip(): boolean {
    const mod = (((this._orbit.baseYaw % 360) + 540) % 360) - 180;
    const isBack = Math.abs(mod) > 90;
    const baseTurn = Math.round(this._orbit.baseYaw / 360) * 360;
    this._orbit.baseYaw = isBack ? baseTurn : baseTurn + 180;
    this._orbit.basePitch = 0;
    this._orbit.velYaw = 0;
    return !isBack;
  }

  resetView(): void {
    this._orbit.baseYaw = Math.round(this._orbit.baseYaw / 360) * 360;
    this._orbit.basePitch = 0;
    this._orbit.hoverYaw = 0;
    this._orbit.hoverPitch = 0;
    this._orbit.velYaw = 0;
    this._orbit.velPitch = 0;
  }

  playAwakenReveal({ holdFlatMs = 950, sweepMs = 1150, showcaseTilt = true } = {}): void {
    this.resetView();
    this._awakeningAnim = { start: performance.now(), holdFlatMs, sweepMs, showcaseTilt };
    this._state.reveal = 0;
    this._state.wavePos = -0.35;
    this._orbit.curYaw = this._orbit.baseYaw;
    this._orbit.curPitch = 0;
  }

  private async _loadImage(srcOrEl: string | HTMLImageElement | HTMLCanvasElement): Promise<HTMLImageElement | HTMLCanvasElement> {
    if (typeof srcOrEl !== 'string') return srcOrEl;
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load card image: ${srcOrEl.slice(0, 80)}`));
      img.src = srcOrEl;
    });
  }

  async loadGbuffer(srcOrEl: string | HTMLImageElement | HTMLCanvasElement, options: { autoSmooth?: boolean } = {}): Promise<void> {
    const img = await this._loadImage(srcOrEl);
    this._mode = 'gbuffer';
    this._lastManifest = null;
    const doSmooth = options.autoSmooth ?? this._state.autoSmooth;
    const uploadSrc = doSmooth ? browserAntiTearProcess(img) : img;
    this._lastGbufferSource = uploadSrc;
    this._uploadGbufferTexture(uploadSrc);
    this.dispatchEvent(new CustomEvent('load', { detail: { mode: 'gbuffer', size: this._texSize } }));
  }

  async loadFlatCard(srcOrEl: string | HTMLImageElement | HTMLCanvasElement, options: { title?: string } = {}): Promise<void> {
    const img = await this._loadImage(srcOrEl);
    this._mode = 'gbuffer';
    this._lastManifest = null;
    const synthesized = synthesizeLocalGbufferFromFlatCard(img);
    this._lastGbufferSource = synthesized;
    this._uploadGbufferTexture(synthesized);
    this.setExtendedArtImage('');
    if (options.title) this.setParams({ slabTitle: options.title });
    this.dispatchEvent(new CustomEvent('load', { detail: { mode: 'local-emboss', size: this._texSize } }));
  }

  async loadManifest(manifestOrUrl: CardManifest | string): Promise<void> {
    let manifest: CardManifest;
    let baseUrl = '';
    if (typeof manifestOrUrl === 'string') {
      const res = await fetch(manifestOrUrl);
      if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status})`);
      manifest = (await res.json()) as CardManifest;
      baseUrl = manifestOrUrl.slice(0, manifestOrUrl.lastIndexOf('/') + 1);
    } else {
      manifest = manifestOrUrl;
    }

    const resolveAsset = (rel?: string, dataUri?: string): string =>
      dataUri || (!rel ? '' : rel.startsWith('data:') || rel.startsWith('/') ? rel : baseUrl + rel);

    if (manifest.title) this.setParams({ slabTitle: manifest.title.toUpperCase() });
    if (manifest.params) {
      this.setParams({
        slab: 'none',
        relief: 1.0,
        paperThick: 1.1,
        paperGrain: 1.0,
        ambient: 0.58,
        shadowStr: 1.05,
        fxType: 'none',
        ...manifest.params,
        ...(manifest.mode === 'diorama' ? { dioramaDepth: manifest.params.dioramaDepth ?? manifest.params.depth ?? 1.05 } : {}),
      });
    }

    const backSrc = resolveAsset(manifest.backImage, manifest.backDataUri);
    if (backSrc) this.setBackImage(backSrc);
    else this.setBackStyle(manifest.params?.backStyle || this._state.backStyle);

    const extSrc = resolveAsset(manifest.extendedArtImage, manifest.extendedArtDataUri);
    this.setExtendedArtImage(extSrc);

    if (manifest.mode === 'diorama' && Array.isArray(manifest.layers) && manifest.layers.length > 0) {
      const loaded: DioramaTextureItem[] = await Promise.all(
        manifest.layers.map(async (layer) => {
          const img = await this._loadImage(resolveAsset(layer.file, layer.dataUri));
          const tex = this._createTextureFromSource(img);
          return {
            tex,
            source: img,
            width: (img instanceof HTMLImageElement ? img.naturalWidth : img.width) || 640,
            height: (img instanceof HTMLImageElement ? img.naturalHeight : img.height) || 896,
            meta: layer,
          };
        })
      );
      this._disposeDioramaTextures();
      this._dioramaLayers = loaded;
      this._lastManifest = manifest;
      this._mode = 'diorama';
      this.dispatchEvent(new CustomEvent('load', { detail: { mode: 'diorama', layers: loaded.length } }));
    } else if (manifest.mode === 'gbuffer') {
      const sheetSrc = resolveAsset(manifest.sheet || 'gbuffer_2x2.png', manifest.sheetDataUri);
      await this.loadGbuffer(sheetSrc, { autoSmooth: false });
      this._lastManifest = manifest;
    }
  }

  /**
   * Build a 100% self-contained inlined CardManifest snapshot of the currently displayed card
   * (including local 0-API uploads, custom uploaded card back, extended art, and all live slider settings).
   */
  async exportSnapshotManifest(titleOverride?: string): Promise<CardManifest> {
    if (!this.hasLoadedCard()) {
      throw new Error('No card loaded to export.');
    }
    const title = titleOverride || this._lastManifest?.title || this._state.slabTitle || 'BananaTCG Card';
    const liveParams = this.getParams();

    let backDataUri: string | undefined;
    if (this._state.backCustomSrc) {
      if (this._state.backCustomSrc.startsWith('data:')) {
        backDataUri = this._state.backCustomSrc;
      } else {
        const backImg = await this._loadImage(this._state.backCustomSrc);
        backDataUri = sourceToDataUri(backImg);
      }
    }

    let extendedArtDataUri: string | undefined;
    if (this._state.extendedArtSrc) {
      if (this._state.extendedArtSrc.startsWith('data:')) {
        extendedArtDataUri = this._state.extendedArtSrc;
      } else {
        const extImg = await this._loadImage(this._state.extendedArtSrc);
        extendedArtDataUri = sourceToDataUri(extImg);
      }
    }

    if (this._mode === 'diorama' && this._dioramaLayers.length > 0) {
      const first = this._dioramaLayers[0];
      return {
        schema: 'bananatcg/v1',
        mode: 'diorama',
        title,
        aspectRatio: Number((first.width / Math.max(1, first.height)).toFixed(4)),
        size: [first.width, first.height],
        original: null,
        qaComposite: '',
        ...(backDataUri ? { backDataUri } : {}),
        ...(extendedArtDataUri ? { extendedArtDataUri } : {}),
        params: liveParams,
        layers: this._dioramaLayers.map((l) => ({
          ...l.meta,
          dataUri: sourceToDataUri(l.source),
        })),
      };
    }

    if (!this._lastGbufferSource) {
      throw new Error('G-Buffer image source unavailable for export.');
    }
    const qw = Math.round(this._texSize[0] / 2);
    const qh = Math.round(this._texSize[1] / 2);
    return {
      schema: 'bananatcg/v1',
      mode: 'gbuffer',
      title,
      aspectRatio: Number((qw / Math.max(1, qh)).toFixed(4)),
      quadrantSize: [qw, qh],
      sheet: 'gbuffer_2x2.png',
      sheetDataUri: sourceToDataUri(this._lastGbufferSource),
      ...(backDataUri ? { backDataUri } : {}),
      ...(extendedArtDataUri ? { extendedArtDataUri } : {}),
      params: liveParams,
      calibration: this._lastManifest?.mode === 'gbuffer'
        ? this._lastManifest.calibration
        : {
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
    };
  }

  /**
   * Render and encode a true 3D perspective animated GIF (.gif) purely in the browser!
   * Supports 'showcase' (seamless 3D figure-8 lighting & relief loop) and 'flip' (360° front+back turnaround).
   */
  async exportGif(options: Export3dGifOptions = {}): Promise<Blob> {
    if (!this.hasLoadedCard()) {
      throw new Error('No card loaded to export as GIF.');
    }
    const mode: GifExportMode = options.mode || 'showcase';
    const aspect = this._mode === 'diorama' && this._dioramaLayers[0]
      ? this._dioramaLayers[0].width / Math.max(1, this._dioramaLayers[0].height)
      : (this._texSize[0] / 2) / Math.max(1, this._texSize[1] / 2);

    const backCanvas = mode === 'flip'
      ? await rasterizeBackToCanvas(
          this._backCustomImg,
          CARD_BACKS[this._state.backStyle] || '',
          440,
          Math.round(440 / Math.max(0.5, aspect))
        )
      : null;

    const savedLight = { ...this._light };
    const savedReveal = this._state.reveal;
    const savedWave = this._state.wavePos;
    this._exporting = true;
    this._state.reveal = 1.0;
    this._state.wavePos = 2.0;

    try {
      const blob = await encode3dCardGif({
        frontCanvas: this._canvas,
        fxCanvas: this._fxCanvas,
        backCanvas,
        options: {
          cardAspect: aspect,
          ...options,
        },
        renderPose: ({ yawDeg, pitchDeg, lightX, lightY, elapsed }) => {
          this._light.x = lightX;
          this._light.y = lightY;
          const modYaw = (((yawDeg % 360) + 540) % 360) - 180;
          const tiltX = Math.max(-1.45, Math.min(1.45, modYaw / 24));
          const tiltY = Math.max(-1.45, Math.min(1.45, pitchDeg / 24));
          this._renderGL(tiltX, tiltY, elapsed);
          this._renderFxOverlay(tiltX, tiltY, 1 / (options.fps || 20), elapsed);
        },
      });
      return blob;
    } finally {
      this._light = savedLight;
      this._state.reveal = savedReveal;
      this._state.wavePos = savedWave;
      this._exporting = false;
    }
  }

  async recordTurnaround({ durationMs = 4200, fps = 60 } = {}): Promise<Blob> {
    if (typeof MediaRecorder === 'undefined' || !this._canvas.captureStream) {
      throw new Error('MediaRecorder / canvas.captureStream is not supported in this browser.');
    }
    const stream = this._canvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_500_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

    const prevSpin = this._state.spinMode;
    this.resetView();
    this._state.spinMode = 'showcase';

    return new Promise((resolve, reject) => {
      recorder.onstop = () => { this._state.spinMode = prevSpin; resolve(new Blob(chunks, { type: mimeType })); };
      recorder.onerror = (err) => { this._state.spinMode = prevSpin; reject(err); };
      recorder.start();
      setTimeout(() => { if (recorder.state !== 'inactive') recorder.stop(); }, durationMs);
    });
  }

  private _initWebGL(): void {
    const gl = this._canvas.getContext('webgl', {
      alpha: true, premultipliedAlpha: false, antialias: true,
      powerPreference: 'high-performance', preserveDrawingBuffer: true,
    });
    if (!gl) return;
    this._gl = gl;

    const buildProgram = (fragSrc: string, uniformNames: string[]): GLProgramBundle => {
      const compile = (type: number, src: string): WebGLShader => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(sh) || 'WebGL shader compile failed');
        }
        return sh;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'WebGL program link failed');
      }
      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      for (const n of uniformNames) uniforms[n] = gl.getUniformLocation(prog, n);
      return { prog, uniforms, posLoc: gl.getAttribLocation(prog, 'aPos') };
    };

    this._quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this._quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    this._gbProg = buildProgram(GBUFFER_FRAG_SRC, [
      'uTex', 'uTexSize', 'uTilt', 'uLightPos', 'uLightColor', 'uRimColor',
      'uDepth', 'uNormalScale', 'uRelief', 'uPaperGrain', 'uLightPower', 'uAmbient', 'uMetallic',
      'uShadowStr', 'uFoil', 'uEtch', 'uFoilMode', 'uReveal', 'uWavePos', 'uTime', 'uDebugMode',
    ]);

    this._dioProg = buildProgram(DIORAMA_FRAG_SRC, [
      'uLayerTex', 'uLayerSize', 'uTilt', 'uLightPos', 'uLightColor', 'uRimColor',
      'uLayerZ', 'uMaxZ', 'uDepthScale', 'uPaperThick', 'uPaperGrain', 'uMotionOffset', 'uMotionRot', 'uAlphaMul',
      'uFoilWeight', 'uLayerMetallic', 'uNormalScale', 'uRelief', 'uLightPower', 'uAmbient',
      'uFoil', 'uEtch', 'uFoilMode', 'uReveal', 'uWavePos', 'uTime', 'uDebugMode',
      'uShadowPass', 'uLayerIdx', 'uPinFlat', 'uShadowStr', 'uExplodeOffset',
    ]);

    this._gbTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this._gbTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  private _createTextureFromSource(source: HTMLImageElement | HTMLCanvasElement): WebGLTexture | null {
    const gl = this._gl;
    if (!gl) return null;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return tex;
  }

  private _disposeDioramaTextures(): void {
    if (!this._gl) return;
    for (const item of this._dioramaLayers) {
      if (item.tex) this._gl.deleteTexture(item.tex);
    }
    this._dioramaLayers = [];
  }

  private _uploadGbufferTexture(source: HTMLImageElement | HTMLCanvasElement): void {
    const gl = this._gl;
    if (!gl) return;
    this._texSize = [
      (source instanceof HTMLImageElement ? source.naturalWidth : source.width) || 1024,
      (source instanceof HTMLImageElement ? source.naturalHeight : source.height) || 1536,
    ];
    gl.bindTexture(gl.TEXTURE_2D, this._gbTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    this._hasGbuffer = true;
  }

  private _initParticles(): void {
    const type = this._state.fx;
    this._particles = [];
    if (!type || type === 'none') return;
    const count = type === 'feathers' ? 16 : 24;
    for (let i = 0; i < count; i++) {
      this._particles.push({
        x: Math.random(), y: Math.random(), z: 0.45 + Math.random() * 1.15,
        r: type === 'feathers' ? 4 + Math.random() * 5.5 : 1.3 + Math.random() * 2.5,
        speedY: type === 'stars' ? 0.006 : (type === 'embers' ? -0.045 : 0.032) * (0.6 + Math.random() * 0.8),
        sway: 0.015 + Math.random() * 0.028,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  private _resize(): void {
    const rect = this._canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(64, Math.round(rect.width * dpr));
    const h = Math.max(64, Math.round(rect.height * dpr));
    if (this._canvas.width !== w || this._canvas.height !== h) {
      this._canvas.width = w;
      this._canvas.height = h;
      this._fxCanvas.width = w;
      this._fxCanvas.height = h;
      this._gl?.viewport(0, 0, w, h);
    }
  }

  private _bindEvents(): void {
    this._stage.addEventListener('pointerdown', this._onPointerDown);
    this._stage.addEventListener('pointerenter', this._onPointerEnter);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this._stage.addEventListener('pointerleave', this._onPointerLeave);
    this._stage.addEventListener('dblclick', this._onDblClick);
    window.addEventListener('deviceorientation', this._onDeviceOrientation);
  }

  private _unbindEvents(): void {
    this._stage.removeEventListener('pointerdown', this._onPointerDown);
    this._stage.removeEventListener('pointerenter', this._onPointerEnter);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this._stage.removeEventListener('pointerleave', this._onPointerLeave);
    this._stage.removeEventListener('dblclick', this._onDblClick);
    window.removeEventListener('deviceorientation', this._onDeviceOrientation);
  }

  private _onPointerEnter(): void {
    this._orbit.hovering = true;
  }

  private _onPointerDown(e: PointerEvent): void {
    if (!this._state.interactive) return;
    this._awakeningAnim = null;
    this._orbit.dragging = true;
    this._orbit.hovering = true;
    this._orbit.lastX = e.clientX;
    this._orbit.lastY = e.clientY;
    this._stage.classList.add('dragging');
  }

  private _onPointerMove(e: PointerEvent): void {
    if (!this._state.interactive) return;
    const o = this._orbit;
    if (o.dragging) {
      const dx = e.clientX - o.lastX;
      const dy = e.clientY - o.lastY;
      o.lastX = e.clientX;
      o.lastY = e.clientY;
      o.baseYaw += dx * 0.55;
      o.basePitch = Math.max(-58, Math.min(58, o.basePitch - dy * 0.42));
      o.velYaw = dx * 0.14;
      o.velPitch = -dy * 0.1;
      return;
    }
    const rect = this._stage.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    o.hovering = true;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    o.hoverYaw = nx * this._state.tiltMax;
    o.hoverPitch = -ny * (this._state.tiltMax * 0.8);
    if (!this._light.manual) {
      this._light.tx = nx * 1.55;
      this._light.ty = -ny * 1.55;
    }
  }

  private _onPointerUp(): void { this._orbit.dragging = false; this._stage.classList.remove('dragging'); }
  private _onPointerLeave(): void {
    this._orbit.hovering = false;
    if (!this._orbit.dragging) { this._orbit.hoverYaw = 0; this._orbit.hoverPitch = 0; }
  }
  private _onDblClick(): void { this.resetView(); }
  private _onDeviceOrientation(e: DeviceOrientationEvent): void {
    if (!this._state.gyroEnabled || e.gamma == null || e.beta == null) return;
    const nx = Math.max(-1, Math.min(1, e.gamma / 30));
    const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    this._orbit.hoverYaw = nx * this._state.tiltMax;
    this._orbit.hoverPitch = -ny * (this._state.tiltMax * 0.75);
  }

  private _tick(now: number): void {
    if (this._exporting) {
      this._lastFrame = now;
      this._raf = requestAnimationFrame(this._tick);
      return;
    }

    const dt = Math.min(0.05, (now - this._lastFrame) / 1000);
    this._lastFrame = now;
    const elapsed = (now - this._startTime) / 1000;
    const s = this._state;
    const o = this._orbit;

    if (this._awakeningAnim) {
      const a = this._awakeningAnim;
      const t = now - a.start;
      if (t < a.holdFlatMs) {
        s.reveal = 0;
        s.wavePos = -0.35;
      } else {
        const p = Math.min(1, (t - a.holdFlatMs) / a.sweepMs);
        s.reveal = Math.min(1, p * 1.35);
        s.wavePos = -0.25 + p * 1.65;
        if (a.showcaseTilt) {
          o.hoverYaw = Math.sin(p * Math.PI * 1.5) * 24;
          o.hoverPitch = Math.sin(p * Math.PI) * 12;
          this._light.tx = Math.sin(p * Math.PI * 2) * 1.45;
          this._light.ty = Math.cos(p * Math.PI) * 1.05;
        }
        if (p >= 1) { this._awakeningAnim = null; s.reveal = 1.0; s.wavePos = 2.0; }
      }
    } else if (s.spinMode === 'turntable' && !o.dragging) {
      o.baseYaw += dt * 52;
      o.hoverPitch = Math.sin(elapsed * 1.1) * 10;
    } else if ((s.spinMode === 'float' || s.spinMode === 'showcase') && !o.dragging && !o.hovering) {
      const amp = s.spinMode === 'showcase' ? 24 : 13.5;
      o.hoverYaw = Math.sin(elapsed * 1.45) * amp;
      o.hoverPitch = Math.cos(elapsed * 1.05) * (amp * 0.56);
      if (!this._light.manual) {
        this._light.tx = Math.sin(elapsed * 1.45 + 0.35) * 1.48;
        this._light.ty = Math.cos(elapsed * 1.05) * 1.12;
      }
    }

    if (!o.dragging) {
      o.baseYaw += o.velYaw;
      o.basePitch = Math.max(-58, Math.min(58, o.basePitch + o.velPitch));
      o.velYaw *= 0.91;
      o.velPitch *= 0.91;
    }

    const targetYaw = o.baseYaw + o.hoverYaw;
    const targetPitch = Math.max(-58, Math.min(58, o.basePitch + o.hoverPitch));
    const lerp = 1 - Math.exp(-dt * 11);
    o.curYaw += (targetYaw - o.curYaw) * lerp;
    o.curPitch += (targetPitch - o.curPitch) * lerp;
    this._light.x += (this._light.tx - this._light.x) * lerp;
    this._light.y += (this._light.ty - this._light.y) * lerp;

    this._card3d.style.transform = `rotateY(${o.curYaw.toFixed(2)}deg) rotateX(${o.curPitch.toFixed(2)}deg)`;

    const modYaw = (((o.curYaw % 360) + 540) % 360) - 180;
    const tiltX = Math.max(-1.45, Math.min(1.45, modYaw / 24));
    const tiltY = Math.max(-1.45, Math.min(1.45, o.curPitch / 24));

    const gx = 50 + tiltX * 32;
    const gy = 50 - tiltY * 32;
    this._backGlare.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,252,244,0.22), rgba(255,248,236,0.06) 32%, transparent 65%)`;

    this._renderGL(tiltX, tiltY, elapsed);
    this._renderFxOverlay(tiltX, tiltY, dt, elapsed);
    this._raf = requestAnimationFrame(this._tick);
  }

  private _renderGL(tiltX: number, tiltY: number, elapsed: number): void {
    const gl = this._gl;
    if (!gl || !this._quadBuf) return;
    const s = this._state;

    gl.clearColor(0.03, 0.04, 0.08, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this._quadBuf);

    if (this._mode === 'diorama' && this._dioramaLayers.length > 0 && this._dioProg) {
      const { prog, uniforms: u, posLoc } = this._dioProg;
      gl.useProgram(prog);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      const n = this._dioramaLayers.length;
      let maxZ = -99;
      for (let i = 0; i < n; i++) {
        const mz = typeof this._dioramaLayers[i].meta.z === 'number'
          ? this._dioramaLayers[i].meta.z
          : -0.26 + (i / Math.max(1, n - 1)) * 0.26;
        if (mz > maxZ) maxZ = mz;
      }

      gl.uniform2f(u.uTilt, tiltX, tiltY);
      gl.uniform3f(u.uLightPos, this._light.x, this._light.y, this._light.z);
      gl.uniform3f(u.uLightColor, s.lightColor[0], s.lightColor[1], s.lightColor[2]);
      gl.uniform3f(u.uRimColor, s.rimColor[0], s.rimColor[1], s.rimColor[2]);
      gl.uniform1f(u.uMaxZ, maxZ);
      gl.uniform1f(u.uDepthScale, s.dioramaDepth);
      gl.uniform1f(u.uPaperGrain, s.paperGrain);
      gl.uniform1f(u.uNormalScale, s.normalScale);
      gl.uniform1f(u.uRelief, s.relief);
      gl.uniform1f(u.uLightPower, s.lightPower);
      gl.uniform1f(u.uAmbient, s.ambient);
      gl.uniform1f(u.uFoil, s.foil);
      gl.uniform1f(u.uEtch, s.etch);
      gl.uniform1i(u.uFoilMode, s.foilMode);
      gl.uniform1f(u.uReveal, s.reveal);
      gl.uniform1f(u.uWavePos, s.wavePos);
      gl.uniform1f(u.uTime, elapsed);
      gl.uniform1i(u.uDebugMode, s.debugMode);
      gl.uniform1f(u.uShadowStr, s.shadowStr);

      for (let i = 0; i < n; i++) {
        const layer = this._dioramaLayers[i];
        const m = layer.meta;
        const mot = m.motion || {};
        const freq = mot.bobFreq || 0.8;
        const bobX = (mot.bobX || 0) * Math.sin(elapsed * freq * Math.PI);
        const bobY = (mot.bobY || 0) * Math.cos(elapsed * freq * Math.PI);
        const rotRad = ((mot.rotDeg || 0) * Math.sin(elapsed * freq * Math.PI * 0.7) * Math.PI) / 180;
        const alphaMul = 1.0 - (mot.alphaPulse || 0) * (0.5 + 0.5 * Math.sin(elapsed * 2.2));
        const z = typeof m.z === 'number' ? m.z : -0.26 + (i / Math.max(1, n - 1)) * 0.26;
        const exT = n > 1 ? i / (n - 1) - 0.5 : 0;
        const isHud = Boolean(m.pinFlat || m.role === 'hud');
        const layerThick = (typeof m.paperThick === 'number' ? m.paperThick : isHud ? 0 : i === 0 ? 0 : 1.45) * s.paperThick;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, layer.tex);
        gl.uniform1i(u.uLayerTex, 0);
        gl.uniform2f(u.uLayerSize, layer.width, layer.height);
        gl.uniform1f(u.uLayerZ, z);
        gl.uniform1f(u.uPaperThick, layerThick);
        gl.uniform1i(u.uLayerIdx, i);
        gl.uniform1i(u.uPinFlat, isHud ? 1 : 0);
        gl.uniform2f(u.uMotionOffset, bobX, bobY);
        gl.uniform1f(u.uMotionRot, rotRad);
        gl.uniform1f(u.uAlphaMul, alphaMul);
        gl.uniform1f(u.uFoilWeight, m.foilWeight ?? 0.55);
        gl.uniform1f(u.uLayerMetallic, (m.metallic ?? 0.45) * s.metallic);
        gl.uniform2f(u.uExplodeOffset, exT * 0.24, -exT * 0.15);

        // Pass 1: Soft realistic inter-layer warm-charcoal paper drop-shadow
        if (i > 0 && !m.opaque && s.shadowStr > 0.02 && s.debugMode !== 1 && s.debugMode !== 7) {
          gl.uniform1i(u.uShadowPass, 1);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        // Pass 2: 350gsm warm-ivory cut-paper cardstock thickness edge (skipped on crisp HUD text!)
        if (i > 0 && !m.opaque && layerThick > 0.01 && s.reveal > 0.02 && s.debugMode !== 1 && s.debugMode !== 2 && s.debugMode !== 3) {
          gl.uniform1i(u.uShadowPass, 2);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        // Pass 0: 100% crisp original-pixel matte cardstock face
        gl.uniform1i(u.uShadowPass, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);
      return;
    }

    if (!this._hasGbuffer || !this._gbProg) return;
    const { prog, uniforms: u, posLoc } = this._gbProg;
    gl.useProgram(prog);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._gbTex);

    gl.uniform1i(u.uTex, 0);
    gl.uniform2f(u.uTexSize, this._texSize[0], this._texSize[1]);
    gl.uniform2f(u.uTilt, tiltX, tiltY);
    gl.uniform3f(u.uLightPos, this._light.x, this._light.y, this._light.z);
    gl.uniform3f(u.uLightColor, s.lightColor[0], s.lightColor[1], s.lightColor[2]);
    gl.uniform3f(u.uRimColor, s.rimColor[0], s.rimColor[1], s.rimColor[2]);
    gl.uniform1f(u.uDepth, s.depth);
    gl.uniform1f(u.uNormalScale, s.normalScale);
    gl.uniform1f(u.uRelief, s.relief);
    gl.uniform1f(u.uPaperGrain, s.paperGrain);
    gl.uniform1f(u.uLightPower, s.lightPower);
    gl.uniform1f(u.uAmbient, s.ambient);
    gl.uniform1f(u.uMetallic, s.metallic);
    gl.uniform1f(u.uShadowStr, s.shadowStr);
    gl.uniform1f(u.uFoil, s.foil);
    gl.uniform1f(u.uEtch, s.etch);
    gl.uniform1i(u.uFoilMode, s.foilMode);
    gl.uniform1f(u.uReveal, s.reveal);
    gl.uniform1f(u.uWavePos, s.wavePos);
    gl.uniform1f(u.uTime, elapsed);
    gl.uniform1i(u.uDebugMode, s.debugMode);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private _renderFxOverlay(tiltX: number, tiltY: number, dt: number, elapsed: number): void {
    const ctx = this._fxCtx;
    const w = this._fxCanvas.width;
    const h = this._fxCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const type = this._state.fx;
    if (!type || type === 'none' || this._state.reveal < 0.1 || this._state.debugMode !== 0) return;

    const rev = this._state.reveal;
    for (const p of this._particles) {
      p.y = (p.y + p.speedY * dt + 1) % 1;
      const sx = ((p.x + Math.sin(elapsed * 1.4 + p.phase) * p.sway - tiltX * 0.052 * p.z + 1) % 1) * w;
      const sy = ((p.y + tiltY * 0.052 * p.z + 1) % 1) * h;
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.6 + p.phase * 3), 2);
      const alpha = tw * rev * 0.68;

      ctx.save();
      ctx.translate(sx, sy);
      if (type === 'feathers') {
        ctx.rotate(p.rot + Math.sin(elapsed * 1.2 + p.phase) * 0.45);
        ctx.fillStyle = `rgba(255, 250, 240, ${alpha * 0.72})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.8, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === 'embers') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.8);
        g.addColorStop(0, `rgba(255, 232, 160, ${alpha})`);
        g.addColorStop(0.5, `rgba(251, 146, 60, ${alpha * 0.52})`);
        g.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === 'sparks') {
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-p.r * 2, 0); ctx.lineTo(p.r * 2, 0);
        ctx.moveTo(0, -p.r * 2); ctx.lineTo(0, p.r * 2);
        ctx.stroke();
      } else {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.4);
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        g.addColorStop(0.45, `rgba(147, 197, 253, ${alpha * 0.48})`);
        g.addColorStop(1, 'rgba(147, 197, 253, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('banana-tcg')) {
  customElements.define('banana-tcg', BananaTcgElement);
}

export { CARD_BACKS, BACK_STYLE_KEYS, buildStandaloneCardHtml };
export type { Export3dGifOptions, GifExportMode };
