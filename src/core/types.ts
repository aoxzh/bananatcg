/**
 * Shared strict TypeScript domain types for BananaTCG.
 * Used across Core, WebGL Viewer, Antigravity MCP App, HTTP Server, Web Studio & CLI.
 */

export type CardMode = 'paper-relief' | 'gbuffer' | 'diorama';

export type FoilMode =
  | 'paper-relief'
  | 'paper-gold'
  | 'sar-etch'
  | 'dtcg-sp'
  | 'opcg-manga'
  | 'cosmos'
  | 'gold'
  | 'prism'
  | 'pbr';

export type SlabStyle =
  | 'none'
  | 'onetouch'
  | 'ars'
  | 'bgs-black'
  | 'psa'
  | 'extended';

export type CardBackStyle =
  | 'dtcg-main'
  | 'dtcg-egg'
  | 'ptcg-jp'
  | 'ptcg-en'
  | 'opcg-nautical'
  | 'ygo-vortex'
  | 'mtg-pentagon'
  | 'banana-prism';

export type FxType = 'none' | 'stars' | 'feathers' | 'embers' | 'sparks';

export type DebugMode =
  | 'final'
  | 'albedo'
  | 'depth'
  | 'normal'
  | 'mask'
  | 'sheet2x2'
  | 'clay'
  | 'exploded';

export type SpinMode = 'none' | 'float' | 'turntable' | 'showcase';

export type ApiProviderMode = 'google' | 'relay';

/** Nano Banana 3 configurable reasoning effort ("low" is unsupported by the API). */
export type ThinkingLevel = 'minimal' | 'medium' | 'high';

/** Nano Banana 3 native output resolutions (1K default, 2K, 4K, 8K on v1beta). */
export type NanoBananaImageSize = '1K' | '2K' | '4K' | '8K';

export interface ProviderConfigInput {
  provider?: ApiProviderMode;
  apiKey?: string;
  baseUrl?: string;
  relayBaseUrl?: string;
  imageModel?: string;
  layerModel?: string;
  visionModel?: string;
}

export interface ResolvedProviderConfig {
  provider: ApiProviderMode;
  apiKey: string;
  baseUrl: string;
  imageModel: string;
  layerModel: string | null;
  visionModel: string;
}

export interface LayerMotionConfig {
  bobX?: number;
  bobY?: number;
  bobFreq?: number;
  rotDeg?: number;
  alphaPulse?: number;
}

export type LayerRole = 'background' | 'midground' | 'hero' | 'hud' | 'popout';

export interface DioramaLayerSpec {
  id: string;
  role: LayerRole | string;
  label: string;
  z: number;
  opaque: boolean;
  foilWeight: number;
  metallic: number;
  pinFlat?: boolean;
  popout?: boolean;
  motion?: LayerMotionConfig;
  description: string;
}

export interface DioramaLayerPrompt extends DioramaLayerSpec {
  index: number;
  file: string;
  prompt: string;
}

export interface CardPlan {
  cardTitle: string;
  franchiseStyle?: string;
  hasTextOverlay?: boolean;
  recommendedMode?: CardMode;
  aspectRatio: string;
  foilMode: FoilMode;
  fxType: FxType;
  lightColor: string;
  rimColor: string;
  foilFocus?: string;
  layers: DioramaLayerSpec[];
}

export interface CardRenderParams {
  depth?: number;
  dioramaDepth?: number;
  normalScale?: number;
  relief?: number;
  paperThick?: number;
  paperGrain?: number;
  lightPower?: number;
  lightColor?: string;
  rimColor?: string;
  ambient?: number;
  metallic?: number;
  shadowStr?: number;
  foil?: number;
  etch?: number;
  foilMode?: FoilMode | string;
  fxType?: FxType | string;
  fx?: FxType | string;
  slab?: SlabStyle | string;
  slabGrade?: string;
  slabTitle?: string;
  slabSet?: string;
  backStyle?: CardBackStyle | string;
  backSrc?: string;
  backDataUri?: string;
  extendedArtSrc?: string;
  extendedArtDataUri?: string;
  tiltMax?: number;
  reveal?: number;
  debugMode?: DebugMode | number;
  spinMode?: SpinMode;
  autoSmooth?: boolean;
}

export interface GbufferCalibrationMeta {
  hiResGrafted: boolean;
  upscaledWithNanoBanana?: boolean;
  trimmed: { left: number; right: number; top: number; bottom: number };
  gutters: { x: number; y: number };
  shifts: {
    depth: { dx: number; dy: number; score: number };
    normal: { dx: number; dy: number; score: number };
    mask: { dx: number; dy: number; score: number };
  };
  normalPolarity: {
    flipX: boolean;
    flipY: boolean;
    corrX: number;
    corrY: number;
  };
}

export interface DioramaLayerQA {
  transparentRatio: number;
  hasGenuineTransparency: boolean;
  warning: string | null;
}

export interface DioramaLayerManifestEntry {
  id: string;
  role: string;
  label: string;
  file: string;
  dataUri?: string;
  z: number;
  paperThick?: number;
  opaque: boolean;
  foilWeight: number;
  metallic: number;
  pinFlat: boolean;
  popout: boolean;
  motion: LayerMotionConfig;
  qa: DioramaLayerQA;
}

export interface CardManifestBase {
  schema: 'bananatcg/v1';
  mode: CardMode;
  title: string;
  aspectRatio: number;
  backImage?: string;
  backDataUri?: string;
  extendedArtImage?: string;
  extendedArtDataUri?: string;
  params: CardRenderParams;
}

export interface GbufferCardManifest extends CardManifestBase {
  mode: 'gbuffer';
  quadrantSize: [number, number];
  sheet: string;
  sheetDataUri?: string;
  calibration: GbufferCalibrationMeta;
}

export interface DioramaCardManifest extends CardManifestBase {
  mode: 'diorama';
  size: [number, number];
  original: string | null;
  originalDataUri?: string;
  qaComposite: string;
  nativeOneShotUsed?: boolean;
  layers: DioramaLayerManifestEntry[];
}

export type CardManifest = GbufferCardManifest | DioramaCardManifest;

export interface PipelineProgressEvent {
  stage: 'analyze' | 'upscale' | 'generate' | 'layer' | 'extended-art' | 'calibrate' | 'done';
  step: number;
  total: number;
  message: string;
}
