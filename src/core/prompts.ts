/**
 * TCG-Specialized Prompt Builders for Gemini Nano Banana 3 (`gemini-nano-banana-3`).
 *
 * Harnesses Nano Banana 3's native capabilities:
 *   1. Dense Visual Perception: Pixel-aligned 2x2 G-Buffer (Albedo + Metric Depth + OpenGL Normal + Foil Mask)
 *   2. Native 1-Call Layer Decomposition (`LAYER_DECOMPOSITION`) + Per-Layer Native RGBA Fallback
 *   3. Direct 2K/4K Remaster Upscaling (`UPSCALE`) preserving tiny TCG text & symbols
 *   4. Native Aspect-Ratio Outpainting for REAL Extended-Art Acrylic Display Frames
 *   5. Matching Original Collector Card Back Generation (optional when user has no back scan)
 */
import type { CardPlan, DioramaLayerPrompt, FoilMode, FxType } from './types.js';

export const DEFAULT_TCG_ASPECT = '2:3';

export interface GbufferPromptOptions {
  cardTitle?: string;
  foilFocus?: string;
  hasTextOverlay?: boolean;
  customNotes?: string;
}

/**
 * Mode A: Flat TCG Card -> Pixel-Aligned 2x2 G-Buffer Sheet (Dense Visual Perception)
 */
export function buildGbufferExtractionPrompt(options: GbufferPromptOptions = {}): string {
  const {
    cardTitle = 'collectible trading card',
    foilFocus = 'metallic armor, weapon highlights, holographic borders, and embossed title/stat badges',
    hasTextOverlay = true,
    customNotes = '',
  } = options;

  const uiRule = hasTextOverlay
    ? '- TCG TEXT & FRAME PINNING: Treat card frames, stat badges, cost icons, name banners, and effect text boxes as a crisp flat embossed upper plane (uniform light gray #C8C8C8 in Depth, clean beveled relief in Normal, bright white #FFFFFF in Foil Mask where metallic/gold) so text never warps like liquid rubber during 3D parallax.'
    : '- FULL-ART CLEAN DEPTH: Smooth continuous volumetric depth across the entire full-bleed illustration.';

  return `Using the attached reference TCG card (${cardTitle}), generate a single high-resolution 2x2 technical G-Buffer extraction sheet (aspect ratio 2:3 portrait).

CRITICAL LAYOUT & ALIGNMENT RULES:
- Exact 2x2 grid splitting the full image into 4 mathematically equal quadrants (each exactly 50% width x 50% height).
- EDGE-TO-EDGE seamless quadrants: ZERO white margins, ZERO outer borders, ZERO dividing lines or black gutters between quadrants, ZERO extra labels, ZERO annotations, ZERO watermarks.
- PIXEL-PERFECT ALIGNMENT: All four quadrants must match the exact composition, camera angle, framing, silhouette, character pose, and card layout of the reference card down to every pixel.
${uiRule}
${customNotes ? `- ADDITIONAL ART DIRECTION: ${customNotes}` : ''}

EXACT 4 QUADRANTS:
- TOP-LEFT QUADRANT (RGB Albedo): Faithful pixel-exact copy of the attached reference trading card with balanced illumination.
- TOP-RIGHT QUADRANT (Metric Depth Map): Strictly PURE GRAYSCALE steerable metric depth map aligned pixel-for-pixel with Top-Left (R=G=B, zero color tint). Closest protruding foreground elements (hands, weapons, energy blasts, foreground feathers/petals) = pure bright white (#FFFFFF); main hero character head/torso/armor = bright light gray (#D8D8D8 to #989898); midground secondary subjects/auras = medium gray (#606060 to #484848); distant background sky/environment = near black (#0A0A0A). Smooth continuous volumetric transitions, zero grain.
- BOTTOM-LEFT QUADRANT (OpenGL 3D Surface Normal Map): Classic OpenGL tangent-space RGB normal map aligned pixel-for-pixel with Top-Left. Flat neutral surface = lavender-blue (#8080FF); right-facing bevels = pink-red (+X); left-facing bevels = cyan-blue (-X); upward-facing slopes = bright green-cyan (+Y); downward-facing slopes = magenta-purple (-Y). Crisp sculptural 3D relief carving every armor edge, feather, weapon ridge, energy ring, gemstone facet, and embossed card badge. Pure tangent-space normals only, NO baked shadows or albedo colors.
- BOTTOM-RIGHT QUADRANT (Subject & Foil Mask): Strictly PURE BLACK-AND-WHITE segmentation and foil priority mask aligned pixel-for-pixel with Top-Left. Main hero subject, close foreground props, and high-priority foil areas (${foilFocus}) = crisp bright white (#FFFFFF); secondary metallic accents = light gray (#B0B0B0); deep background = pure jet black (#000000). Clean sharp silhouette edges.`;
}

