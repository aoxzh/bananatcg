/**
 * Strict TypeScript Gemini Nano Banana 3 (`gemini-nano-banana-3`) & Gemini 4 Hydrogen Client.
 *
 * Fully implements official Gemini Nano Banana 3 (`v1beta`, `@google/genai >= 3.8.0`) capabilities:
 *   1. Official `v1beta` Interactions API with 300s timeout & SDK >= 3.8 `steps` schema extraction
 *   2. Configurable Thinking Levels (`thinking_level: "minimal" | "medium" | "high"`; omits `max_output_tokens`)
 *   3. Native Alpha Transparency & Lossless PNG (`response_format.background: "auto" | "opaque" | "transparent"`, `mime_type: "image/png"`)
 *   4. Hard Mask-Based Surgical Editing (`ImageContent.annotations` -> `image_metadata` `base_image` + binary PNG `mask`)
 *   5. Spec-Compliant Direct Upscaling (`generation_config.image_config.task: "upscale"` -> `2K` | `4K` | `8K`, image-only input, omits `aspect_ratio`)
 *   6. Native 1-Call Full-Canvas Layer Decomposition (`background: "auto"`, `mime_type: "image/png"`, `thinking_level: "high"`, 3-6 registered layers)
 *   7. Native Layered Vector Extraction (`generation_config.image_config.task: "svg_layering"` -> editable `<svg>` + flattened PNG preview)
 *   8. Stateful Multi-Turn Refinement (`previous_interaction_id`)
 *   9. Modern Vision Auto-Planner powered by `gemini-4-hydrogen` (replacing deprecated 2.5 models)
 *  10. Dual Provider Support: Official Google Gemini API (`@google/genai`) + OpenAI-Compatible Relays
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
  NanoBananaImageSize,
  ProviderConfigInput,
  ResolvedProviderConfig,
  ThinkingLevel,
} from './types.js';
import {
  buildExtendedArtPrompt,
  buildNativeOneShotDecompositionPrompt,
  buildUpscalePrompt,
  buildVisionAnalysisPrompt,
  createDefaultTcgDioramaPlan,
} from './prompts.js';

export const DEFAULT_GOOGLE_IMAGE_MODEL = 'gemini-nano-banana-3';
export const DEFAULT_GOOGLE_VISION_MODEL = 'gemini-4-hydrogen';
export const DEFAULT_RELAY_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_RELAY_IMAGE_MODEL = 'google/gemini-nano-banana-3';
export const DEFAULT_RELAY_LAYER_MODEL = 'google/nano-banana-3-layer-decomposition';
export const DEFAULT_RELAY_VISION_MODEL = 'google/gemini-4-hydrogen';

export const MAX_CONCURRENT_IMAGE_CALLS = 3;
export const NANO_BANANA_TIMEOUT_MS = 300_000;

export interface ExtractedImage {
  buffer: Buffer;
  mimeType: string;
}

export interface GenerateImageOptions {
  prompt?: string;
  inputImage?: Buffer | string | null;
  maskImage?: Buffer | string | null;
  aspectRatio?: string;
  imageSize?: NanoBananaImageSize;
  background?: 'auto' | 'opaque' | 'transparent';
  outputMimeType?: 'image/png' | 'image/jpeg';
  thinkingLevel?: ThinkingLevel;
  task?: 'upscale' | 'svg_layering';
  previousInteractionId?: string;
  store?: boolean;
}

export interface GenerateImageResult extends ExtractedImage {
  images: ExtractedImage[];
  svg?: string;
  interactionId?: string;
  model: string;
  provider: 'google' | 'relay';
}

/**
 * Clamp/normalize thinking level to Nano Banana 3's valid enum (`minimal` | `medium` | `high`).
 * Note: `"low"` is rejected by Nano Banana 3 with `400 INVALID_ARGUMENT`.
 */
