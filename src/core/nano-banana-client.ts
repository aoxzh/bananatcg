/**
 * Strict TypeScript Gemini Nano Banana 3 (`gemini-nano-banana-3`) Client.
 *
 * Directly leverages official Nano Banana 3 capabilities (Dec 2026 release):
 *   1. Native Alpha Transparency (`background: "transparent" | "opaque" | "auto"`)
 *   2. Native 1-Call Layer Decomposition (`imageConfig.task: "LAYER_DECOMPOSITION"` + relay layer model)
 *      with automatic fallback to rate-safe <=3 concurrent per-layer RGBA extraction
 *   3. Native Direct Upscaling (`imageConfig.task: "UPSCALE"` -> 2K / 4K)
 *   4. Native Extended-Art Outpainting (real Extended-Art Acrylic Display Frames!)
 *   5. Native Layered Vector Export (`imageConfig.task: "SVG_LAYERING"`)
 *   6. Dual Provider Support: Official Google Gemini API (`@google/genai`) + OpenAI-Compatible Relays
 *
 * Privacy / Security:
 *   - API keys are redacted from all errors and never logged or written to artifacts.
 */
import { GoogleGenAI } from '@google/genai';
import type {
  CardPlan,
  DioramaLayerPrompt,
  FoilMode,
  FxType,
  ProviderConfigInput,
  ResolvedProviderConfig,
} from './types.js';
import {
  buildExtendedArtPrompt,
  buildNativeOneShotDecompositionPrompt,
  buildUpscalePrompt,
  buildVisionAnalysisPrompt,
  createDefaultTcgDioramaPlan,
} from './prompts.js';

export const DEFAULT_GOOGLE_IMAGE_MODEL = 'gemini-nano-banana-3';
export const DEFAULT_GOOGLE_VISION_MODEL = 'gemini-2.5-flash';
export const DEFAULT_RELAY_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_RELAY_IMAGE_MODEL = 'google/gemini-nano-banana-3';
export const DEFAULT_RELAY_LAYER_MODEL = 'google/nano-banana-3-layer-decomposition';
export const DEFAULT_RELAY_VISION_MODEL = 'google/gemini-2.5-flash';

export const MAX_CONCURRENT_IMAGE_CALLS = 3;

export interface ExtractedImage {
  buffer: Buffer;
  mimeType: string;
}

export interface GenerateImageOptions {
  prompt: string;
  inputImage?: Buffer | string | null;
  aspectRatio?: string;
  imageSize?: '1K' | '2K' | '4K';
  background?: 'auto' | 'opaque' | 'transparent';
  task?: 'UPSCALE' | 'LAYER_DECOMPOSITION' | 'SVG_LAYERING';
}

export interface GenerateImageResult extends ExtractedImage {
  images: ExtractedImage[];
  svg?: string;
  model: string;
  provider: 'google' | 'relay';
}

export function resolveProviderConfig(input: ProviderConfigInput = {}): ResolvedProviderConfig {
  const provider =
    input.provider ||
    (process.env.BANANATCG_PROVIDER as 'google' | 'relay' | undefined) ||
    (input.relayBaseUrl || process.env.BANANATCG_RELAY_API_KEY ? 'relay' : 'google');

  if (provider === 'relay') {
    const baseUrl = (
      input.baseUrl ||
      input.relayBaseUrl ||
      process.env.BANANATCG_RELAY_BASE_URL ||
      DEFAULT_RELAY_BASE_URL
    ).replace(/\/+$/, '');
    const explicitLayer = input.layerModel?.trim() || process.env.BANANATCG_LAYER_MODEL?.trim() || '';
    const autoLayer = explicitLayer || (baseUrl.includes('vibeshell.ai') ? DEFAULT_RELAY_LAYER_MODEL : null);

    return {
      provider: 'relay',
      apiKey: input.apiKey || process.env.BANANATCG_RELAY_API_KEY || process.env.GEMINI_API_KEY || '',
      baseUrl,
      imageModel: input.imageModel || process.env.BANANATCG_IMAGE_MODEL || DEFAULT_RELAY_IMAGE_MODEL,
      layerModel: autoLayer,
      visionModel: input.visionModel || process.env.BANANATCG_VISION_MODEL || DEFAULT_RELAY_VISION_MODEL,
    };
  }

  return {
    provider: 'google',
    apiKey: input.apiKey || process.env.GEMINI_API_KEY || '',
    baseUrl: 'https://generativelanguage.googleapis.com',
    imageModel: input.imageModel || process.env.BANANATCG_IMAGE_MODEL || DEFAULT_GOOGLE_IMAGE_MODEL,
    layerModel: null,
    visionModel: input.visionModel || process.env.BANANATCG_VISION_MODEL || DEFAULT_GOOGLE_VISION_MODEL,
  };
}