/**
 * Mode B (Native 1-Call): Prompt for Nano Banana 3's built-in `LAYER_DECOMPOSITION` task.
 */
export function buildNativeOneShotDecompositionPrompt(plan: CardPlan): string {
  const layerLines = plan.layers
    .map((l, i) => `Layer ${i + 1} (${l.id} — ${l.label}, ${l.opaque ? 'opaque full-bleed background' : 'transparent RGBA cutout'}): ${l.description}`)
    .join('\n');

  return `Decompose this flat TCG trading card (${plan.cardTitle}) into ${plan.layers.length} pixel-registered full-canvas layers ordered strictly from back to front for a 3D parallax trading card diorama.

STRICT RULES:
- Every layer must share the EXACT same canvas dimensions, framing, scale, brushwork, color palette, and pixel coordinates as the source card.
- Layer 1 must be a full-bleed opaque background with all foreground subjects, effects, and card text/borders cleanly removed and seamlessly inpainted.
- Layers 2..${plan.layers.length} must have native 4-channel transparent RGBA backgrounds (zero white/black/green fill) with occluded areas cleanly reconstructed where needed.

LAYER BREAKDOWN:
${layerLines}`;
}

/**
 * Native Extended-Art Acrylic Display Frame Outpainting Prompt:
 * Uses Nano Banana 3's native aspect-ratio adaptation & style consistency to extend the card artwork
 * seamlessly into a museum acrylic collector frame border!
 */
export function buildExtendedArtPrompt(cardTitle = 'collectible trading card'): string {
  return `Create a seamless EXTENDED-ART ACRYLIC DISPLAY FRAME backdrop for the attached TCG card (${cardTitle}) at 2:3 portrait aspect ratio.

INSTRUCTIONS:
- Place the original card's composition conceptually inside the center 82% of the canvas and SEAMLESSLY OUTPAINT / EXTEND the card's exact background sky, atmospheric lighting, aura rings, energy streaks, floating petals/feathers, wings, and color palette outward all the way to the outer edges of the full 2:3 canvas.
- Match the exact brushwork, anime/fantasy art style, lighting palette, and mood of the attached card.
- CRITICAL: Do NOT add any text, numbers, stat badges, card borders, watermarks, logos, or acrylic screws — output ONLY pure seamless extended borderless illustration art around the perimeter so the physical card placed at center blends effortlessly into the extended frame.`;
}

/**
 * Direct Native 2K/4K Card Upscale Prompt (`imageConfig.task: "UPSCALE"`)
 */
export function buildUpscalePrompt(): string {
  return 'Upscale this collectible trading card to crisp high resolution. Strictly preserve every exact pixel layout, character expression, brushwork, metallic sheen, card border, icon, and every character of Japanese/English text with zero alteration or hallucination.';
}

/**
 * Optional Matching Original Card Back Prompt (when user wants an AI-crafted back instead of uploading a scan)
 */
export function buildMatchingCardBackPrompt(cardTitle = 'collectible trading card', styleHint = 'ornate holographic collector emblem'): string {
  return `Design a 100% ORIGINAL matching collectible trading card BACK artwork inspired by the color palette, elemental theme, and aesthetic of the attached front card (${cardTitle}).
- Aspect ratio 2:3 portrait, edge-to-edge full-bleed symmetric ornamental card back design.
- Style: ${styleHint}, intricate metallic foil filigree border, luminous central geometric crest, deep atmospheric vignette.
- STRICT: ZERO existing franchise logos, ZERO copyrighted symbols, ZERO watermarks, ZERO external margins.`;
}