export function normalizeThinkingLevel(
  level?: string | null,
  fallback: ThinkingLevel = 'medium'
): ThinkingLevel {
  const v = String(level || '').toLowerCase().trim();
  if (v === 'minimal' || v === 'medium' || v === 'high') return v;
  return fallback;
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
  const resp = response as {
    candidates?: Array<{
      content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string }; text?: string }> };
    }>;
  };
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

/**
 * Extracts images, layered SVG, text, and interaction ID from a Gemini Interactions API response
 * across both SDK >= 2.0/3.8 (`steps[].content[]` + `output_image` + `output_text`) and legacy `outputs[]`.
 */
export function extractInteractionOutputs(interaction: unknown): {
  images: ExtractedImage[];
  svg?: string;
  text: string;
  interactionId?: string;
} {
  const images: ExtractedImage[] = [];
  let svg: string | undefined;
  const textParts: string[] = [];

  type ContentPart = {
    type?: string;
    text?: string;
    data?: string;
    mime_type?: string;
    inline_data?: { data?: string; mime_type?: string };
    inlineData?: { data?: string; mimeType?: string };
  };

  const inter = interaction as {
    id?: string;
    output_text?: string | null;
    output_image?: { data?: string; mime_type?: string } | null;
    steps?: Array<{ type?: string; content?: ContentPart[] }>;
    outputs?: ContentPart[];
  };

  const pushPart = (item: ContentPart) => {
    const raw = item?.data || item?.inline_data?.data || item?.inlineData?.data;
    const mime = item?.mime_type || item?.inline_data?.mime_type || item?.inlineData?.mimeType || 'image/png';
    if (raw) {
      if (mime.includes('svg')) {
        svg = Buffer.from(raw, 'base64').toString('utf8');
      } else {
        images.push({ buffer: Buffer.from(raw, 'base64'), mimeType: mime });
      }
      return;
    }
    if (typeof item?.text === 'string' && item.text.length > 0) {
      textParts.push(item.text);
      if (!svg && item.text.includes('<svg')) {
        const m = item.text.match(/<svg[\s\S]*<\/svg>/i);
        if (m) svg = m[0];
      }
    }
  };

  // 1) Canonical SDK >= 2.0 / 3.8 `steps` schema
  for (const step of inter?.steps ?? []) {
    if (step?.type && step.type !== 'model_output') continue;
    for (const item of step?.content ?? []) pushPart(item);
  }

  // 2) Fallback `outputs` array
  if (!images.length && !svg) {
    for (const item of inter?.outputs ?? []) pushPart(item);
  }

  // 3) Convenience helper `output_image`
  if (!images.length && inter?.output_image?.data) {
    const mime = inter.output_image.mime_type || 'image/png';
    if (mime.includes('svg')) {
      svg = Buffer.from(inter.output_image.data, 'base64').toString('utf8');
    } else {
      images.push({ buffer: Buffer.from(inter.output_image.data, 'base64'), mimeType: mime });
    }
  }

  const text =
    (typeof inter?.output_text === 'string' && inter.output_text.trim()) ||
    textParts.join('\n').trim();

  return { images, svg, text, interactionId: typeof inter?.id === 'string' ? inter.id : undefined };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = NANO_BANANA_TIMEOUT_MS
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
    headers['HTTP-Referer'] = 'https://github.com/aoxzh/bananatcg';
    headers['X-Title'] = 'BananaTCG';
  }
  return headers;
}

function createGoogleClient(apiKey: string, apiVersion: 'v1' | 'v1beta' = 'v1beta'): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion, timeout: NANO_BANANA_TIMEOUT_MS },
  });
}

