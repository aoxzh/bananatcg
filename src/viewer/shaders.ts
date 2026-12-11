/**
 * Modular WebGL 1.0 GLSL Shaders for <banana-tcg>:
 *   - Default Authentic Matte 350gsm Paper-Cut Shadowbox Relief (`paper-relief` & `paper-gold`)
 *     * 100% original print color fidelity — ZERO noisy luminance emboss or neon plastic slop!
 *     * 10-slice warm-ivory cut-cardstock side-wall thickness (`#f4efe5` paper pulp core)
 *     * Soft 9-tap warm-charcoal inter-layer paper drop-shadows
 *     * Front-pinned card window (DP, Play badges, outer borders NEVER clip!)
 *   - Optional Refined TCG Holo Crafts (PTCG SAR, DTCG SP, OPCG Manga, Cosmos, Gold, Prism, PBR)
 */

export const VERT_SRC = `#version 100
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SHARED_PBR_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float paperGrainNoise(vec2 uv, vec2 texSize) {
  float n1 = hash21(floor(uv * texSize * 0.85)) * 2.0 - 1.0;
  float n2 = hash21(floor(uv * texSize * 0.42) + 17.3) * 2.0 - 1.0;
  return n1 * 0.55 + n2 * 0.45;
}

vec3 holoSpectrum(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

float ggxSpecular(vec3 N, vec3 V, vec3 L, float roughness) {
  vec3 H = normalize(V + L);
  float NdotH = max(dot(N, H), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  float NdotL = max(dot(N, L), 0.001);
  float a = roughness * roughness;
  float a2 = a * a;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * denom * denom + 1e-5);
  float k = (roughness + 1.0) * (roughness + 1.0) * 0.125;
  float Gv = NdotV / (NdotV * (1.0 - k) + k);
  float Gl = NdotL / (NdotL * (1.0 - k) + k);
  return (D * Gv * Gl) / (4.0 * NdotV * NdotL + 0.001);
}

float microGlitter(vec2 uv, vec2 tilt, float time) {
  vec2 g = (uv + tilt * 0.022) * 145.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float r = hash21(id);
  float d = length(f);
  float flash = pow(0.5 + 0.5 * sin(r * 60.0 + tilt.x * 24.0 - tilt.y * 20.0 + time * 0.8), 10.0);
  return step(0.72, r) * smoothstep(0.40, 0.0, d) * flash;
}

float cosmosSparkle(vec2 uv, vec2 tilt, float mask, float time) {
  float stars = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    vec2 grid = (uv + tilt * (0.042 + fl * 0.032)) * (32.0 + fl * 24.0);
    vec2 id = floor(grid);
    vec2 f = fract(grid) - 0.5;
    float rnd = hash21(id + fl * 17.3);
    vec2 off = vec2(hash21(id * 1.7 + 3.1), hash21(id * 2.3 + 9.7)) - 0.5;
    vec2 p = f - off * 0.55;
    float d = length(p);
    float crossFlare = exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 5.5)
                     + exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 5.5);
    float core = smoothstep(0.15, 0.0, d);
    float twinkle = pow(0.5 + 0.5 * sin(rnd * 25.0 + tilt.x * 10.0 - tilt.y * 8.0 + time * 1.3), 5.5);
    stars += step(0.74, rnd) * (core + crossFlare * 0.58) * twinkle;
  }
  vec2 swP = (uv - vec2(0.74, 0.68) + tilt * 0.032) * vec2(1.0, 1.4);
  float swR = length(swP);
  float swA = atan(swP.y, swP.x);
  float spiral = pow(max(0.0, sin(swA * 3.0 + swR * 36.0 - tilt.x * 5.0)), 4.0) * exp(-swR * 9.5);
  return (stars + spiral * 0.95) * mix(1.0, 0.42, mask);
}

vec3 applyEtchNormal(vec3 N, vec2 uv, float depthVal, float etchStr, int foilMode) {
  if (etchStr <= 0.001 || foilMode >= 6) return N;
  vec2 c = uv - 0.5;
  float radial = length(c * vec2(1.0, 1.4));
  float phase = depthVal * 108.0 + radial * 68.0 + sin(uv.x * 16.0 + uv.y * 12.0) * 2.2;
  if (foilMode == 1) {
    phase = (uv.x * 0.78 - uv.y * 0.62) * 260.0 + depthVal * 62.0;
  } else if (foilMode == 2) {
    phase = radial * 145.0 + depthVal * 76.0 + sin(atan(c.y, c.x) * 6.0) * 1.6;
  }
  float ridgeGrad = cos(phase);
  vec2 dir = normalize(vec2(N.x + 0.35, N.y - 0.25) + vec2(0.001));
  return normalize(vec3(
    N.x + dir.x * ridgeGrad * 0.11 * etchStr,
    N.y + dir.y * ridgeGrad * 0.11 * etchStr,
    N.z
  ));
}

vec3 computeFoilGlow(
  vec2 uv, vec3 albedo, vec3 N, vec3 V, vec3 L,
  vec2 tilt, float mask, float depthVal, float armorMetal, float fresnel,
  float luma, float sat, int foilMode, float etchStr, float time
) {
  if (foilMode == 6 || foilMode == 7) return vec3(0.0);

  // Mode 8: Delicate localized 24K gold stamping on matte paper (NEVER touches skin/dark ink!)
  if (foilMode == 8) {
    float warmth = clamp((albedo.r - albedo.b) * 1.6 + (albedo.g - albedo.b) * 0.65, 0.0, 1.0);
    float goldZone = smoothstep(0.42, 0.82, warmth) * smoothstep(0.35, 0.78, luma);
    float sweep = exp(-pow((uv.x * 0.7 + uv.y * 0.5 - 0.55 + tilt.x * 0.32 - tilt.y * 0.24), 2.0) * 22.0);
    return vec3(1.0, 0.88, 0.52) * goldZone * sweep * 0.58;
  }

  vec3 H = normalize(V + L);
  float ndh = max(dot(N, H), 0.0);
  // Protect crisp black anime ink & soft pastel faces from garish rainbow wash
  float inkGuard = smoothstep(0.10, 0.46, luma);
  float diag = dot(uv, vec2(0.72, 0.69));
  float normalWarp = dot(N.xy, vec2(0.70, -0.60));
  float phase = diag * 1.65 + normalWarp * 0.85 + tilt.x * 1.55 - tilt.y * 1.2;
  vec2 c = uv - 0.5;
  float radial = length(c * vec2(1.0, 1.4));

  if (foilMode == 0) {
    float groove = 0.5 + 0.5 * sin(depthVal * 108.0 + radial * 68.0 + sin(uv.x * 16.0 + uv.y * 12.0) * 2.2);
    float grooveSpec = mix(1.0, 0.65 + 0.65 * pow(groove, 2.0), clamp(etchStr, 0.0, 1.2));
    vec3 sarRainbow = holoSpectrum(phase + groove * 0.16 * etchStr);
    sarRainbow = mix(vec3(dot(sarRainbow, vec3(0.333))), sarRainbow, 0.88);
    float diagBand = exp(-pow((diag - 0.50 + tilt.x * 0.36 - tilt.y * 0.28), 2.0) * 20.0);
    float glitter = microGlitter(uv, tilt, time);
    float raisedContrast = mix(0.45, 0.95, mask) * (0.18 + 0.82 * diagBand);
    float ridgeCatch = pow(ndh, 11.0) * 0.72 + fresnel * 0.34;
    vec3 holo = sarRainbow * (raisedContrast * 0.42 + ridgeCatch * 0.48 * mask) * grooveSpec
              * mix(vec3(1.0), albedo * 1.25 + 0.25, 0.45);
    return holo * inkGuard + mix(vec3(1.0, 0.98, 0.92), sarRainbow, 0.45) * glitter * (0.45 + 0.55 * diagBand) * 0.78;
  } else if (foilMode == 1) {
    float fineDiag = 0.72 + 0.28 * sin((uv.x * 0.78 - uv.y * 0.62) * 260.0 + depthVal * 62.0);
    float etchMul = mix(1.0, fineDiag, clamp(etchStr, 0.0, 1.2));
    float warmth = clamp((albedo.r - albedo.b) * 1.55 + (albedo.g - albedo.b) * 0.75, 0.0, 1.0);
    float edgeBand = smoothstep(0.05, 0.012, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
    float goldZone = clamp(warmth * smoothstep(0.30, 0.78, luma) * 1.05 + edgeBand * 0.72 + pow(ndh, 14.0) * mask * 0.45, 0.0, 1.0);
    vec3 gold24k = mix(vec3(1.0, 0.78, 0.26), vec3(1.0, 0.96, 0.76), pow(ndh, 5.0));
    float sweep = exp(-pow((diag - 0.50 + tilt.x * 0.36 - tilt.y * 0.26), 2.0) * 24.0);
    vec3 spotPrism = holoSpectrum(phase * 1.05) * (0.25 + 0.75 * sweep) * (1.0 - goldZone * 0.65);
    float glitter = microGlitter(uv, tilt, time) * 0.55;
    vec3 goldGlow = gold24k * goldZone * (sweep * 0.72 + pow(ndh, 9.0) * 0.92 + fresnel * 0.30);
    vec3 bodyGlow = spotPrism * (0.18 * (1.0 - mask * 0.5) + mask * pow(ndh, 12.0) * 0.52);
    return (goldGlow + bodyGlow) * etchMul * inkGuard + gold24k * glitter * 0.62;
  } else if (foilMode == 2) {
    float radialEtch = 0.66 + 0.34 * sin(radial * 145.0 + depthVal * 76.0 + sin(atan(c.y, c.x) * 6.0) * 1.6);
    float etchMul = mix(1.0, radialEtch, clamp(etchStr, 0.0, 1.2));
    float mangaInkGuard = smoothstep(0.14, 0.48, luma);
    vec3 opSpectrum = holoSpectrum(phase * 0.88 + radialEtch * 0.12);
    opSpectrum = mix(vec3(0.94, 0.97, 1.0), opSpectrum, 0.68);
    float beam = exp(-pow((diag - 0.48 + tilt.x * 0.34 - tilt.y * 0.24), 2.0) * 24.0);
    float silverCatch = pow(ndh, 11.0) * 0.82 + fresnel * 0.38;
    float glitter = microGlitter(uv, tilt, time) * (0.4 + 0.6 * beam);
    return (opSpectrum * (beam * 0.42 + silverCatch * (0.35 + 0.65 * mask)) * etchMul + vec3(1.0, 0.96, 0.88) * glitter * 0.52) * mangaInkGuard;
  } else if (foilMode == 3) {
    vec3 opal = holoSpectrum(phase * 0.85 + 0.18);
    float stars = cosmosSparkle(uv, tilt, mask * 0.52, time);
    float sweep = exp(-pow((diag - 0.5 + tilt.x * 0.34 - tilt.y * 0.26), 2.0) * 20.0);
    return mix(vec3(1.0, 0.98, 0.92), opal, 0.42) * stars * 1.15
         + opal * (sweep * (1.0 - mask * 0.62) * 0.28 + fresnel * 0.32) * inkGuard;
  } else if (foilMode == 4) {
    float fineBrushed = 0.84 + 0.16 * sin((uv.x * 420.0 - uv.y * 220.0) + N.x * 14.0 + depthVal * 48.0);
    vec3 gold = mix(vec3(1.0, 0.76, 0.24), vec3(1.0, 0.96, 0.76), pow(ndh, 5.0));
    float sheen = exp(-pow((diag - 0.5 + tilt.x * 0.36 - tilt.y * 0.26), 2.0) * 22.0);
    return gold * ((sheen * 0.64 + pow(ndh, 10.0) * 0.85) * fineBrushed + fresnel * 0.36) * (0.42 + 0.58 * mask) * inkGuard;
  } else {
    vec3 rainbow = holoSpectrum(phase);
    rainbow = mix(vec3(dot(rainbow, vec3(0.333))), rainbow, 0.92);
    float beam1 = exp(-pow((diag - 0.52 + tilt.x * 0.34 - tilt.y * 0.26), 2.0) * 26.0);
    float bgRibbon = (1.0 - mask * 0.72) * (0.06 + 0.94 * beam1);
    float ridgeCatch = pow(ndh, 12.0) * 0.78 + fresnel * 0.40 + smoothstep(0.55, 0.95, sat) * beam1 * 0.22;
    float armorFoil = mask * ridgeCatch * (0.45 + 0.55 * armorMetal);
    float sparkle = cosmosSparkle(uv, tilt, mask * 0.65, time) * (0.4 + 0.6 * beam1);
    vec3 prism = rainbow * (bgRibbon * 0.44 + armorFoil * 0.62) * mix(vec3(1.0), albedo * 1.3 + 0.25, 0.45);
    return prism * inkGuard + mix(vec3(1.0), rainbow, 0.45) * sparkle * 0.55;
  }
}
`;