export function sanitizeErrorMessage(err: unknown, apiKey = ''): string {
  let msg = err instanceof Error ? err.message : String(err || 'Unknown API error');
  if (apiKey && apiKey.length >= 8) {
    msg = msg.split(apiKey).join('[REDACTED_KEY]');
  }
  msg = msg.replace(/\bAIza[0-9A-Za-z\-_]{20,}\b/g, '[REDACTED_KEY]');
  msg = msg.replace(/\bsk-[0-9A-Za-z\-_]{16,}\b/g, '[REDACTED_KEY]');
  if (/<html|<!doctype/i.test(msg)) {
    const m = msg.match(/<title[^>]*>([^<]+)<\/title>/i);
    msg = m ? `Upstream gateway HTML error: ${m[1].trim()}` : 'Upstream gateway returned an HTML error page.';
  }
  if (msg.length > 360) msg = `${msg.slice(0, 350)}...`;
  return msg;
}

function toBase64Payload(input: Buffer | string, defaultMime = 'image/png'): { data: string; mimeType: string } {
  if (Buffer.isBuffer(input)) {
    return { data: input.toString('base64'), mimeType: defaultMime };
  }
  const m = input.match(/^data:([^;]+);base64,(.+)$/);
  if (m) return { mimeType: m[1], data: m[2] };
  return { mimeType: defaultMime, data: input };
}

function extractGeminiOutputs(response: unknown): { images: ExtractedImage[]; svg?: string } {
  const images: ExtractedImage[] = [];
  let svg: string | undefined;
  const resp = response as { candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string }; text?: string }> } }> };
  for (const cand of resp?.candidates ?? []) {
    for (const part of cand?.content?.parts ?? []) {
      if (part?.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        if (mime.includes('svg')) {
          svg = Buffer.from(part.inlineData.data, 'base64').toString('utf8');
        } else {
          images.push({ buffer: Buffer.from(part.inlineData.data, 'base64'), mimeType: mime });
        }
      } else if (typeof part?.text === 'string' && part.text.includes('<svg')) {
        const m = part.text.match(/<svg[\s\S]*<\/svg>/i);
        if (m) svg = m[0];
      }
    }
  }
  return { images, svg };
}

function extractInteractionOutputs(interaction: unknown): { images: ExtractedImage[]; svg?: string } {
  const images: ExtractedImage[] = [];
  let svg: string | undefined;
  const inter = interaction as {
    outputs?: Array<{
      type?: string;
      data?: string;
      mime_type?: string;
      inline_data?: { data?: string; mime_type?: string };
      inlineData?: { data?: string; mimeType?: string };
    }>;
    output_image?: { data?: string; mime_type?: string };
  };
  for (const item of inter?.outputs ?? []) {
    const raw = item?.data || item?.inline_data?.data || item?.inlineData?.data;
    const mime = item?.mime_type || item?.inline_data?.mime_type || item?.inlineData?.mimeType || 'image/png';
    if (!raw) continue;
    if (mime.includes('svg')) svg = Buffer.from(raw, 'base64').toString('utf8');
    else images.push({ buffer: Buffer.from(raw, 'base64'), mimeType: mime });
  }
  if (!images.length && inter?.output_image?.data) {
    images.push({
      buffer: Buffer.from(inter.output_image.data, 'base64'),
      mimeType: inter.output_image.mime_type || 'image/png',
    });
  }
  return { images, svg };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 180_000
): Promise<{ ok: boolean; status: number; raw: string; json: Record<string, unknown> | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const raw = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      // non-JSON
    }
    return { ok: res.ok, status: res.status, raw, json };
  } finally {
    clearTimeout(timer);
  }
}