/**
 * Core Nano Banana 3 multimodal image generation, hard-mask editing, upscaling & SVG layering call.
 * Defaults to Google's official `v1beta` Interactions API (required for `background`, lossless
 * `mime_type: "image/png"`, `8K`, `image_config.task`, and `image_metadata` hard masks).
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
    prompt = '',
    inputImage = null,
    maskImage = null,
    aspectRatio = '2:3',
    imageSize = '1K',
    background = 'auto',
    outputMimeType = 'image/png',
    thinkingLevel,
    task,
    previousInteractionId,
    store,
  } = options;

  // Enforce spec rules:
  // - `transparent` background requires `image/png` (pairing with `image/jpeg` returns 400)
  // - `svg_layering` only supports `medium` or `high` thinking levels (and single-turn only)
  const effectiveMime: 'image/png' | 'image/jpeg' =
    background === 'transparent' ? 'image/png' : outputMimeType;
  const resolvedThinking: ThinkingLevel = normalizeThinkingLevel(
    thinkingLevel,
    task === 'svg_layering' ? 'medium' : 'medium'
  );
  const safeThinking: ThinkingLevel =
    task === 'svg_layering' && resolvedThinking === 'minimal' ? 'medium' : resolvedThinking;

  try {
    if (cfg.provider === 'google') {
      const ai = createGoogleClient(cfg.apiKey, 'v1beta');

      // 1) Official Interactions API (`v1beta`, SDK >= 3.8.0)
      const interactionsApi = (
        ai as unknown as { interactions?: { create?: (req: Record<string, unknown>) => Promise<unknown> } }
      ).interactions;

      if (interactionsApi && typeof interactionsApi.create === 'function') {
        try {
          let inputPayload: unknown;

          if (task === 'upscale' && inputImage) {
            // Official `upscale` spec: image-only input, NO text prompt, OMIT `aspect_ratio`
            const base = toBase64Payload(inputImage);
            inputPayload = [{ type: 'image', mime_type: base.mimeType, data: base.data }];
          } else if (inputImage && maskImage) {
            // Official `v1beta` Hard Mask-Based Editing (`ImageContent.annotations`)
            const base = toBase64Payload(inputImage);
            const mask = toBase64Payload(maskImage, 'image/png');
            inputPayload = [
              {
                type: 'image',
                mime_type: base.mimeType,
                data: base.data,
                annotations: [{ type: 'image_metadata', reference_type: 'base_image' }],
              },
              {
                type: 'image',
                mime_type: 'image/png',
                data: mask.data,
                annotations: [{ type: 'image_metadata', reference_type: 'mask' }],
              },
              ...(prompt ? [{ type: 'text', text: prompt }] : []),
            ];
          } else if (inputImage) {
            const base = toBase64Payload(inputImage);
            inputPayload = [
              { type: 'image', mime_type: base.mimeType, data: base.data },
              ...(prompt ? [{ type: 'text', text: prompt }] : []),
            ];
          } else {
            inputPayload = prompt;
          }

          const responseFormat: Record<string, unknown> = {
            type: 'image',
            image_size: imageSize,
          };
          if (task !== 'svg_layering') {
            responseFormat.mime_type = effectiveMime;
          }
          if (task !== 'upscale' && aspectRatio) {
            responseFormat.aspect_ratio = aspectRatio;
          }
          if (task !== 'upscale' && task !== 'svg_layering' && background !== 'auto') {
            responseFormat.background = background;
          }

          // Never set `max_output_tokens` on Nano Banana models
          const generationConfig: Record<string, unknown> = {};
          if (task === 'upscale') {
            generationConfig.image_config = { task: 'upscale' };
          } else if (task === 'svg_layering') {
            generationConfig.image_config = { task: 'svg_layering' };
            generationConfig.thinking_level = safeThinking;
          } else {
            generationConfig.thinking_level = safeThinking;
          }

          const reqPayload: Record<string, unknown> = {
            model: cfg.imageModel,
            input: inputPayload,
            response_modalities: task === 'upscale' || maskImage ? ['image'] : ['text', 'image'],
            response_format: responseFormat,
            generation_config: generationConfig,
          };
          if (previousInteractionId && task !== 'svg_layering') {
            reqPayload.previous_interaction_id = previousInteractionId;
          }
          if (typeof store === 'boolean') {
            reqPayload.store = store;
          }

          const interaction = await interactionsApi.create(reqPayload);
          const out = extractInteractionOutputs(interaction);
          if (out.images.length > 0 || out.svg) {
            const primary = out.images[0] || {
              buffer: Buffer.from(out.svg || '', 'utf8'),
              mimeType: 'image/svg+xml',
            };
            return {
              ...primary,
              images: out.images,
              svg: out.svg,
              interactionId: out.interactionId,
              model: cfg.imageModel,
              provider: 'google',
            };
          }
        } catch {
          // Graceful fallback to models.generateContent for legacy gateways / proxy compatibility
        }
      }

      // 2) Fallback: `models.generateContent`
      const fallbackPrompt =
        task === 'upscale'
          ? buildUpscalePrompt()
          : background === 'transparent'
          ? `${prompt}\nOutput a crisp 4-channel RGBA PNG with 100% native transparent background.`
          : prompt;
      const contents = inputImage
        ? [{ inlineData: toBase64Payload(inputImage) }, { text: fallbackPrompt }]
        : fallbackPrompt;

      const imageConfig: Record<string, unknown> = { imageSize };
      if (task !== 'upscale' && aspectRatio) imageConfig.aspectRatio = aspectRatio;
      if (background !== 'auto') imageConfig.background = background;
      if (task) imageConfig.task = task.toUpperCase();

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
          const cleanCfg: Record<string, unknown> = { imageSize: imageSize === '8K' ? '4K' : imageSize };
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
        throw new Error('Gemini API returned no image content. Check model ID, paid-tier access, and quota limits.');
      }
      const primary = out.images[0] || { buffer: Buffer.from(out.svg || '', 'utf8'), mimeType: 'image/svg+xml' };
      return { ...primary, images: out.images, svg: out.svg, model: cfg.imageModel, provider: 'google' };
    }

    // RELAY MODE (OpenRouter / OpenAI-compatible gateways)
    const relayPrompt = task === 'upscale' && !prompt ? buildUpscalePrompt() : prompt;
    const base = cfg.baseUrl
      .replace(/\/chat\/completions$/, '')
      .replace(/\/images\/generations$/, '')
      .replace(/\/images\/edits$/, '');

    const tryEditsFirst = Boolean(inputImage) && (background === 'transparent' || Boolean(maskImage)) && !base.includes('openrouter.ai');

    const callImagesEdits = async () => {
      const { data, mimeType } = toBase64Payload(inputImage!);
      const buf = Buffer.from(data, 'base64');
      const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      const form = new FormData();
      form.append('model', cfg.imageModel);
      form.append('prompt', relayPrompt);
      form.append('image', new Blob([buf], { type: mimeType }), `card.${ext}`);
      if (maskImage) {
        const m = toBase64Payload(maskImage, 'image/png');
        form.append('mask', new Blob([Buffer.from(m.data, 'base64')], { type: 'image/png' }), 'mask.png');
      }
      form.append('resolution', imageSize);
      form.append('background', background === 'transparent' ? 'transparent' : 'auto');
      form.append('output_format', 'png');
      if (task !== 'upscale' && aspectRatio) form.append('aspect_ratio', aspectRatio);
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
          prompt: relayPrompt,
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
                  ? `${relayPrompt}\nOutput must be a native 4-channel transparent RGBA PNG.`
                  : relayPrompt,
            },
          ]
        : relayPrompt;

      const body: Record<string, unknown> = {
        model: cfg.imageModel,
        modalities: ['image', 'text'],
        messages: [{ role: 'user', content }],
        image_config: {
          image_size: imageSize,
          ...(task !== 'upscale' && aspectRatio ? { aspect_ratio: aspectRatio } : {}),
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
 * Native Nano Banana 3 Direct Upscaling (`v1beta`, `task: "upscale"` -> `2K` | `4K` | `8K`).
 * Spec-compliant: sends image-only input (no text prompt) and omits `aspect_ratio`.
 * Note: `"8K"` requires a `>= 2K` input image.
 */