export interface DefaultPlanOptions {
  cardTitle?: string;
  hasMidground?: boolean;
  hasPopout?: boolean;
  aspectRatio?: string;
  foilMode?: FoilMode;
  fxType?: FxType;
  lightColor?: string;
  rimColor?: string;
}

export function createDefaultTcgDioramaPlan(options: DefaultPlanOptions = {}): CardPlan {
  const {
    cardTitle = 'TCG Card',
    hasMidground = true,
    hasPopout = false,
    aspectRatio = DEFAULT_TCG_ASPECT,
    foilMode = 'sar-etch',
    fxType = 'stars',
    lightColor = '#fff4de',
    rimColor = '#63d8ff',
  } = options;

  const layers: CardPlan['layers'] = [
    {
      id: 'L1_bg',
      role: 'background',
      label: 'Clean Inpainted Background',
      z: -0.18,
      opaque: true,
      foilWeight: 0.95,
      metallic: 0.25,
      motion: { bobX: 0, bobY: 0, rotDeg: 0, alphaPulse: 0 },
      description:
        'ONLY the distant atmospheric background sky, clouds, geometric backdrop, and far environmental scenery. Completely REMOVE the main hero character, secondary midground subjects, foreground particles, AND ALL card borders, badges, stat numbers, and text overlays. Seamlessly inpaint continuous natural background texture across every removed region all the way to the edges.',
    },
  ];

  if (hasMidground) {
    layers.push({
      id: 'L2_mid',
      role: 'midground',
      label: 'Midground Aura / Secondary Subjects',
      z: -0.05,
      opaque: false,
      foilWeight: 0.88,
      metallic: 0.58,
      motion: { bobX: 0.002, bobY: 0.005, bobFreq: 0.85, rotDeg: 0.4, alphaPulse: 0.08 },
      description:
        'ONLY the midground atmospheric elements, energy rings, ribbons, secondary flanking characters, drifting feathers, or glowing aura behind the main hero. Completely REMOVE the distant background, the foreground hero character, and all card text/UI/borders so those areas are 100% transparent alpha.',
    });
  }

  layers.push({
    id: 'L3_hero',
    role: 'hero',
    label: 'Hero Subject',
    z: 0.05,
    opaque: false,
    foilWeight: 0.54,
    metallic: 0.92,
    motion: { bobX: 0.001, bobY: 0.004, bobFreq: 0.65, rotDeg: 0.3, alphaPulse: 0 },
    description:
      'ONLY the main foreground hero character / monster, wings, outfit, and held weapons/props, cleanly isolated with crisp edges. Completely REMOVE the background, secondary midground subjects, and ALL overlaid card text, stat badges, and card borders (cleanly reconstructing any parts of the hero torso/limbs that were covered by floating card text!). Everything outside the hero must be 100% transparent alpha.',
  });

  layers.push({
    id: 'L4_hud',
    role: 'hud',
    label: 'Card Frame, Badges & Text HUD',
    z: 0.088,
    opaque: false,
    foilWeight: 0.76,
    metallic: 0.95,
    pinFlat: true,
    motion: { bobX: 0, bobY: 0, rotDeg: 0, alphaPulse: 0 },
    description:
      'ONLY the trading card UI overlays, outer borders, cost/DP/HP badges, name banner, rarity stamps, keyword pills, effect text boxes, and card credits, preserved razor-sharp at their exact pixel positions. Completely REMOVE all characters, wings, aura, and background artwork behind the UI so every non-UI pixel is 100% transparent alpha.',
  });

  if (hasPopout) {
    layers.push({
      id: 'L5_popout',
      role: 'popout',
      label: 'Break-the-Frame Pop-Out Foreground',
      z: 0.135,
      opaque: false,
      foilWeight: 0.65,
      metallic: 1.0,
      popout: true,
      motion: { bobX: 0.002, bobY: 0.006, bobFreq: 0.75, rotDeg: 0.45, alphaPulse: 0 },
      description:
        'ONLY the extreme closest protruding foreground elements thrusting toward the camera (such as a pointing hand, energy arrow/weapon tip, foreground floating feathers, or claws that break in front of the card plane). Completely REMOVE the rest of the character, background, and UI so everything else is 100% transparent alpha.',
    });
  }

  return {
    cardTitle,
    aspectRatio,
    foilMode,
    fxType,
    lightColor,
    rimColor,
    layers,
  };
}