async function urlOrDataToImage(str: string): Promise<ExtractedImage | null> {
  if (!str) return null;
  if (str.startsWith('data:image/')) {
    const { data, mimeType } = toBase64Payload(str);
    return { buffer: Buffer.from(data, 'base64'), mimeType };
  }
  if (/^https?:\/\//.test(str)) {
    const res = await fetch(str);
    if (!res.ok) return null;
    const mimeType = (res.headers.get('content-type') || 'image/png').split(';')[0].trim();
    return { buffer: Buffer.from(await res.arrayBuffer()), mimeType };
  }
  return null;
}

async function extractImagesFromRelayPayload(payload: Record<string, unknown> | null): Promise<ExtractedImage[]> {
  const out: ExtractedImage[] = [];
  if (!payload) return out;
  const list = (Array.isArray(payload.data) ? payload.data : Array.isArray(payload.layers) ? payload.layers : []) as Array<{
    b64_json?: string;
    url?: string;
    mime_type?: string;
  }>;
  for (const item of list) {
    if (item?.b64_json) {
      out.push({ buffer: Buffer.from(item.b64_json, 'base64'), mimeType: item.mime_type || 'image/png' });
    } else if (item?.url) {
      const img = await urlOrDataToImage(item.url);
      if (img) out.push(img);
    }
  }
  const choices = (Array.isArray(payload.choices) ? payload.choices : []) as Array<{
    message?: {
      images?: Array<{ image_url?: { url?: string }; imageUrl?: { url?: string }; url?: string; b64_json?: string }>;
      content?: string | Array<{ type?: string; image_url?: { url?: string }; inline_data?: { data?: string; mime_type?: string }; b64_json?: string }>;
    };
  }>;
  for (const choice of choices) {
    const msg = choice?.message;
    if (!msg) continue;
    for (const item of msg.images ?? []) {
      const url =
        item?.image_url?.url ||
        item?.imageUrl?.url ||
        item?.url ||
        (item?.b64_json ? `data:image/png;base64,${item.b64_json}` : null);
      if (url) {
        const img = await urlOrDataToImage(url);
        if (img) out.push(img);
      }
    }
    if (Array.isArray(msg.content)) {
      for (const blk of msg.content) {
        if (blk?.type === 'image_url' && blk?.image_url?.url) {
          const img = await urlOrDataToImage(blk.image_url.url);
          if (img) out.push(img);
        } else if (blk?.inline_data?.data) {
          out.push({
            buffer: Buffer.from(blk.inline_data.data, 'base64'),
            mimeType: blk.inline_data.mime_type || 'image/png',
          });
        } else if (blk?.b64_json) {
          out.push({ buffer: Buffer.from(blk.b64_json, 'base64'), mimeType: 'image/png' });
        }
      }
    } else if (typeof msg.content === 'string') {
      const matches = msg.content.match(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g) || [];
      for (const m of matches) {
        const img = await urlOrDataToImage(m);
        if (img) out.push(img);
      }
    }
  }
  return out;
}

function relayHeaders(cfg: ResolvedProviderConfig, isJson = true): Record<string, string> {
  const headers: Record<string, string> = { Authorization: `Bearer ${cfg.apiKey}` };
  if (isJson) headers['Content-Type'] = 'application/json';
  if (cfg.baseUrl.includes('openrouter.ai')) {
    headers['HTTP-Referer'] = 'https://github.com/bananatcg/bananatcg';
    headers['X-Title'] = 'BananaTCG';
  }
  return headers;
}

/**
 * Core Nano Banana 3 multimodal image generation / editing / native task call.
 */