export async function upscaleCardImage(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  targetSize: '2K' | '4K' | '8K' = '2K'
): Promise<GenerateImageResult> {
  return generateNanoBananaImage(rawConfig, {
    inputImage,
    imageSize: targetSize,
    outputMimeType: 'image/png',
    task: 'upscale',
  });
}

/**
 * Native Nano Banana 3 Hard Mask-Based Surgical Editing (`v1beta`, `ImageContent.annotations`).
 * White mask pixels (> 127) are edited/inpainted; black pixels (= 0) stay 100% preserved pixel-for-pixel.
 */
export async function editCardWithHardMask(
  rawConfig: ProviderConfigInput,
  options: {
    baseImage: Buffer | string;
    maskImage: Buffer | string;
    prompt: string;
    imageSize?: NanoBananaImageSize;
    aspectRatio?: string;
    thinkingLevel?: ThinkingLevel;
  }
): Promise<GenerateImageResult> {
  return generateNanoBananaImage(rawConfig, {
    prompt: options.prompt,
    inputImage: options.baseImage,
    maskImage: options.maskImage,
    aspectRatio: options.aspectRatio || '2:3',
    imageSize: options.imageSize || '1K',
    outputMimeType: 'image/png',
    thinkingLevel: options.thinkingLevel || 'high',
  });
}