export const GBUFFER_FRAG_SRC = `#version 100
precision highp float;

varying vec2 vUv;

uniform sampler2D uTex;
uniform vec2  uTexSize;
uniform vec2  uTilt;
uniform vec3  uLightPos;
uniform vec3  uLightColor;
uniform vec3  uRimColor;
uniform float uDepth;
uniform float uNormalScale;
uniform float uRelief;
uniform float uPaperGrain;
uniform float uLightPower;
uniform float uAmbient;
uniform float uMetallic;
uniform float uShadowStr;
uniform float uFoil;
uniform float uEtch;
uniform int   uFoilMode;
uniform float uReveal;
uniform float uWavePos;
uniform float uTime;
uniform int   uDebugMode;

${SHARED_PBR_GLSL}

vec2 qUv(vec2 uv, vec2 q) {
  vec2 pad = 2.0 / max(uTexSize * 0.5, vec2(64.0));
  vec2 c = clamp(uv, pad, 1.0 - pad);
  return (q + c) * 0.5;
}

vec3  sampleAlbedo(vec2 uv)    { return texture2D(uTex, qUv(uv, vec2(0.0, 1.0))).rgb; }
float sampleDepth(vec2 uv)     { return texture2D(uTex, qUv(uv, vec2(1.0, 1.0))).r; }
vec3  sampleNormalRaw(vec2 uv) { return texture2D(uTex, qUv(uv, vec2(0.0, 0.0))).rgb; }
float sampleMask(vec2 uv)      { return texture2D(uTex, qUv(uv, vec2(1.0, 0.0))).r; }

vec2 parallaxOcclusion(vec2 uv, vec3 viewDir, float depthAmp, out float hitDepth) {
  float edgeDist = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float borderGuard = smoothstep(0.0, 0.045, edgeDist);
  float amp = depthAmp * borderGuard;
  if (amp < 0.0005) { hitDepth = sampleDepth(uv); return uv; }

  vec2 maxShift = (viewDir.xy / max(viewDir.z, 0.50)) * amp;
  vec2 startUv = uv + maxShift * 0.55;
  vec2 endUv   = uv - maxShift * 0.45;
  vec2 deltaUv = (endUv - startUv) / 36.0;

  float curLayer = 1.0;
  float layerStep = 1.0 / 36.0;
  vec2 curUv = startUv;
  float curH = sampleDepth(curUv);
  for (int i = 0; i < 36; i++) {
    if (curLayer <= curH) break;
    curUv += deltaUv;
    curLayer -= layerStep;
    curH = sampleDepth(curUv);
  }

  vec2 loUv = curUv - deltaUv;
  vec2 hiUv = curUv;
  float loL = curLayer + layerStep;
  float hiL = curLayer;
  for (int j = 0; j < 6; j++) {
    vec2 midUv = 0.5 * (loUv + hiUv);
    float midL = 0.5 * (loL + hiL);
    float midH = sampleDepth(midUv);
    if (midL > midH) { loUv = midUv; loL = midL; }
    else             { hiUv = midUv; hiL = midL; }
  }
  vec2 finalUv = 0.5 * (loUv + hiUv);
  hitDepth = sampleDepth(finalUv);
  return clamp(finalUv, vec2(0.002), vec2(0.998));
}

float reliefShadow(vec2 uv, float baseH, vec3 lightDir, float depthAmp) {
  if (uShadowStr <= 0.001 || depthAmp <= 0.001) return 1.0;
  vec2 stepUv = (lightDir.xy / max(lightDir.z, 0.35)) * depthAmp * 0.22;
  float occ = 0.0;
  for (int i = 1; i <= 8; i++) {
    float fi = float(i);
    float sH = sampleDepth(uv + stepUv * fi);
    float rayH = baseH + lightDir.z * (fi * 0.052);
    float diff = sH - rayH;
    if (diff > 0.0) occ = max(occ, diff * (1.0 - fi / 9.5) * 4.2);
  }
  return clamp(1.0 - occ * uShadowStr * 0.68, 0.42, 1.0);
}

void main() {
  if (uDebugMode == 5) {
    vec3 col = texture2D(uTex, vUv).rgb;
    float gx = smoothstep(0.003, 0.0, abs(vUv.x - 0.5));
    float gy = smoothstep(0.003, 0.0, abs(vUv.y - 0.5));
    col = mix(col, vec3(0.45, 0.85, 1.0), max(gx, gy) * 0.85);
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  float rev = clamp(uReveal, 0.0, 1.0);
  vec2 centered = vUv - 0.5;
  vec3 camPos = vec3(-uTilt.x * 1.12, uTilt.y * 1.12, 1.22);
  vec3 V = normalize(camPos - vec3(centered * 0.42, 0.0));

  float hitDepth = 0.0;
  vec2 pomUv = parallaxOcclusion(vUv, V, uDepth * rev, hitDepth);

  vec3 albedo = sampleAlbedo(pomUv);
  vec3 rawN   = sampleNormalRaw(pomUv);
  float mask  = sampleMask(pomUv);

  if (uDebugMode == 1) { gl_FragColor = vec4(sampleAlbedo(vUv), 1.0); return; }
  if (uDebugMode == 2) {
    float d = sampleDepth(vUv);
    vec3 heat = mix(vec3(0.05, 0.08, 0.22), vec3(0.18, 0.78, 0.98), smoothstep(0.0, 0.65, d));
    heat = mix(heat, vec3(1.0, 0.96, 0.82), smoothstep(0.65, 1.0, d));
    gl_FragColor = vec4(mix(vec3(d), heat, 0.35), 1.0);
    return;
  }
  if (uDebugMode == 4) { gl_FragColor = vec4(vec3(sampleMask(vUv)), 1.0); return; }

  // Clean Depth-Only Bevel Normal (NEVER applies crunchy Sobel emboss onto faces/ink lines!)
  vec2 px = 1.0 / max(uTexSize * 0.5, vec2(128.0));
  float dL = sampleDepth(pomUv - vec2(px.x * 2.5, 0.0));
  float dR = sampleDepth(pomUv + vec2(px.x * 2.5, 0.0));
  float dD = sampleDepth(pomUv - vec2(0.0, px.y * 2.5));
  float dU = sampleDepth(pomUv + vec2(0.0, px.y * 2.5));
  vec2 depthBevel = vec2(-(dR - dL), -(dU - dD)) * (0.95 + uRelief * 0.55) * rev;

  float avgDepth = 0.25 * (dL + dR + dD + dU);
  float softAO = clamp(1.0 + (hitDepth - avgDepth) * (1.8 + uRelief * 0.9) * rev, 0.82, 1.08);

  vec2 rawNxy = (rawN.xy * 2.0 - 1.0) * (uNormalScale * 0.72);
  vec3 baseN = normalize(vec3(rawNxy + depthBevel, max(rawN.z * 2.0 - 1.0, 0.34)));
  vec3 N = applyEtchNormal(baseN, pomUv, hitDepth, uEtch * rev, uFoilMode);

  if (uDebugMode == 3) { gl_FragColor = vec4(N * 0.5 + 0.5, 1.0); return; }

  vec3 surfPos = vec3(centered.x * 2.0, centered.y * 2.0, (hitDepth - 0.45) * 0.42);
  vec3 toLight = uLightPos - surfPos;
  float dist = length(toLight);
  vec3 L = toLight / max(dist, 0.001);
  vec3 H = normalize(V + L);

  float atten = 1.0 / (1.0 + 0.18 * dist * dist);
  float NdotL = max(dot(N, L), 0.0);
  float wrapDiff = clamp((dot(N, L) + 0.42) / 1.42, 0.0, 1.0);
  float shadow = reliefShadow(pomUv, hitDepth, L, uDepth * rev);

  if (uDebugMode == 6) {
    vec3 clayBase = mix(vec3(0.76, 0.74, 0.70), vec3(0.94, 0.92, 0.88), mask * 0.45 + hitDepth * 0.55);
    vec3 clay = clayBase * (0.36 * softAO + wrapDiff * shadow * softAO * 0.78);
    gl_FragColor = vec4(clamp(clay, 0.0, 1.0), 1.0);
    return;
  }

  float tooth = 1.0 + paperGrainNoise(pomUv, uTexSize * 0.5) * 0.017 * uPaperGrain;
  vec3 litColor;

  // Authentic Matte 350gsm Paper-Relief Modes (7 = Pure Paper Relief, 8 = Paper Relief + Subtle 24K Gold)
  if (uFoilMode == 7 || uFoilMode == 8) {
    float planeLight = 0.94 + (vUv.x - 0.5) * uLightPos.x * 0.06 + (vUv.y - 0.5) * uLightPos.y * 0.06;
    float depthShade = mix(0.88, 1.04, hitDepth);
    float bevelEdge = clamp(length(depthBevel) * 0.95, 0.0, 1.0);
    float bevelLight = clamp(dot(normalize(vec3(depthBevel, 0.65)), L) * 0.20, -0.08, 0.16) * bevelEdge;
    litColor = albedo * planeLight * depthShade * softAO * mix(1.0, shadow, 0.72) * tooth
             + vec3(1.0, 0.985, 0.94) * bevelLight;

    if (uFoilMode == 8 && uFoil > 0.01) {
      float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
      vec3 goldAccent = computeFoilGlow(pomUv, albedo, N, V, L, uTilt, mask, hitDepth, 0.3, 0.0, luma, 0.5, 8, 0.0, uTime);
      litColor += goldAccent * uFoil * 0.75;
    }
  } else {
    // Refined, non-distorted TCG Collector Craft Modes (preserves original print art!)
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    float maxC = max(albedo.r, max(albedo.g, albedo.b));
    float minC = min(albedo.r, min(albedo.g, albedo.b));
    float sat  = (maxC - minC) / (maxC + 0.001);
    float armorMetal = clamp(mask * (0.42 + 0.58 * smoothstep(0.22, 0.78, luma)) * uMetallic * 0.65, 0.0, 0.85);
    float roughness  = mix(0.58, 0.24, armorMetal);
    float specBroad = ggxSpecular(N, V, L, roughness) * 0.32;
    vec3 specTint = mix(vec3(1.0), albedo * 1.25 + 0.25, armorMetal * 0.5);
    vec3 specular = specBroad * specTint * uLightColor * NdotL * shadow;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);

    vec3 keyDiff = uLightColor * wrapDiff * shadow * atten * (0.58 + uLightPower * 0.28);
    litColor = albedo * (max(uAmbient, 0.44) * softAO + keyDiff * 0.56) * tooth + specular * 0.52;

    if (uFoil > 0.001 && uFoilMode != 6) {
      vec3 foilGlow = computeFoilGlow(pomUv, albedo, N, V, L, uTilt, mask, hitDepth, armorMetal, fresnel, luma, sat, uFoilMode, uEtch * rev, uTime);
      float ndh = max(dot(N, H), 0.0);
      float angleWake = clamp(0.18 + length(uTilt) * 0.85 + pow(ndh, 4.5) * 0.38, 0.0, 1.15);
      litColor += foilGlow * uFoil * angleWake * 0.42;
    }
  }

  float ed = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  litColor *= mix(0.90, 1.0, smoothstep(0.0, 0.012, ed));

  vec3 flat2D = sampleAlbedo(vUv);
  float diagCoord = vUv.x * 0.55 + (1.0 - vUv.y) * 0.45;
  float waveEdge = smoothstep(uWavePos - 0.14, uWavePos + 0.02, diagCoord);
  float localReveal = (uWavePos > -0.35 && uWavePos < 1.45) ? (1.0 - waveEdge) * rev : rev;
  float scanGlow = (uWavePos > -0.35 && uWavePos < 1.45)
    ? exp(-pow((diagCoord - uWavePos) * 26.0, 2.0)) * rev
    : 0.0;

  vec3 finalColor = mix(flat2D, litColor, localReveal);
  finalColor += vec3(1.0, 0.95, 0.82) * scanGlow * 0.55;
  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
}
`;

