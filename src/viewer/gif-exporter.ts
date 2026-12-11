/**
 * Pure TypeScript Browser-Side 3D Perspective Animated GIF Encoder for <banana-tcg>.
 * Uses `gifenc` (zero native dependencies, no FFmpeg) + projective 3D subdivided quad mapping
 * so exported `.gif` files show true 3D tilted perspective, cardstock edge thickness,
 * dynamic drop shadows, per-element embossed relief lighting, and holographic foil sweep.
 */
import { GIFEncoder, applyPalette, quantize } from 'gifenc';

export type GifExportMode = 'showcase' | 'flip';

export interface GifPoseSample {
  yawDeg: number;
  pitchDeg: number;
  lightX: number;
  lightY: number;
  elapsed: number;
}

export interface Export3dGifOptions {
  width?: number;
  height?: number;
  frames?: number;
  fps?: number;
  mode?: GifExportMode;
  maxYaw?: number;
  maxPitch?: number;
  cardAspect?: number;
  onProgress?: (frame: number, total: number, phase: 'render' | 'encode') => void;
}

interface Vec2 {
  x: number;
  y: number;
}

function projectPoint3D(
  x: number,
  y: number,
  z: number,
  yawRad: number,
  pitchRad: number,
  focal: number,
  cx: number,
  cy: number
): { x: number; y: number; z: number } {
  // Match CSS transform: rotateY(yaw) rotateX(pitch)
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const y1 = y * cosP - z * sinP;
  const z1 = y * sinP + z * cosP;

  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const x2 = x * cosY + z1 * sinY;
  const z2 = -x * sinY + z1 * cosY;

  const scale = focal / Math.max(120, focal - z2);
  return { x: cx + x2 * scale, y: cy + y1 * scale, z: z2 };
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  p0: Vec2,
  p1: Vec2,
  p2: Vec2,
  u0: Vec2,
  u1: Vec2,
  u2: Vec2
): void {
  const denom = u0.x * (u1.y - u2.y) + u1.x * (u2.y - u0.y) + u2.x * (u0.y - u1.y);
  if (Math.abs(denom) < 1e-4) return;

  // Slightly expand clip triangle outward from centroid to prevent subpixel seam lines
  const mx = (p0.x + p1.x + p2.x) / 3;
  const my = (p0.y + p1.y + p2.y) / 3;
  const expand = (p: Vec2): Vec2 => {
    const dx = p.x - mx;
    const dy = p.y - my;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * 0.55, y: p.y + (dy / len) * 0.55 };
  };
  const e0 = expand(p0);
  const e1 = expand(p1);
  const e2 = expand(p2);

  const a = (p0.x * (u1.y - u2.y) + p1.x * (u2.y - u0.y) + p2.x * (u0.y - u1.y)) / denom;
  const b = (p0.y * (u1.y - u2.y) + p1.y * (u2.y - u0.y) + p2.y * (u0.y - u1.y)) / denom;
  const c = (p0.x * (u2.x - u1.x) + p1.x * (u0.x - u2.x) + p2.x * (u1.x - u0.x)) / denom;
  const d = (p0.y * (u2.x - u1.x) + p1.y * (u0.x - u2.x) + p2.y * (u1.x - u0.x)) / denom;
  const e =
    (p0.x * (u1.x * u2.y - u2.x * u1.y) +
      p1.x * (u2.x * u0.y - u0.x * u2.y) +
      p2.x * (u0.x * u1.y - u1.x * u0.y)) /
    denom;
  const f =
    (p0.y * (u1.x * u2.y - u2.x * u1.y) +
      p1.y * (u2.x * u0.y - u0.x * u2.y) +
      p2.y * (u0.x * u1.y - u1.x * u0.y)) /
    denom;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(e0.x, e0.y);
  ctx.lineTo(e1.x, e1.y);
  ctx.lineTo(e2.x, e2.y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawPerspectiveCard(
  ctx: CanvasRenderingContext2D,
  tex: HTMLCanvasElement,
  cardW: number,
  cardH: number,
  yawDeg: number,
  pitchDeg: number,
  cx: number,
  cy: number,
  focal: number,
  mirrorU: boolean
): void {
  const yawRad = (yawDeg * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const hw = cardW * 0.5;
  const hh = cardH * 0.5;

  // 1. Dynamic 3D ground/backdrop drop shadow
  const shTL = projectPoint3D(-hw, -hh, -18, yawRad, pitchRad, focal, cx + 10, cy + 16);
  const shTR = projectPoint3D(hw, -hh, -18, yawRad, pitchRad, focal, cx + 10, cy + 16);
  const shBR = projectPoint3D(hw, hh, -18, yawRad, pitchRad, focal, cx + 10, cy + 16);
  const shBL = projectPoint3D(-hw, hh, -18, yawRad, pitchRad, focal, cx + 10, cy + 16);
  ctx.save();
  ctx.fillStyle = 'rgba(2, 5, 14, 0.54)';
  ctx.filter = 'blur(14px)';
  ctx.beginPath();
  ctx.moveTo(shTL.x, shTL.y);
  ctx.lineTo(shTR.x, shTR.y);
  ctx.lineTo(shBR.x, shBR.y);
  ctx.lineTo(shBL.x, shBL.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Physical 3D cardstock side-wall thickness
  const thick = 5.5;
  const fTL = projectPoint3D(-hw, -hh, thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const fTR = projectPoint3D(hw, -hh, thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const fBR = projectPoint3D(hw, hh, thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const fBL = projectPoint3D(-hw, hh, thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const bTL = projectPoint3D(-hw, -hh, -thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const bTR = projectPoint3D(hw, -hh, -thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const bBR = projectPoint3D(hw, hh, -thick * 0.5, yawRad, pitchRad, focal, cx, cy);
  const bBL = projectPoint3D(-hw, hh, -thick * 0.5, yawRad, pitchRad, focal, cx, cy);

  const drawSide = (a: Vec2, b: Vec2, c: Vec2, d: Vec2, shade: string) => {
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  };

  const normYaw = (((yawDeg % 360) + 540) % 360) - 180;
  if (Math.sin(yawRad) > 0.02) {
    drawSide(fTL, fBL, bBL, bTL, '#ece7dd');
  } else if (Math.sin(yawRad) < -0.02) {
    drawSide(fTR, fBR, bBR, bTR, '#ece7dd');
  }
  if (pitchDeg > 1) {
    drawSide(fBL, fBR, bBR, bBL, '#cbc5b8');
  } else if (pitchDeg < -1) {
    drawSide(fTL, fTR, bTR, bTL, '#f3efe6');
  }

  // 3. Projective subdivided grid for zero-distortion 3D perspective card face
  const cols = 10;
  const rows = 14;
  const tw = tex.width;
  const th = tex.height;
  const zFace = Math.abs(normYaw) > 90 ? -thick * 0.5 : thick * 0.5;

  const gridP: Vec2[][] = [];
  const gridU: Vec2[][] = [];

  for (let r = 0; r <= rows; r++) {
    const vr = r / rows;
    const py = -hh + vr * cardH;
    const pRow: Vec2[] = [];
    const uRow: Vec2[] = [];
    for (let c = 0; c <= cols; c++) {
      const uc = c / cols;
      const px = -hw + uc * cardW;
      const proj = projectPoint3D(px, py, zFace, yawRad, pitchRad, focal, cx, cy);
      pRow.push({ x: proj.x, y: proj.y });
      const uCoord = mirrorU ? (1 - uc) * tw : uc * tw;
      uRow.push({ x: uCoord, y: vr * th });
    }
    gridP.push(pRow);
    gridU.push(uRow);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p00 = gridP[r][c];
      const p10 = gridP[r][c + 1];
      const p01 = gridP[r + 1][c];
      const p11 = gridP[r + 1][c + 1];
      const u00 = gridU[r][c];
      const u10 = gridU[r][c + 1];
      const u01 = gridU[r + 1][c];
      const u11 = gridU[r + 1][c + 1];
      drawTexturedTriangle(ctx, tex, p00, p10, p11, u00, u10, u11);
      drawTexturedTriangle(ctx, tex, p00, p11, p01, u00, u11, u01);
    }
  }
}

export async function rasterizeBackToCanvas(
  backCustomImg: HTMLImageElement | null,
  backSvgMarkup: string,
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090e1d';
  ctx.fillRect(0, 0, width, height);

  if (backCustomImg && !backCustomImg.hidden && backCustomImg.naturalWidth > 0) {
    drawRoundedRectPath(ctx, 0, 0, width, height, Math.round(width * 0.042));
    ctx.clip();
    ctx.drawImage(backCustomImg, 0, 0, width, height);
    return c;
  }

  if (backSvgMarkup) {
    const svgBlob = new Blob([backSvgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      drawRoundedRectPath(ctx, 0, 0, width, height, Math.round(width * 0.042));
      ctx.clip();
      ctx.drawImage(img, 0, 0, width, height);
    } catch {
      // keep solid navy fallback
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return c;
}

export async function encode3dCardGif(params: {
  renderPose: (pose: GifPoseSample) => void;
  frontCanvas: HTMLCanvasElement;
  fxCanvas: HTMLCanvasElement;
  backCanvas?: HTMLCanvasElement | null;
  options?: Export3dGifOptions;
}): Promise<Blob> {
  const opts = params.options || {};
  const mode: GifExportMode = opts.mode || 'showcase';
  const stageW = opts.width || 360;
  const stageH = opts.height || 480;
  const fps = opts.fps || 20;
  const frames = opts.frames || (mode === 'flip' ? 44 : 36);
  const delayMs = Math.round(1000 / fps);
  const maxYaw = opts.maxYaw ?? 24;
  const maxPitch = opts.maxPitch ?? 10.5;
  const aspect = opts.cardAspect || 430 / 600;

  const cardH = Math.round(stageH * 0.78);
  const cardW = Math.round(cardH * aspect);
  const cx = stageW * 0.5;
  const cy = stageH * 0.5;
  const focal = 1020;

  const stageCanvas = document.createElement('canvas');
  stageCanvas.width = stageW;
  stageCanvas.height = stageH;
  const stageCtx = stageCanvas.getContext('2d', { willReadFrequently: true })!;

  const faceTex = document.createElement('canvas');
  faceTex.width = Math.max(220, cardW * 2);
  faceTex.height = Math.max(300, cardH * 2);
  const faceCtx = faceTex.getContext('2d')!;

  const gif = GIFEncoder();

  for (let i = 0; i < frames; i++) {
    const t = i / frames;
    const angle = t * Math.PI * 2;
    let yawDeg: number;
    let pitchDeg: number;
    let lightX: number;
    let lightY: number;

    if (mode === 'flip') {
      yawDeg = t * 360;
      pitchDeg = Math.sin(angle * 2) * 8.5;
      lightX = Math.sin(angle) * 1.45;
      lightY = Math.cos(angle) * 1.05;
    } else {
      yawDeg = Math.sin(angle) * maxYaw;
      pitchDeg = Math.sin(angle * 2) * maxPitch;
      lightX = Math.sin(angle + 0.4) * 1.55;
      lightY = Math.cos(angle) * 1.15;
    }

    const elapsed = t * (frames / fps);
    params.renderPose({ yawDeg, pitchDeg, lightX, lightY, elapsed });

    const normYaw = (((yawDeg % 360) + 540) % 360) - 180;
    const isBack = Math.abs(normYaw) > 90;

    // 1. Warm dark gallery studio backdrop
    stageCtx.clearRect(0, 0, stageW, stageH);
    const bgGrad = stageCtx.createRadialGradient(
      cx + lightX * 48,
      cy - lightY * 48,
      12,
      cx,
      cy,
      Math.max(stageW, stageH) * 0.72
    );
    bgGrad.addColorStop(0, '#272b38');
    bgGrad.addColorStop(0.55, '#141720');
    bgGrad.addColorStop(1, '#0b0d13');
    stageCtx.fillStyle = bgGrad;
    stageCtx.fillRect(0, 0, stageW, stageH);

    // 2. Compose crisp rounded card face (front WebGL + FX particles OR back canvas)
    faceCtx.clearRect(0, 0, faceTex.width, faceTex.height);
    faceCtx.save();
    drawRoundedRectPath(faceCtx, 0, 0, faceTex.width, faceTex.height, Math.round(faceTex.width * 0.042));
    faceCtx.clip();

    if (isBack && params.backCanvas) {
      faceCtx.drawImage(params.backCanvas, 0, 0, faceTex.width, faceTex.height);
      // Subtle specular glare sweep across card back
      const gx = faceTex.width * (0.5 + (lightX / 2.6) * 0.35);
      const gy = faceTex.height * (0.5 - (lightY / 2.6) * 0.35);
      const glare = faceCtx.createRadialGradient(gx, gy, 0, gx, gy, faceTex.width * 0.65);
      glare.addColorStop(0, 'rgba(255,255,255,0.28)');
      glare.addColorStop(0.4, 'rgba(147,197,253,0.10)');
      glare.addColorStop(1, 'rgba(0,0,0,0)');
      faceCtx.fillStyle = glare;
      faceCtx.fillRect(0, 0, faceTex.width, faceTex.height);
    } else {
      faceCtx.drawImage(params.frontCanvas, 0, 0, faceTex.width, faceTex.height);
      faceCtx.globalCompositeOperation = 'screen';
      faceCtx.drawImage(params.fxCanvas, 0, 0, faceTex.width, faceTex.height);
      faceCtx.globalCompositeOperation = 'source-over';
    }

    // Fine rim stroke
    faceCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    faceCtx.lineWidth = 3;
    drawRoundedRectPath(faceCtx, 1.5, 1.5, faceTex.width - 3, faceTex.height - 3, Math.round(faceTex.width * 0.042));
    faceCtx.stroke();
    faceCtx.restore();

    // 3. Draw true 3D perspective card onto stage
    drawPerspectiveCard(stageCtx, faceTex, cardW, cardH, yawDeg, pitchDeg, cx, cy, focal, isBack);

    // 4. Quantize & write GIF frame
    const imgData = stageCtx.getImageData(0, 0, stageW, stageH).data;
    const palette = quantize(imgData, 256, { format: 'rgb565' });
    const index = applyPalette(imgData, palette, 'rgb565');
    gif.writeFrame(index, stageW, stageH, {
      palette,
      delay: delayMs,
      repeat: 0,
    });

    opts.onProgress?.(i + 1, frames, 'render');
    if (i % 2 === 1) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  opts.onProgress?.(frames, frames, 'encode');
  gif.finish();
  const bytes = gif.bytes();
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}