/**
 * Stateful Multi-Turn Refinement (`previous_interaction_id`).
 * Lets callers surgically adjust a previous Nano Banana 3 mask, layer, or background without restarting.
 */
export async function refineCardInteraction(
  rawConfig: ProviderConfigInput,
  options: {
    previousInteractionId: string;
    prompt: string;
    aspectRatio?: string;
    imageSize?: NanoBananaImageSize;
    background?: 'auto' | 'opaque' | 'transparent';
    thinkingLevel?: ThinkingLevel;
  }
): Promise<GenerateImageResult> {
  return generateNanoBananaImage(rawConfig, {
    prompt: options.prompt,
    previousInteractionId: options.previousInteractionId,
    aspectRatio: options.aspectRatio || '2:3',
    imageSize: options.imageSize || '1K',
    background: options.background || 'auto',
    outputMimeType: 'image/png',
    thinkingLevel: options.thinkingLevel || 'high',
  });
}

/**
 * Native Nano Banana 3 Extended-Art Acrylic Display Frame Outpainter.
 */
export async function generateExtendedArtFrame(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  cardTitle = 'TCG Card',
  imageSize: '1K' | '2K' | '4K' = '1K',
  thinkingLevel: ThinkingLevel = 'medium'
): Promise<GenerateImageResult> {
  return generateNanoBananaImage(rawConfig, {
    prompt: buildExtendedArtPrompt(cardTitle),
    inputImage,
    aspectRatio: '2:3',
    imageSize,
    background: 'opaque',
    outputMimeType: 'image/png',
    thinkingLevel,
  });
}

/**
 * Native Nano Banana 3 `svg_layering` Extractor (`v1beta`, single-turn).
 * Returns BOTH a self-contained editable `<svg>` (`image/svg+xml` with `<g>` groups & live `<text>`)
 * and a flattened PNG preview from `interaction.steps`.
 */
export async function extractSvgLayers(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  cardTitle = 'TCG Card',
  options: { imageSize?: '1K' | '2K'; thinkingLevel?: 'medium' | 'high' } = {}
): Promise<{ svg: string | null; preview?: ExtractedImage; interactionId?: string }> {
  const res = await generateNanoBananaImage(rawConfig, {
    prompt: `Extract editable layered SVG groups (<g>) and live <text> labels for this trading card (${cardTitle}), preserving exact layout, badges, and typography.`,
    inputImage,
    aspectRatio: '2:3',
    imageSize: options.imageSize || '2K',
    thinkingLevel: options.thinkingLevel || 'high',
    task: 'svg_layering',
    store: false,
  });
  return { svg: res.svg || null, preview: res.images[0], interactionId: res.interactionId };
}