export async function generateNanoBananaImage(
  rawConfig: ProviderConfigInput,
  options: GenerateImageOptions
): Promise<GenerateImageResult> {
  const cfg = resolveProviderConfig(rawConfig);
  if (!cfg.apiKey) {
    throw new Error(
      'Missing API key. Set GEMINI_API_KEY (or BANANATCG_RELAY_API_KEY) in .env / API Settings, or use the Antigravity Plugin with built-in image-generator.'
    );
  }

  const {
    prompt,
    inputImage = null,
    aspectRatio = '2:3',
    imageSize = '1K',
    background = 'auto',
    task,
  } = options;

  try {
    if (cfg.provider === 'google') {
      const ai = new GoogleGenAI({ apiKey: cfg.apiKey, httpOptions: { timeout: 240_000 } });

      // 1) Official Interactions API (first-class support for native background & task!)
      const interactionsApi = (ai as unknown as { interactions?: { create?: (req: Record<string, unknown>) => Promise<unknown> } }).interactions;
      if (interactionsApi && typeof interactionsApi.create === 'function') {
        try {
          const input = inputImage
            ? [
                {
                  type: 'image',
                  data: toBase64Payload(inputImage).data,
                  mime_type: toBase64Payload(inputImage).mimeType,
                },
                { type: 'text', text: prompt },
              ]
            : prompt;

          const responseFormat: Record<string, unknown> = {
            type: 'image',
            mime_type: 'image/png',
            image_size: imageSize,
            background,
          };
          if (aspectRatio) responseFormat.aspect_ratio = aspectRatio;

          const reqPayload: Record<string, unknown> = {
            model: cfg.imageModel,
            input,
            response_format: responseFormat,
          };
          if (task) {
            reqPayload.generation_config = {
              image_config: {
                task: task.toLowerCase(),
                background,
                image_size: imageSize,
                ...(aspectRatio ? { aspect_ratio: aspectRatio } : {}),
              },
            };
          }

          const interaction = await interactionsApi.create(reqPayload);
          const out = extractInteractionOutputs(interaction);
          if (out.images.length > 0 || out.svg) {
            const primary = out.images[0] || { buffer: Buffer.from(out.svg || ''), mimeType: 'image/svg+xml' };
            return { ...primary, images: out.images, svg: out.svg, model: cfg.imageModel, provider: 'google' };
          }
        } catch {
          // Graceful fallback to models.generateContent
        }
      }

      // 2) Official generateContent API (supports imageConfig.background & imageConfig.task)
      const finalPrompt =
        background === 'transparent'
          ? `${prompt}\nOutput a crisp 4-channel RGBA PNG with 100% native transparent background.`
          : prompt;
      const contents = inputImage
        ? [{ inlineData: toBase64Payload(inputImage) }, { text: finalPrompt }]
        : finalPrompt;

      const imageConfig: Record<string, unknown> = { imageSize };
      if (aspectRatio) imageConfig.aspectRatio = aspectRatio;
      if (background !== 'auto') imageConfig.background = background;
      if (task) imageConfig.task = task;

      const tryGenerate = async (cfgObj: Record<string, unknown>) =>
        ai.models.generateContent({
          model: cfg.imageModel,
          contents: contents as unknown as string,
          config: cfgObj,
        });

      let response: unknown;
      try {
        response = await tryGenerate({ responseModalities: ['IMAGE', 'TEXT'], imageConfig });
      } catch (err) {
        const msg = String((err as Error)?.message || '');
        if (/background|task|image_config|imageConfig|Unknown name/i.test(msg)) {
          const cleanCfg: Record<string, unknown> = { imageSize };
          if (aspectRatio) cleanCfg.aspectRatio = aspectRatio;
          try {
            response = await tryGenerate({ responseModalities: ['IMAGE', 'TEXT'], imageConfig: cleanCfg });
          } catch {
            response = await tryGenerate({ responseModalities: ['IMAGE', 'TEXT'] });
          }
        } else {
          throw err;
        }
      }

      const out = extractGeminiOutputs(response);
      if (!out.images.length && !out.svg) {
        throw new Error('Gemini API returned no image content. Check model ID and safety/quota limits.');
      }
      const primary = out.images[0] || { buffer: Buffer.from(out.svg || ''), mimeType: 'image/svg+xml' };
      return { ...primary, images: out.images, svg: out.svg, model: cfg.imageModel, provider: 'google' };
    }

    // RELAY MODE (OpenRouter / VibeShell / OpenAI-compatible)
    const base = cfg.baseUrl
      .replace(/\/chat\/completions$/, '')
      .replace(/\/images\/generations$/, '')
      .replace(/\/images\/edits$/, '');

    const tryEditsFirst = Boolean(inputImage) && background === 'transparent' && !base.includes('openrouter.ai');

    const callImagesEdits = async () => {
      const { data, mimeType } = toBase64Payload(inputImage!);
      const buf = Buffer.from(data, 'base64');
      const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      const form = new FormData();
      form.append('model', cfg.imageModel);
      form.append('prompt', prompt);
      form.append('image', new Blob([buf], { type: mimeType }), `card.${ext}`);
      form.append('resolution', imageSize);
      form.append('background', background === 'transparent' ? 'transparent' : 'auto');
      form.append('output_format', 'png');
      if (aspectRatio) form.append('aspect_ratio', aspectRatio);
      return fetchWithTimeout(`${base}/images/edits`, {
        method: 'POST',
        headers: relayHeaders(cfg, false),
        body: form,
      });
    };

    const callImagesGenerations = async () =>
      fetchWithTimeout(`${base}/images/generations`, {
        method: 'POST',
        headers: relayHeaders(cfg, true),
        body: JSON.stringify({
          model: cfg.imageModel,
          prompt,
          aspect_ratio: aspectRatio,
          resolution: imageSize,
          background: background === 'transparent' ? 'transparent' : 'auto',
          output_format: 'png',
        }),
      });

    const callChatCompletions = async () => {
      const content = inputImage
        ? [
            {
              type: 'image_url',
              image_url: {
                url: `data:${toBase64Payload(inputImage).mimeType};base64,${toBase64Payload(inputImage).data}`,
              },
            },
            {
              type: 'text',
              text:
                background === 'transparent'
                  ? `${prompt}\nOutput must be a native 4-channel transparent RGBA PNG.`
                  : prompt,
            },
          ]
        : prompt;

      const body: Record<string, unknown> = {
        model: cfg.imageModel,
        modalities: ['image', 'text'],
        messages: [{ role: 'user', content }],
        image_config: {
          image_size: imageSize,
          ...(aspectRatio ? { aspect_ratio: aspectRatio } : {}),
          ...(task ? { task } : {}),
        },
      };
      let resp = await fetchWithTimeout(`${base}/chat/completions`, {
        method: 'POST',
        headers: relayHeaders(cfg, true),
        body: JSON.stringify(body),
      });
      if (!resp.ok && resp.status === 400 && /image_config|task|Unknown name/i.test(resp.raw)) {
        delete body.image_config;
        resp = await fetchWithTimeout(`${base}/chat/completions`, {
          method: 'POST',
          headers: relayHeaders(cfg, true),
          body: JSON.stringify(body),
        });
      }
      return resp;
    };

    const attempts = !inputImage
      ? [callImagesGenerations, callChatCompletions]
      : tryEditsFirst
      ? [callImagesEdits, callChatCompletions]
      : [callChatCompletions, callImagesEdits];

    let lastErr = '';
    for (const fn of attempts) {
      const resp = await fn();
      if (resp.ok) {
        const imgs = await extractImagesFromRelayPayload(resp.json);
        if (imgs.length > 0) return { ...imgs[0], images: imgs, model: cfg.imageModel, provider: 'relay' };
      } else {
        const errObj = resp.json?.error as { message?: string } | undefined;
        lastErr = errObj?.message || (resp.json?.message as string) || `HTTP ${resp.status}: ${resp.raw.slice(0, 200)}`;
      }
    }
    throw new Error(`Relay image generation failed: ${lastErr || 'no image returned'}`);
  } catch (err) {
    throw new Error(sanitizeErrorMessage(err, cfg.apiKey));
  }
}