export function buildPaperCutoutMaskPrompt(cardTitle = 'TCG Card', plan?: CardPlan): string {
  const midHint = plan?.layers?.find((l) => l.role === 'midground')?.label || 'secondary subjects, wings, cape, aura, or midground architecture';
  const heroHint = plan?.layers?.find((l) => l.role === 'hero')?.label || 'main foreground hero character, creature, weapon, or held props';
  return [
    `Given the attached trading card image (${cardTitle}), generate a STRICTLY PIXEL-ALIGNED flat 4-color paper-cutout layer segmentation mask (exact same framing, proportions, and silhouette alignment; zero cropping or padding).`,
    '',
    'Fill every region with ONLY these 4 flat solid unshaded RGB colors (NO gradients, NO shading, NO outlines, NO readable text inside the mask):',
    '1. PURE RED (#FF0000): All UI card overlay elements — Play/Digivolve/HP/Cost badges, DP/ATK numbers, card type header, effect text area, bottom name banner, and Security/Inherited/ACE boxes.',
    `2. PURE GREEN (#00FF00): Foreground hero cutout — ${heroHint}.`,
    `3. PURE BLUE (#0000FF): Midground paper cutout — ${midHint}.`,
    '4. PURE BLACK (#000000): Recessed background — sky, environment, room, or graphic backdrop behind all characters.',
    '',
    'Every silhouette boundary must match the input card pixel-for-pixel with razor-sharp flat edges so the original card pixels can be cut cleanly without any AI redrawing.',
  ].join('\n');
}

export function buildRecessedBackgroundPrompt(cardTitle = 'TCG Card', plan?: CardPlan): string {
  const bgHint = plan?.layers?.find((l) => l.role === 'background')?.label || 'clean environment / sky / graphic crest backdrop';
  return [
    `Edit the attached trading card image (${cardTitle}) to produce ONLY the clean recessed BACKGROUND LAYER (Layer 0) for a physical 3D paper-cut shadowbox card.`,
    '',
    'INSTRUCTIONS:',
    '- Completely REMOVE all foreground and midground characters, creatures, weapons, wings, AND remove all card text, cost/DP badges, name banners, and effect boxes.',
    `- Seamlessly complete and inpaint ONLY the recessed background (${bgHint}) across the full portrait canvas in the EXACT same art style, brushwork, brightness, and color palette.`,
    '- Keep the position and scale of all visible original background landmarks 100% locked so the original character cutouts sit seamlessly in front of it when tilted.',
  ].join('\n');
}

export function buildDioramaLayerPrompts(plan: CardPlan): DioramaLayerPrompt[] {
  const ratio = plan.aspectRatio || DEFAULT_TCG_ASPECT;
  return plan.layers.map((layer, index) => {
    const alphaRule = layer.opaque
      ? 'Output a full-bleed opaque PNG filling 100% of the canvas edge-to-edge with no transparent holes, no borders, and no margins.'
      : 'Output a PNG with a 100% true transparent alpha background (native 4-channel RGBA PNG: NO solid color fill, NO white background, NO black background, NO green screen, NO checkerboard pattern).';

    const prompt = [
      `Using the attached reference TCG card (${plan.cardTitle}), extract Layer ${index + 1} (${layer.label}) for a pixel-registered 3D parallax trading card diorama (aspect ratio ${ratio} portrait).`,
      '',
      'STRICT PIXEL-LOCK INVARIANTS:',
      '- Preserve the EXACT original framing, camera perspective, scale, brushwork, color palette, lighting, and exact pixel coordinates of the reference card.',
      '- Do NOT crop, zoom, pan, rotate, re-pose, add borders, or shift any element by even a few pixels.',
      `- ${alphaRule}`,
      '',
      'LAYER EXTRACTION & INPAINTING INSTRUCTIONS:',
      layer.description,
    ].join('\n');

    return {
      ...layer,
      index: index + 1,
      file: `${layer.id}.png`,
      prompt,
    };
  });
}