export const DIORAMA_FRAG_SRC = `#version 100
precision highp float;

varying vec2 vUv;

uniform sampler2D uLayerTex;
uniform vec2  uLayerSize;
uniform vec2  uTilt;
uniform vec3  uLightPos;
uniform vec3  uLightColor;
uniform vec3  uRimColor;
uniform float uLayerZ;
uniform float uMaxZ;
uniform float uDepthScale;
uniform float uPaperThick;
uniform float uPaperGrain;
uniform vec2  uMotionOffset;
uniform float uMotionRot;
uniform float uAlphaMul;
uniform float uFoilWeight;
uniform float uLayerMetallic;
uniform float uNormalScale;
uniform float uRelief;
uniform float uLightPower;
uniform float uAmbient;
uniform float uFoil;
uniform float uEtch;
uniform int   uFoilMode;
uniform float uReveal;
uniform float uWavePos;
uniform float uTime;
uniform int   uDebugMode;
uniform int   uShadowPass; // 0=front paper face, 1=soft paper cast shadow, 2=white cut-paper cardstock thickness
uniform int   uLayerIdx;
uniform int   uPinFlat;
uniform float uShadowStr;
uniform vec2  uExplodeOffset;

${SHARED_PBR_GLSL}

vec2 transformLayerUv(vec2 uv) {
  float rev = clamp(uReveal, 0.0, 1.0);
  vec2 p = uv - 0.5;
  // Front-pinned shadowbox frame: topmost layer sits at zRel = 0 (zoom=1, shift=0 -> ZERO clipping of DP/badges/borders!)
  float zRel = min(0.0, (uLayerZ - uMaxZ)) * uDepthScale * rev;
  float zoom = mix(1.0, 1.0 - zRel * 0.46, rev);
  p /= max(zoom, 0.72);

  float a = -uMotionRot * rev;
  float ca = cos(a);
  float sa = sin(a);
  vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);

  vec2 parallax = vec2(-uTilt.x, uTilt.y) * zRel * 0.26;
  vec2 explode = (uDebugMode == 7) ? uExplodeOffset : vec2(0.0);
  return rp + 0.5 + parallax - uMotionOffset * rev - explode;
}

void main() {
  vec2 uv = transformLayerUv(vUv);

  // Pass 1: Soft realistic inter-layer warm-charcoal paper drop-shadow
  if (uShadowPass == 1) {
    float gap = (uPinFlat == 1) ? 0.022 : (uLayerIdx >= 2 ? 0.095 : 0.085);
    vec2 sOff = vec2(-(uLightPos.x * 0.42 + uTilt.x * 0.24), -(uLightPos.y * 0.42 + uTilt.y * 0.24)) * gap * uDepthScale * uReveal;
    vec2 suv = uv + sOff;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) discard;
    vec2 px = ((uPinFlat == 1) ? 2.0 : 5.8) / max(uLayerSize, vec2(128.0));
    float a =
      texture2D(uLayerTex, suv).a * 0.24 +
      texture2D(uLayerTex, suv + vec2(px.x, 0.0)).a * 0.11 +
      texture2D(uLayerTex, suv - vec2(px.x, 0.0)).a * 0.11 +
      texture2D(uLayerTex, suv + vec2(0.0, px.y)).a * 0.11 +
      texture2D(uLayerTex, suv - vec2(0.0, px.y)).a * 0.11 +
      texture2D(uLayerTex, suv + vec2(px.x, px.y)).a * 0.08 +
      texture2D(uLayerTex, suv + vec2(-px.x, px.y)).a * 0.08 +
      texture2D(uLayerTex, suv + vec2(px.x, -px.y)).a * 0.08 +
      texture2D(uLayerTex, suv + vec2(-px.x, -px.y)).a * 0.08;
    float sh = a * uShadowStr * ((uPinFlat == 1) ? 0.24 : 0.50) * uReveal;
    if (sh < 0.005) discard;
    gl_FragColor = vec4(0.055, 0.045, 0.072, sh);
    return;
  }

  // Pass 2: Authentic 350gsm Matte Warm-Ivory Cut-Paper Cardstock Edge Thickness (厚纸切边白芯)
  if (uShadowPass == 2) {
    float rev = clamp(uReveal, 0.0, 1.0);
    vec2 ex = vec2(-uTilt.x * 0.0098, uTilt.y * 0.0098) * uPaperThick * uDepthScale * rev
            + vec2(0.0016, -0.0020) * uPaperThick * rev;
    vec3 edgeCol = vec3(0.0);
    float edgeA = 0.0;
    for (int i = 1; i <= 10; i++) {
      float f = float(i) / 10.0;
      vec2 euv = uv + ex * f;
      if (euv.x >= 0.0 && euv.x <= 1.0 && euv.y >= 0.0 && euv.y <= 1.0) {
        vec4 s = texture2D(uLayerTex, euv);
        float sa = s.a * uAlphaMul;
        if (sa > 0.24 && edgeA < 0.01) {
          float depthShade = mix(1.0, 0.66, f);
          float sideLit = clamp(0.88 + uTilt.x * 0.14 - uTilt.y * 0.12, 0.66, 1.06);
          vec3 paperPulp = mix(vec3(0.955, 0.935, 0.895), s.rgb, 0.24);
          if (uDebugMode == 6) paperPulp = vec3(0.86, 0.84, 0.80);
          edgeCol = paperPulp * depthShade * sideLit;
          edgeA = sa * mix(0.98, 0.80, f);
        }
      }
    }
    if (edgeA < 0.02) discard;
    gl_FragColor = vec4(edgeCol, edgeA);
    return;
  }

  // Pass 0: Crisp 100% Original-Pixel Matte Cardstock Layer Face
  vec2 cuv = (uLayerIdx == 0) ? clamp(uv, vec2(0.001), vec2(0.999)) : uv;
  if (cuv.x < 0.0 || cuv.x > 1.0 || cuv.y < 0.0 || cuv.y > 1.0) discard;
  vec4 tex = texture2D(uLayerTex, cuv);
  float alpha = (uLayerIdx == 0) ? 1.0 : tex.a * uAlphaMul;
  if (alpha < 0.015) discard;

  vec3 albedo = tex.rgb;
  if (uDebugMode == 1) { gl_FragColor = vec4(albedo, alpha); return; }

  float zNorm = clamp((uLayerZ - uMaxZ + 0.28) / 0.28, 0.0, 1.0);
  if (uDebugMode == 2) {
    vec3 heat = mix(vec3(0.06, 0.10, 0.28), vec3(0.22, 0.84, 0.98), zNorm);
    gl_FragColor = vec4(heat, alpha);
    return;
  }

  // Alpha-contour-only bevel gradient (NEVER applies harsh luminance emboss onto faces/ink!)
  vec2 px = 1.6 / max(uLayerSize, vec2(128.0));
  float aL = texture2D(uLayerTex, clamp(cuv - vec2(px.x, 0.0), 0.0, 1.0)).a;
  float aR = texture2D(uLayerTex, clamp(cuv + vec2(px.x, 0.0), 0.0, 1.0)).a;
  float aD = texture2D(uLayerTex, clamp(cuv - vec2(0.0, px.y), 0.0, 1.0)).a;
  float aU = texture2D(uLayerTex, clamp(cuv + vec2(0.0, px.y), 0.0, 1.0)).a;
  vec2 alphaBevel = vec2(-(aR - aL), -(aU - aD));

  vec3 baseN = normalize(vec3(alphaBevel * (0.95 * uNormalScale), 0.85));
  vec3 N = applyEtchNormal(baseN, cuv, zNorm * 0.65, uEtch * uReveal, uFoilMode);

  if (uDebugMode == 3) { gl_FragColor = vec4(N * 0.5 + 0.5, alpha); return; }

  vec2 centered = vUv - 0.5;
  vec3 camPos = vec3(-uTilt.x * 1.08, uTilt.y * 1.08, 1.24);
  vec3 V = normalize(camPos - vec3(centered * 0.42, 0.0));
  vec3 surfPos = vec3(centered.x * 2.0, centered.y * 2.0, (uLayerZ - uMaxZ) * 1.4);
  vec3 toLight = uLightPos - surfPos;
  float dist = length(toLight);
  vec3 L = toLight / max(dist, 0.001);
  vec3 H = normalize(V + L);

  if (uDebugMode == 6) {
    // Museum White-Cardboard Paper Sculpt Preview (白卡纸雕检视)
    vec3 cardPaper = vec3(mix(0.68, 0.96, zNorm));
    float ndl = clamp(dot(N, L) * 0.45 + 0.62, 0.0, 1.0);
    float tooth = 1.0 + paperGrainNoise(cuv, uLayerSize) * 0.025;
    gl_FragColor = vec4(clamp(cardPaper * ndl * tooth, 0.0, 1.0), alpha);
    return;
  }

  vec3 litColor;
  float tooth = 1.0 + paperGrainNoise(cuv, uLayerSize) * 0.018 * uPaperGrain;
  float rimCatch = (uLayerIdx == 0)
    ? 0.0
    : clamp(((aR - aL) * uLightPos.x * 0.72 + (aU - aD) * uLightPos.y * 0.72) * 0.14 * (0.6 + uRelief * 0.4), -0.06, 0.14);

  if (uLayerIdx == 0) {
    // Gentle warm recess on deepest shadowbox background
    litColor = albedo * 0.91 * tooth;
  } else {
    // Crisp 100% original-pixel matte cardstock surface with gentle gallery daylight tilt shading
    float planeLight = 0.96 + (vUv.x - 0.5) * uLightPos.x * 0.065 + (vUv.y - 0.5) * uLightPos.y * 0.065 + float(uLayerIdx) * 0.012;
    litColor = albedo * planeLight * tooth + vec3(1.0, 0.985, 0.95) * rimCatch;
  }

  // Optional localized 24K gold stamping (paper-gold) OR restrained authentic TCG holo crafts (0..5)
  if (uFoilMode == 8 && uFoil > 0.01 && uLayerIdx > 0) {
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    vec3 goldGlow = computeFoilGlow(cuv, albedo, N, V, L, uTilt, 0.6, zNorm, 0.3, 0.0, luma, 0.5, 8, 0.0, uTime);
    litColor += goldGlow * max(uFoil, 0.55) * 0.78;
  } else if (uFoilMode < 6 && uFoil > 0.001 && uFoilWeight > 0.01) {
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    float maxC = max(albedo.r, max(albedo.g, albedo.b));
    float minC = min(albedo.r, min(albedo.g, albedo.b));
    float sat  = (maxC - minC) / (maxC + 0.001);
    float armorMetal = clamp(uLayerMetallic * (0.42 + 0.58 * smoothstep(0.20, 0.78, luma)) * 0.65, 0.0, 0.85);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    float foilMask = clamp(uFoilWeight, 0.0, 1.0);
    vec3 foilGlow = computeFoilGlow(cuv, albedo, N, V, L, uTilt, 1.0 - foilMask * 0.42, zNorm, armorMetal, fresnel, luma, sat, uFoilMode, uEtch * uReveal, uTime);
    float ndh = max(dot(N, H), 0.0);
    float angleWake = clamp(0.18 + length(uTilt) * 0.88 + pow(ndh, 4.2) * 0.36, 0.0, 1.15);
    litColor += foilGlow * uFoil * uFoilWeight * angleWake * 0.42;
  }

  // Subtle inner shadowbox recessed edge vignette
  float ed = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  litColor *= mix(0.89, 1.0, smoothstep(0.0, 0.012, ed));

  float rev = clamp(uReveal, 0.0, 1.0);
  float diagCoord = vUv.x * 0.55 + (1.0 - vUv.y) * 0.45;
  float waveEdge = smoothstep(uWavePos - 0.14, uWavePos + 0.02, diagCoord);
  float localReveal = (uWavePos > -0.35 && uWavePos < 1.45) ? (1.0 - waveEdge) * rev : rev;
  float scanGlow = (uWavePos > -0.35 && uWavePos < 1.45)
    ? exp(-pow((diagCoord - uWavePos) * 26.0, 2.0)) * rev
    : 0.0;

  vec3 finalColor = mix(albedo, litColor, localReveal);
  finalColor += vec3(1.0, 0.95, 0.82) * scanGlow * 0.55;
  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), alpha);
}
`;