/**
 * Native Nano Banana 3 Direct Upscaling (`imageConfig.task: "UPSCALE"` -> 2K / 4K).
 * Turns low-res 430x600 TCG database scans into ultra-sharp 2K/4K cards with exact typography preserved!
 */
export async function upscaleCardImage(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  targetSize: '2K' | '4K' = '2K',
  aspectRatio = '2:3'
): Promise<GenerateImageResult> {
  return generateNanoBananaImage(rawConfig, {
    prompt: buildUpscalePrompt(),
    inputImage,
    aspectRatio,
    imageSize: targetSize,
    background: 'auto',
    task: 'UPSCALE',
  });
}

/**
 * Native Nano Banana 3 Extended-Art Acrylic Display Frame Outpainter.
 */
export async function generateExtendedArtFrame(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  cardTitle = 'TCG Card',
  imageSize: '1K' | '2K' = '1K'
): Promise<GenerateImageResult> {
  return generateNanoBananaImage(rawConfig, {
    prompt: buildExtendedArtPrompt(cardTitle),
    inputImage,
    aspectRatio: '2:3',
    imageSize,
    background: 'opaque',
  });
}

/**
 * Native Nano Banana 3 `SVG_LAYERING` Extractor (returns live editable `<svg>` + preview PNG).
 */