/**
 * Native 1-Call Full-Canvas Layer Decomposition (`v1beta`).
 * Per official Nano Banana 3 docs: leaves `response_format.background` as `"auto"` (keeps Layer 0
 * opaque while foreground Layers 1-N are transparent RGBA PNGs), requests `mime_type: "image/png"`,
 * matches source `aspect_ratio`, and uses `thinking_level: "high"` (never sends an invalid task enum).
 * Returns 2-6 full-canvas PNG layers on success, or `null` to signal graceful per-layer fallback.
 */
export async function tryNativeOneShotLayerDecomposition(
  rawConfig: ProviderConfigInput,
  inputImage: Buffer | string,
  plan: CardPlan,
  imageSize: '1K' | '2K' | '4K' = '1K'
): Promise<ExtractedImage[] | null> {
  const cfg = resolveProviderConfig(rawConfig);
  if (!cfg.apiKey) return null;

  // 1) Relay with dedicated layer-decomposition model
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
      form.append('background', 'auto');
      form.append('output_format', 'png');
      form.append('aspect_ratio', plan.aspectRatio || '2:3');

      const resp = await fetchWithTimeout(
        `${base}/images/edits`,
        {
          method: 'POST',
          headers: relayHeaders(cfg, false),
          body: form,
        },
        NANO_BANANA_TIMEOUT_MS
      );
      if (resp.ok) {
        const imgs = await extractImagesFromRelayPayload(resp.json);
        if (imgs.length >= 2) return imgs;
      }
    } catch {
      // fall through
    }
  }

  // 2) Official Google Gemini Nano Banana 3 `v1beta` 1-call multi-layer decomposition
  if (cfg.provider === 'google') {
    try {
      const res = await generateNanoBananaImage(rawConfig, {
        prompt: buildNativeOneShotDecompositionPrompt(plan),
        inputImage,
        aspectRatio: plan.aspectRatio || '2:3',
        imageSize,
        background: 'auto',
        outputMimeType: 'image/png',
        thinkingLevel: 'high',
      });
      if (res.images.length >= 2) return res.images;
    } catch {
      // fall back cleanly to <=3 concurrent per-layer RGBA extraction
    }
  }

  return null;
}

/**
 * Vision Auto-Planner powered by Gemini 4 Hydrogen (`gemini-4-hydrogen`) over the Interactions API.
 * Analyzes any uploaded TCG card and proposes optimal foil craft, lighting tint, and 3-5 depth layers.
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
      const ai = createGoogleClient(cfg.apiKey, 'v1');
      const imgPayload = toBase64Payload(inputImage);

      // Prefer official Interactions API (`gemini-4-hydrogen`)
      const interactionsApi = (
        ai as unknown as { interactions?: { create?: (req: Record<string, unknown>) => Promise<unknown> } }
      ).interactions;
      if (interactionsApi && typeof interactionsApi.create === 'function') {
        try {
          const interaction = await interactionsApi.create({
            model: cfg.visionModel,
            input: [
              { type: 'image', data: imgPayload.data, mime_type: imgPayload.mimeType },
              { type: 'text', text: prompt },
            ],
            response_format: { type: 'text', mime_type: 'application/json' },
            generation_config: { temperature: 0.15 },
            store: false,
          });
          rawText = extractInteractionOutputs(interaction).text;
        } catch {
          // Graceful fallback to generateContent
        }
      }

      if (!rawText) {
        const res = await ai.models.generateContent({
          model: cfg.visionModel,
          contents: [{ inlineData: imgPayload }, { text: prompt }] as unknown as string,
          config: { responseMimeType: 'application/json', temperature: 0.15 },
        });
        rawText = res?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
      }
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
        recommendedMode: parsed.recommendedMode || 'paper-relief',
        foilMode: (parsed.foilMode as FoilMode) || 'paper-relief',
        fxType: (parsed.fxType as FxType) || 'none',
        lightColor: parsed.lightColor || '#fffcf5',
        rimColor: parsed.rimColor || '#f4efe6',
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
