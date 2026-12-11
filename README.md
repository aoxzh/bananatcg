<div align="center">

<p>
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a> · <a href="./README.ja.md">日本語</a>
</p>

<img src="./assets/logo.svg" width="96" alt="BananaTCG Logo — 3D Tactile Paper-Relief Trading Card Engine" />

# BananaTCG

**Turn Any Flat Trading Card (TCG) into an Interactive 3D Tactile Paper-Relief Shadowbox & Collectible Viewer**

*Lossless AI Paper-Cut Layering (Gemini Nano Banana 3) · Zero-Dependency WebGL 1.0 · Antigravity Plugin (Skill + 3D MCP App) · Standalone BYOK Web Studio & CLI · Offline HTML & 3D GIF Export*

[![Live Demo](https://img.shields.io/badge/Live_Demo-Zero--Key_Online_Playground-10b981?logo=githubpages&logoColor=white)](https://aoxzh.github.io/bananatcg/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-22c55e?logo=node.js&logoColor=white)](https://nodejs.org/)
[![WebGL](https://img.shields.io/badge/Viewer-Zero--Dep_WebGL_1.0-38bdf8)](./src/viewer/banana-tcg.ts)
[![Gemini](https://img.shields.io/badge/AI-Gemini_Nano_Banana_3-facc15?logo=googlegemini&logoColor=black)](https://aistudio.google.com/docs/models/gemini-nano-banana-3)
[![i18n](https://img.shields.io/badge/UI-EN_%7C_%E4%B8%AD%E6%96%87_%7C_%E6%97%A5%E6%9C%AC%E8%AA%9E-f59e0b)](./src/i18n/translations.ts)
[![Follow @aoxzh](https://img.shields.io/badge/X-Follow_%40aoxzh-000000?logo=x&logoColor=white)](https://x.com/aoxzh)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-a78bfa.svg)](./LICENSE)

</div>

---

## Summary (TL;DR)

> **BananaTCG** is an open-source, strict-TypeScript **3D trading card engine and Antigravity plugin** that transforms any flat 2D TCG card image — including **Pokémon (PTCG), Digimon (DTCG), One Piece (OPCG), Yu-Gi-Oh! (OCG), Magic: The Gathering (MTG), Lorcana, Weiss Schwarz, and original alt-art cards** — into an interactive **3D tactile paper-relief shadowbox** in the browser. Unlike full-redraw AI filters or depth-warping shaders that blur fine typography or warp character faces, BananaTCG pairs **Google Gemini Nano Banana 3 (`gemini-nano-banana-3`)** (`v1beta` `thinking_level: "high"`, hard mask-based surgical background inpainting, direct `2K`/`4K`/`8K` `upscale`, and `svg_layering`) with **Gemini 4 Hydrogen (`gemini-4-hydrogen`)** vision planning, slicing **100% original card pixels** into front-pinned physical cardstock layers with authentic 350gsm warm-ivory cut edges, soft inter-layer shadows, 360° custom card-back flips, and one-click **offline standalone `.html`** and **true-3D animated `.gif`** export.
>
> **Best-Quality Recommendation:** For the sharpest cutout silhouettes, pixel-locked 4-tier masks, hard-mask surgical background inpainting, and lossless `2K`/`4K`/`8K` upscaling, we strongly recommend using **Google Gemini Nano Banana 3 (`gemini-nano-banana-3`)** (supported natively via the Antigravity Plugin or official Gemini API BYOK).

---

## Live Zero-Key Online Demo (GitHub Pages)

> **▶ [Launch BananaTCG Interactive 3D Playground (No API Key Required)](https://aoxzh.github.io/bananatcg/)**
>
> **100% Pure Frontend · Zero Server · Zero Privacy / Key Collection:** The GitHub Pages demo is a static client-side WebGL app with **no backend server, no analytics/tracking, no image uploads, and zero API key logging or storage**. Every card you drop, custom card back you trim, and `.html` / 3D `.gif` you export runs strictly inside your own browser memory and never leaves your device.

---

## 30s Launch Promo Video & Visual Showcase

<div align="center">

<a href="./assets/showcase/BananaTCG_Launch_Promo_30s.mp4">
  <img src="./assets/showcase/promo-preview.gif" width="820" alt="BananaTCG 30s Launch Promo Preview — 3D Tactile Paper-Relief Shadowbox TCG Cards" />
</a>

<p>
  <strong>▶ <a href="./assets/showcase/BananaTCG_Launch_Promo_30s.mp4">Watch / Download Full 30s HD Promo Video with Audio (1280×720 MP4)</a></strong>
  &nbsp;·&nbsp;
  <strong><a href="https://aoxzh.github.io/bananatcg/">Try Zero-Key Live Demo ↗</a></strong>
</p>

</div>

| Tactile 3D Paper-Cut Shadowbox | Lossless AI 4-Layer Architecture (`L0`–`L3`) |
| :---: | :---: |
| ![Tactile 3D Paper Relief](./assets/showcase/hero-paper-relief.png) | ![Exploded 4-Layer Paper Stack](./assets/showcase/exploded-4-layer-stack.png) |
| **Interactive Web Studio (EN / 中文 / 日本語)** | **Auto-Trimmed Real Card Back & 360° Flip** |
| ![BananaTCG Web Studio UI](./assets/showcase/studio-workbench.png) | ![Custom Card Back 360 Flip](./assets/showcase/card-back-360-flip.png) |

<p align="center">
  <img src="./assets/showcase/four-card-showcase.png" width="820" alt="Four-Card Synchronized 3D Paper-Relief Showcase and One-Click HTML/GIF Export" />
</p>

---

## Why BananaTCG? Approach Comparison

Standard 2D character illustrations are relatively forgiving in 2.5D shaders. Real **Trading Card Game (TCG)** cards combine razor-sharp effect text, DP/HP/Play-Cost badges, metallic borders, overlapping characters, and pop-out artwork. BananaTCG is engineered specifically around TCG print fidelity:

| Capability | Flat 2D Scan | Depth-Map 2.5D Warping | Full-Image AI Redraw | **BananaTCG Paper-Relief (Default)** |
| :--- | :---: | :---: | :---: | :---: |
| **Original Ink & Face Fidelity** | 100% | Warps near depth edges | Alters faces & brushwork | **100% original card pixels preserved** |
| **Card Effect Text & Stat Badges** | Sharp | Stretches/tears at steep angles | Frequently garbled | **Front-pinned at `z = 0` — razor-sharp, never clipped** |
| **Physical Shadowbox Depth** | None | Continuous rubbery relief | Simulated 2D shading | **4 discrete 350gsm cut-paper layers + soft drop shadows** |
| **Custom Card Back & 360° Flip** | Single side | Usually front-only | Single side | **Auto white-margin trim + 8 collector backs + 360° flip** |
| **Portable Offline Sharing** | Static image | Requires runtime server | Static image | **Single-file offline `.html`, pure-TS 3D `.gif`, `.tcg3d.zip`** |
| **Browser Runtime Dependencies** | — | Often Three.js / heavy bundle | — | **Zero-dependency `<banana-tcg>` WebGL 1.0 Web Component** |

---

## Architecture: Lossless AI Paper-Cut Shadowbox Pipeline

```mermaid
flowchart LR
    A["Original Flat TCG Card PNG"] --> B["Gemini Nano Banana 3\n4-Color Pixel-Locked Cutout Mask"]
    A --> C["Gemini Nano Banana 3\nRecessed Clean Background (L0)"]
    A --> D["Exact Original Pixel Slicer\n(Node.js + Sharp)"]
    B --> D
    C --> E["4-Layer Front-Pinned Stack\nL0 BG · L1 Mid · L2 Hero · L3 Pinned Frame"]
    D --> E
    F["Optional Custom Card Back\n(Auto White-Margin Trim)"] --> G["Zero-Dep WebGL 1.0\n<banana-tcg> Engine"]
    E --> G
    G --> H["Interactive 3D Studio\n& Antigravity Side Pane"]
    G --> I["One-Click Exports\n.HTML · 3D .GIF · WebM · .tcg3d.zip"]
```

### Three Built-In 3D Rendering Modes & Full Nano Banana 3 (`v1beta`) Capabilities
1. **Mode 1 · Lossless Paper-Cut Shadowbox (`paper-relief`, Default)**: Uses Nano Banana 3 (`thinking_level: "high"`, lossless `image/png`) to generate a pixel-locked 4-color die-cut stencil, converts it into a matching-dimension binary occlusion mask, and runs **Nano Banana 3 `v1beta` Hard Mask-Based Editing** (`ImageContent.annotations` `base_image` + `mask`) to surgically inpaint ONLY behind occluded silhouettes while preserving 100% of visible background pixels untouched. Node.js then slices **100% original card pixels** into 4 front-pinned layers with 10-slice warm-ivory 350gsm cut-paper edges (`paperThick`), 9-tap soft shadows, matte cotton paper grain, and optional **24K Gold Foil Accent (`paper-gold`)**.
2. **Mode A · 1-Shot G-Buffer POM (`gbuffer`)**: Extracts a pixel-aligned 2×2 dense visual perception G-Buffer (`Albedo` + `Depth` + `OpenGL Normal` + `Subject/Foil Mask`) with `thinking_level: "high"`, **TCG Text-Plane Pinning**, Edge-NCC auto-alignment, and `--albedo` lossless grafting.
3. **Mode B · True Multi-Layer Pop-Out Diorama (`diorama`)**: Uses Nano Banana 3's **1-Call Full-Canvas Layer Decomposition** (`background: "auto"`, `mime_type: "image/png"`, `thinking_level: "high"`, opaque Layer 0 + transparent RGBA foreground layers) with real-time WebGL perspective and an **Exploded Stack X-Ray Inspector**.
4. **Native 2K/4K/8K `upscale`, `svg_layering` & Gemini 4 Hydrogen Vision Planning**: Remaster low-resolution card scans via Nano Banana 3 image-only direct upscaling (`2K`/`4K`/`8K`), extract editable layered `<svg>` vectors (`task: "svg_layering"`), refine iterations via `previous_interaction_id`, and automatically plan card layers with **`gemini-4-hydrogen`** — or drop any PNG directly into the browser for **Zero-API Instant Local Preview**.

### Collector Craft, Custom Backs & Portable Exports
- **Tactile Finishes**: Pure 350gsm Paper-Cut Relief (`paper-relief`), Paper + 24K Gold Accent (`paper-gold`), plus optional restrained collector finishes (`sar-etch`, `dtcg-sp`, `opcg-manga`, `cosmos`, `gold`, `prism`, `pbr`).
- **First-Class Custom Card Back Upload**: Upload any real TCG card back scan or PNG — outer white margins are automatically trimmed flush to the border (`trimCardMarginsToPng` / browser trimmer). Includes 8 copyright-safe built-in SVG collector backs and full **360° physical flip & orbit**.
- **6 Collector Display Cases** *(Default: `none` — pure unobstructed card with warm cardstock edge)*: `none`, `onetouch` (magnetic acrylic), `extended` (Nano Banana 3 real Extended-Art outpainted frame), `ars` (bottom metal nameplate), `bgs-black`, and `psa`.
- **One-Click Zero-Server Exports**:
  - **Standalone Offline `.html`**: Self-contained single HTML file with embedded assets and WebGL viewer — double-click in any browser with zero server or internet required.
  - **True-3D Animated `.gif`**: Pure-TypeScript `gifenc` renderer (zero FFmpeg required) supporting both **3D Showcase Tilt** and **360° Front-to-Back Flip**.
  - **60fps `.webm` Video** & **Portable `.tcg3d.zip`** project archive.
- **Trilingual UI (`EN / 中文 / 日本語`)**: Instant language toggle across the Web Studio and embedded viewers.

---

## Quick Start: Two Ways to Use BananaTCG

### Option 1: Antigravity Plugin (Zero Extra API Key)

Install directly into your Antigravity plugins directory to unlock both the **`bananatcg` Agent Skill** (using Antigravity's built-in Nano Banana 3 `image-generator`) and the **BananaTCG 3D MCP App** (renders interactive 3D cards live inside Antigravity's side pane).

**Windows (PowerShell):**
```powershell
git clone https://github.com/aoxzh/bananatcg.git "$env:USERPROFILE\.gemini\config\plugins\bananatcg"
cd "$env:USERPROFILE\.gemini\config\plugins\bananatcg"
npm install
npm run build
```

**macOS / Linux:**
```bash
git clone https://github.com/aoxzh/bananatcg.git ~/.gemini/config/plugins/bananatcg
cd ~/.gemini/config/plugins/bananatcg
npm install
npm run build
```

Then drop any TCG card image into an Antigravity conversation and ask:
> *"Use bananatcg to turn this TCG card into a 3D paper-relief shadowbox"*

The agent automatically generates the 4-color cutout mask and recessed background via built-in `image-generator` (capped at ≤3 concurrent calls), slices the original card pixels in Node.js, and displays the interactive 3D card in the **BananaTCG 3D** side pane.

---

### Option 2: Standalone Mode Without Antigravity (BYOK Web Studio & CLI)

Use the full BananaTCG engine locally with your own **Google Gemini API Key** (`aistudio.google.com`) or any **OpenAI-compatible relay** (OpenRouter, custom endpoint), or explore immediately with **zero API key**:

```bash
git clone https://github.com/aoxzh/bananatcg.git
cd bananatcg
npm install
npm run build
cp .env.example .env   # Optional: set GEMINI_API_KEY, or configure in the Web UI
npm run studio
```

Open **`http://127.0.0.1:4390`** to launch the **BananaTCG 3D Studio**:
1. Inspect built-in 100% original demo cards immediately with **zero API key**.
2. Drag, drop, or `Ctrl+V` paste any TCG card PNG for instant local 3D preview.
3. Click **API Key (BYOK)** to enter a Gemini or OpenAI-compatible key (defaults to **session-only memory** — never persisted to disk unless opted in).
4. Upload an optional custom card back (white margins auto-trimmed), tune cut-paper thickness, parallax depth, shadow softness, or 24K gold foil, and export **`.html`**, **3D `.gif`**, **`.webm`**, or **`.tcg3d.zip`**.

#### Standalone CLI Commands
```bash
# Default Mode: Lossless 4-Layer Paper-Cut Shadowbox + v1beta Hard-Mask Surgical BG Inpaint + Custom Card Back
npx bananatcg render ./my-card.png --mode paper-relief --thinking high --image-size 2K --back-image ./my-back.png --title "My Card"

# Process pre-generated Nano Banana 3 cutout mask + recessed background locally
npx bananatcg process-paper-relief --input ./my-card.png --mask ./mask.png --bg ./bg.png --back-image ./my-back.png --out ./tasks/my-card --export-html

# Mode A: 1-Shot G-Buffer PBR Card (with Native 2K Upscale + Extended-Art Frame)
npx bananatcg render ./my-card.png --mode gbuffer --upscale --extended-art --foil dtcg-sp

# Mode B: Multi-Layer Pop-Out Diorama (Nano Banana 3 1-Call Full-Canvas Decomposition)
npx bananatcg render ./my-card.png --mode diorama --thinking high --foil sar-etch

# Standalone Nano Banana 3 Native 2K/4K/8K Direct Upscale, Editable Layered SVG, or Extended-Art Outpainting
npx bananatcg upscale ./lowres-scan.png --size 2K
npx bananatcg svg-layers ./my-card.png --size 2K --out ./my-card-layers.svg
npx bananatcg extended-art ./my-card.png --out ./extended_art.png

# Export single-file offline HTML or portable .tcg3d.zip archive
npx bananatcg export-html ./tasks/my-card --out ./my-card-3d.html
npx bananatcg pack ./tasks/my-card --out ./my-card.tcg3d.zip
```

---

## Embed `<banana-tcg>` in Any Web Page (Zero Dependencies)

Include the single compiled bundle (`dist/viewer/banana-tcg.js`, built from [`src/viewer/banana-tcg.ts`](./src/viewer/banana-tcg.ts)) in any HTML page — no Three.js, React, or runtime bundler required:

```html
<script type="module" src="./dist/viewer/banana-tcg.js"></script>

<banana-tcg
  manifest="./demos/solaria-seraphim/card.manifest.json"
  foil-mode="paper-relief"
  paper-thick="1.35"
  paper-grain="0.30"
  slab="none"
  back-style="obsidian-gold"
  gyro
  style="width: 360px;"
></banana-tcg>
```

---

## Technical Specifications

| Specification | Detail |
| :--- | :--- |
| **Language** | Strict TypeScript (`tsc --noEmit`, ESM, Node.js `>=20`) |
| **Rendering Engine** | Zero-dependency WebGL 1.0 Custom Element (`<banana-tcg>`) |
| **Default 3D Pipeline** | 4-Layer Front-Pinned Paper-Cut Shadowbox (`L0`–`L3`, 10-slice 350gsm matte edge extrusion, 9-tap soft drop shadow) |
| **AI Model Integration** | **Gemini Nano Banana 3 (`gemini-nano-banana-3`, recommended)** (`v1beta` `thinking_level`, hard-mask `image_metadata`, `2K`/`4K`/`8K` `upscale`, `svg_layering`, `previous_interaction_id`) + **Gemini 4 Hydrogen (`gemini-4-hydrogen`)** Vision Planner |
| **Export Formats** | Single-file offline `.html`, pure-TS 3D animated `.gif` (`gifenc`, showcase & 360° flip), 60fps `.webm`, `.tcg3d.zip` |
| **UI Localization** | English (`en`), Simplified Chinese (`zh`), Japanese (`ja`) |
| **License** | GNU AGPL-3.0 |

---

## Frequently Asked Questions (FAQ)

### How does BananaTCG keep TCG card artwork and fine effect text sharp?
BananaTCG's default `paper-relief` pipeline never asks an AI model to redraw visible faces or card text. Nano Banana 3 generates only a pixel-locked 4-color segmentation stencil and a clean recessed background behind occluded silhouettes. Node.js then slices **100% original pixels** from your source card and pins the frame/text layer (`L3`) flat at `z = 0` so typography, DP/HP badges, and borders remain crisp at every tilt angle.

### Which Trading Card Games (TCGs) are supported?
BananaTCG works with any standard or custom trading card image, including **Digimon Card Game (DTCG), Pokémon TCG (PTCG), One Piece Card Game (OPCG), Yu-Gi-Oh! (OCG/TCG), Magic: The Gathering (MTG), Disney Lorcana, Weiss Schwarz**, and original indie/fan art cards.

### Do I need Antigravity or a paid API key to try BananaTCG?
No. You can run `npm run studio` locally and explore built-in original 3D demo cards or drop any local card PNG for instant client-side 3D preview with **zero API key**. For full 4-layer AI paper-cut decomposition, either install BananaTCG as an **Antigravity Plugin** (uses Antigravity's built-in Nano Banana 3 without an extra key) or supply your own **Gemini / OpenAI-compatible API key (BYOK)**.

### Can I display the real card back when flipping 360°?
Yes. Upload any card back PNG/JPG in the Web Studio or pass `--back-image` in the CLI. BananaTCG automatically detects and trims white scanner padding flush to the card edge and maps it cleanly onto the rear face during 360° flips and exported 360° `.gif` / `.html` files.

### Can recipients view exported 3D cards without installing anything?
Yes. **Standalone `.html`** exports bundle the zero-dependency WebGL viewer and card layers into a single offline file that opens directly in Chrome, Edge, Safari, or Firefox. **3D `.gif`** exports render true-perspective animated GIFs directly in the browser (no FFmpeg required) for instant sharing on X/Twitter, Discord, Reddit, WeChat, or GitHub.

### Are copyrighted TCG card images stored in this GitHub repository?
No. All demo cards under [`demos/`](./demos/) are 100% original assets, and all built-in card backs are original vector artwork. Personal card collections belong in the permanently `.gitignore`d `local-samples/` directory, verified before every push with `npm run check:privacy`.

---

## Privacy, Security & Copyright Hygiene

- **Zero Hardcoded Local Paths**: `mcp_config.json` strictly uses `${PLUGIN_ROOT}` and `${PLUGIN_DATA}`.
- **Key Isolation**: API keys are redacted from error logs, never embedded into exported `.html` or `.tcg3d.zip` artifacts, and default to **session-only memory** in the Web Studio.
- **Automated Pre-Publish Audit**: Run `npm run check:privacy` before committing or pushing to verify no local paths, API secrets, `.env` files, or private copyrighted samples (`local-samples/`) are tracked.

---

## Project Structure

```text
bananatcg/
├── plugin.json                     # Antigravity plugin manifest
├── mcp_config.json                 # Antigravity MCP App config (${PLUGIN_ROOT})
├── tsconfig.json                   # Strict TypeScript configuration
├── assets/logo.svg                 # Plugin vector emblem
├── skills/bananatcg/               # Antigravity Agent Skill & TCG prompt references
├── src/
│   ├── core/                       # Types, TCG prompts, Nano Banana 3 client, Paper-Relief/G-Buffer/Diorama processors, exporter
│   ├── viewer/                     # Zero-dep WebGL <banana-tcg> component, GLSL shaders, gifenc 3D GIF & HTML exporters
│   ├── i18n/                       # Trilingual translations (EN / 中文 / 日本語)
│   ├── mcp-server/                 # Antigravity MCP App server & interactive side-pane UI
│   ├── server/                     # Pure Node HTTP + SSE backend for Web Studio
│   ├── studio/                     # Standalone BYOK Web Studio UI
│   └── cli/                        # Standalone CLI entrypoint
├── demos/                          # 100% original built-in demo cards
├── scripts/
│   ├── build.mjs                   # Unified esbuild TypeScript -> dist/ compiler
│   └── check-privacy.mjs           # Automated pre-publish privacy & secret scanner
└── tests/core.test.ts              # Strict TypeScript unit tests
```

---

## Follow & Community

Built by **[@aoxzh](https://x.com/aoxzh)** — if you enjoy BananaTCG, star the repository and follow on X for more AI × creative coding tools, Antigravity plugins, and 3D TCG experiments:

[![Follow @aoxzh on X](https://img.shields.io/badge/Follow_%40aoxzh_on_X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/aoxzh)

---

## Inspiration & Acknowledgments

BananaTCG unifies and extends ideas from three open-source MIT projects:
- [`BlacksoilShi/banana-relight-card`](https://github.com/BlacksoilShi/banana-relight-card) — Single-image 2×2 G-Buffer prompts, Edge-NCC anti-tear calibration, and zero-dependency WebGL POM relighting
- [`maobao-ai/banana3-25d-parallax`](https://github.com/maobao-ai/banana3-25d-parallax) — Native 4-channel RGBA Nano Banana 3 multi-layer decomposition & rate-safe concurrency workflow
- [`haskaomni/koma-rig`](https://github.com/haskaomni/koma-rig) — Multi-provider BYOK Gemini / OpenAI-compatible relay adapter & collector workbench UX
- Promo video music: *"Cat Walk"* by Arulo via [Mixkit Free Stock Music](https://mixkit.co/free-stock-music/) (royalty-free license)

## License

GNU AGPL-3.0 — see [`LICENSE`](./LICENSE).