export async function extractSvgLayers(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  cardTitle = 'TCG Card'
): Promise<{ svg: string | null; preview?: ExtractedImage }> {
  const res = await generateNanoBananaImage(rawConfig, {
    prompt: `Extract editable layered SVG groups (<g>) and live <text> labels for this trading card (${cardTitle}), preserving exact layout.`,
    inputImage,
    aspectRatio: '2:3',
    background: 'transparent',
    task: 'SVG_LAYERING',
  });
  return { svg: res.svg || null, preview: res.images[0] };
}

/**
 * Native 1-Call Layer Decomposition (`LAYER_DECOMPOSITION` / relay layer model)
 * Returns multiple pixel-locked RGBA layers in 1 request when supported, or `null` to signal graceful per-layer fallback.
 */
export async function tryNativeOneShotLayerDecomposition(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  plan: CardPlan,
  imageSize: '1K' | '2K' = '1K'
): Promise<ExtractedImage[] | null> {
  const cfg = resolveProviderConfig(rawConfig);
  if (!cfg.apiKey) return null;

  // 1) Relay with dedicated `nano-banana-3-layer-decomposition` endpoint
  if (cfg.provider === 'relay' && cfg.layerModel) {
    try {
      const base = cfg.baseUrl.replace(/\/chat\/completions$/, '').replace(/\/images\/edits$/, '');
      const { data, mimeType } = toBase64Payload(inputImage);
      const buf = Buffer.from(data, 'base64');
      const form = new FormData();
      form.append('model', cfg.layerModel);
      form.append('prompt', `Decompose TCG card "${plan.cardTitle}" into ${plan.layers.length} pixel-registered layers back-to-front.`);
      form.append('image', new Blob([buf], { type: mimeType }), 'card.png');
      form.append('num_layers', String(plan.layers.length));
      form.append('layer_descriptions', JSON.stringify(plan.layers.map((l) => l.description)));
      form.append('resolution', imageSize);
      form.append('background', 'transparent');
      form.append('output_format', 'png');
      form.append('aspect_ratio', plan.aspectRatio || '2:3');

      const resp = await fetchWithTimeout(`${base}/images/edits`, {
        method: 'POST',
        headers: relayHeaders(cfg, false),
        body: form,
      }, 210_000);
      if (resp.ok) {
        const imgs = await extractImagesFromRelayPayload(resp.json);
        if (imgs.length >= 2) return imgs;
      }
    } catch {
      // fall through
    }
  }

  // 2) Official Google Gemini API `LAYER_DECOMPOSITION`
  if (cfg.provider === 'google') {
    try {
      const res = await generateNanoBananaImage(rawConfig, {
        prompt: buildNativeOneShotDecompositionPrompt(plan),
        inputImage,
        aspectRatio: plan.aspectRatio || '2:3',
        imageSize,
        background: 'transparent',
        task: 'LAYER_DECOMPOSITION',
      });
      if (res.images.length >= 2) return res.images;
    } catch {
      // fall back cleanly to <=3 concurrent per-layer RGBA extraction
    }
  }

  return null;
}

/**
 * Vision Auto-Planner: analyzes any uploaded TCG card and proposes optimal foil craft,
 * lighting tint, and 3-5 depth layers.
 */