export function formatPromptsMarkdown(args: {
  cardTitle: string;
  mode: string;
  gbufferPrompt?: string;
  extendedArtPrompt?: string;
  dioramaPlan?: CardPlan;
  layerPrompts?: DioramaLayerPrompt[];
}): string {
  const lines = [
    `# BananaTCG Prompt Sheet — ${args.cardTitle}`,
    '',
    `- **Mode**: \`${args.mode}\``,
    `- **Generated**: ${new Date().toISOString()}`,
    '',
  ];

  if (args.gbufferPrompt) {
    lines.push('## Mode A — One-Shot 2×2 G-Buffer Extraction Prompt', '', '```text', args.gbufferPrompt, '```', '');
  }

  if (args.extendedArtPrompt) {
    lines.push('## Extended-Art Acrylic Frame Outpainting Prompt', '', '```text', args.extendedArtPrompt, '```', '');
  }

  if (args.dioramaPlan && args.layerPrompts?.length) {
    lines.push('## Mode B — Multi-Plane Pop-Out Diorama Layers', '');
    lines.push('| # | Layer ID | Role | Z-Plane | Alpha | Foil Weight |');
    lines.push('| :--- | :--- | :--- | ---: | :--- | ---: |');
    for (const lp of args.layerPrompts) {
      lines.push(
        `| ${lp.index} | \`${lp.id}\` | ${lp.role} | ${lp.z.toFixed(3)} | ${lp.opaque ? 'Opaque' : 'Native RGBA'} | ${lp.foilWeight ?? 0.6} |`
      );
    }
    lines.push('');
    lines.push('### Native 1-Call Layer Decomposition Prompt (`LAYER_DECOMPOSITION`)', '', '```text', buildNativeOneShotDecompositionPrompt(args.dioramaPlan), '```', '');
    for (const lp of args.layerPrompts) {
      lines.push(`### Layer ${lp.index}: \`${lp.file}\` (${lp.label})`, '', '```text', lp.prompt, '```', '');
    }
  }

  return lines.join('\n');
}

export function buildVisionAnalysisPrompt(): string {
  return `You are a technical art director for 3D holographic Trading Card Game (TCG) collectibles (PTCG SAR/SIR, DTCG Alt-Art/SEC/SP, OPCG Manga Rare, OCG, MTG).
Analyze this flat TCG card image and return STRICT JSON (no markdown fences) describing the optimal 3D parallax & foil finish plan:
{
  "cardTitle": "short English/original card name or generic title",
  "franchiseStyle": "ptcg | dtcg | opcg | ocg | mtg | custom",
  "hasTextOverlay": true,
  "recommendedMode": "gbuffer | diorama",
  "foilMode": "sar-etch | dtcg-sp | opcg-manga | cosmos | gold | prism | pbr",
  "fxType": "stars | feathers | embers | sparks | none",
  "lightColor": "#fff4de",
  "rimColor": "#63d8ff",
  "foilFocus": "short phrase listing metallic armor, borders, weapons, gems, badges to highlight in foil mask",
  "layers": [
    {
      "id": "L1_bg",
      "role": "background",
      "label": "short name",
      "z": -0.18,
      "opaque": true,
      "foilWeight": 0.95,
      "metallic": 0.25,
      "description": "specific extraction and inpainting prompt for what stays and what is removed"
    }
  ]
}

Rules:
- Pick foilMode matching the card's vibe: "dtcg-sp" for Digimon/gold-trimmed anime cards, "sar-etch" for Pokemon/textured illustration cards, "opcg-manga" for bold comic/manga ink cards.
- Choose 3 to 5 layers dynamically based on real depth planes (L1_bg opaque -> optional L2_mid -> L3_hero reconstructing art behind text -> L4_hud crisp frame/text -> optional L5_popout in front of HUD).`;
}