export async function analyzeTcgCard(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  fallbackTitle = 'TCG Card'
): Promise<CardPlan> {
  const cfg = resolveProviderConfig(rawConfig);
  if (!cfg.apiKey) {
    return createDefaultTcgDioramaPlan({ cardTitle: fallbackTitle });
  }

  const prompt = buildVisionAnalysisPrompt();
  try {
    let rawText = '';
    if (cfg.provider === 'google') {
      const ai = new GoogleGenAI({ apiKey: cfg.apiKey, httpOptions: { timeout: 60_000 } });
      const res = await ai.models.generateContent({
        model: cfg.visionModel,
        contents: [{ inlineData: toBase64Payload(inputImage) }, { text: prompt }] as unknown as string,
        config: { responseMimeType: 'application/json', temperature: 0.15 },
      });
      rawText = res?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
    } else {
      const base = cfg.baseUrl.replace(/\/chat\/completions$/, '');
      const { data, mimeType } = toBase64Payload(inputImage);
      const resp = await fetchWithTimeout(
        `${base}/chat/completions`,
        {
          method: 'POST',
          headers: relayHeaders(cfg, true),
          body: JSON.stringify({
            model: cfg.visionModel,
            temperature: 0.15,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'image_url', image_url: { url: `data:${mimeType};base64,${data}` } },
                  { type: 'text', text: prompt },
                ],
              },
            ],
          }),
        },
        60_000
      );
      if (resp.ok) {
        const ch = resp.json?.choices as Array<{ message?: { content?: string } }> | undefined;
        rawText = ch?.[0]?.message?.content || '';
      }
    }

    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Partial<CardPlan>;
    if (Array.isArray(parsed?.layers) && parsed.layers.length >= 2) {
      return {
        cardTitle: parsed.cardTitle || fallbackTitle,
        franchiseStyle: parsed.franchiseStyle || 'custom',
        hasTextOverlay: parsed.hasTextOverlay !== false,
        recommendedMode: parsed.recommendedMode || 'diorama',
        foilMode: (parsed.foilMode as FoilMode) || 'sar-etch',
        fxType: (parsed.fxType as FxType) || 'stars',
        lightColor: parsed.lightColor || '#fff4de',
        rimColor: parsed.rimColor || '#63d8ff',
        foilFocus: parsed.foilFocus || 'metallic armor, borders, badges, and weapons',
        aspectRatio: '2:3',
        layers: parsed.layers.map((l, idx) => ({
          id: l.id || `L${idx + 1}`,
          role: l.role || (idx === 0 ? 'background' : 'hero'),
          label: l.label || `Layer ${idx + 1}`,
          z: typeof l.z === 'number' ? l.z : -0.18 + idx * 0.085,
          opaque: idx === 0 ? true : Boolean(l.opaque),
          foilWeight: typeof l.foilWeight === 'number' ? l.foilWeight : idx === 0 ? 0.92 : 0.58,
          metallic: typeof l.metallic === 'number' ? l.metallic : idx === 0 ? 0.25 : 0.88,
          pinFlat: Boolean(l.pinFlat || l.role === 'hud'),
          popout: Boolean(l.popout || l.role === 'popout'),
          motion:
            l.role === 'background' || l.role === 'hud'
              ? { bobX: 0, bobY: 0, rotDeg: 0, alphaPulse: 0 }
              : { bobX: 0.0015, bobY: 0.0045, bobFreq: 0.72, rotDeg: 0.3, alphaPulse: l.role === 'midground' ? 0.08 : 0 },
          description: l.description || 'Extract cleanly with exact pixel alignment.',
        })),
      };
    }
  } catch {
    // Graceful fallback
  }

  return createDefaultTcgDioramaPlan({ cardTitle: fallbackTitle });
}

export interface BatchOutcome<T, R> {
  results: Array<{ item: T; ok: true; value: R } | { item: T; ok: false; error: string }>;
  abortedForQuota: boolean;
  quotaError: string | null;
}

export async function runInRateSafeBatches<T, R>(
  items: T[],
  workerFn: (item: T, index: number) => Promise<R>,
  options: {
    batchSize?: number;
    onProgress?: (ev: { index: number; total: number; item: T; ok: boolean; error?: string }) => void;
  } = {}
): Promise<BatchOutcome<T, R>> {
  const results: BatchOutcome<T, R>['results'] = [];
  const cap = Math.max(1, Math.min(options.batchSize ?? MAX_CONCURRENT_IMAGE_CALLS, MAX_CONCURRENT_IMAGE_CALLS));

  for (let start = 0; start < items.length; start += cap) {
    const chunk = items.slice(start, start + cap);
    const settled = await Promise.allSettled(chunk.map((item, idx) => workerFn(item, start + idx)));

    let quotaError: string | null = null;
    for (let i = 0; i < settled.length; i++) {
      const s = settled[i];
      if (s.status === 'fulfilled') {
        results.push({ item: chunk[i], ok: true, value: s.value });
        options.onProgress?.({ index: start + i, total: items.length, item: chunk[i], ok: true });
      } else {
        const errMsg = s.reason instanceof Error ? s.reason.message : String(s.reason);
        results.push({ item: chunk[i], ok: false, error: errMsg });
        options.onProgress?.({ index: start + i, total: items.length, item: chunk[i], ok: false, error: errMsg });
        if (/429|RESOURCE_EXHAUSTED|503|UNAVAILABLE/i.test(errMsg)) {
          quotaError = errMsg;
        }
      }
    }

    if (quotaError) {
      return { results, abortedForQuota: true, quotaError };
    }
  }

  return { results, abortedForQuota: false, quotaError: null };
}

export type { DioramaLayerPrompt };
