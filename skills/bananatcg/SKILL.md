---
name: bananatcg
description: >-
  Converts any uploaded flat TCG trading card (Digimon, Pokemon, Yu-Gi-Oh!, MTG,
  One Piece, Lorcana, or original art) into an interactive 3D parallax, physically
  relit, holographic pop-out slab using Antigravity's built-in Nano Banana 3
  (`image-generator`) or standalone Gemini API. Supports Mode A (1-shot 2x2 G-Buffer
  with TCG text-plane pinning) and Mode B (3-5 native RGBA pop-out diorama layers),
  calibrates via zero-Python Node.js scripts, previews live in the BananaTCG 3D MCP App
  side pane, and exports single-file offline HTML or .tcg3d.zip archives.
---

# BananaTCG — Flat TCG Card to Interactive 3D Holographic Slab

Transform any flat trading card image into a museum-grade 3D holographic slab directly inside Antigravity (using built-in `image-generator`, no extra API key required) or via standalone Gemini API.

*(Below, `<PLUGIN_ROOT>` refers to the directory containing `plugin.json` — two levels above this `SKILL.md`.)*

## Choosing the Right Mode

| Mode | AI Calls | Best For | Key Advantage |
| :--- | :---: | :--- | :--- |
| **`paper-relief`** (Mode 1 · **Default / Recommended**) | **2** | Authentic handmade Japanese 3D Shadowbox (纸质浮雕 / シャドーボックス) with **zero AI distortion** | Cuts 100% original card pixels using a 4-color pixel-locked stencil + clean recessed BG — zero garbled text, zero altered faces, real 350gsm matte white-ivory cut-paper edges & soft inter-layer shadows! |
| **`gbuffer`** (Mode A · Fast) | **1** | Quick 1-shot 3D depth relief & optional subtle holo foil | Ultra-fast 1 call; `--albedo` keeps original card pixels sharp |
| **`diorama`** (Mode B · Pop-Out) | **3–5** *(≤3 concurrent)* | Break-the-frame pop-out weapons/hands & independent layer motion | Full native 4-channel RGBA layers with optional animated bobbing |

Default to **`paper-relief`** (authentic zero-distortion matte paper-cut shadowbox relief!) unless the user specifically asks for 1-shot `gbuffer` or multi-layer animated `diorama`.

---

## End-to-End Antigravity Workflow

### Step 1 — Inspect the TCG Card & Create a Task Folder
1. Visually inspect the user's card image and note:
   - Card title & game aesthetic (full-art borderless, bordered frame, dual-color SEC bar, etc.)
   - Floating text / stat badges / DP / HP overlays
   - Foreground protruding elements (weapons, claws, hands, energy beams) vs. midground aura/characters vs. background
   - Ideal collector finish: `prism` (Rainbow), `cosmos` (Starlight), `gold` (Etched Gold), `sec-dual` (Split Secret Rare), or `pbr` (Pure Physical)
   - Ideal atmospheric FX: `stars`, `feathers`, `embers`, `sparks`, or `none`
2. Create an isolated task directory inside `./tasks/YYYYMMDD_HHMMSS_<slug>/` (never write inside `<PLUGIN_ROOT>`).

### Step 2 — Save `prompts.md` & `prompts.json` Upfront (Mandatory)
Read [tcg-prompts.md](./references/tcg-prompts.md) and write both `prompts.md` and `prompts.json` inside the task folder **before** invoking `image-generator`. That way, if quota (`429`/`503`) interrupts generation, the user can seamlessly finish remaining layers on Gemini Web / AI Studio and drop them into the task folder.

### Step 3 — Generate Assets with Antigravity `image-generator` (Nano Banana 3)

#### If Mode A (`gbuffer` — 1 Call)
- Invoke `image-generator` (`TypeName: "image-generator"`) passing the user's card as reference image, aspect ratio `2:3`, and the **TCG 2×2 G-Buffer Extraction Prompt** from [tcg-prompts.md](./references/tcg-prompts.md).
- Save the generated image as `<task_dir>/raw_sheet_2x2.png`.

#### If Mode B (`diorama` — 3 to 5 Native RGBA Layers)
- **STRICT CONCURRENCY CAP — MAX 3 CONCURRENT `image-generator` CALLS**:
  - Split layers into sequential batches of at most 3 and wait for each batch to finish before starting the next.
- **CRITICAL RGBA RULE**:
  - NEVER mention green screen (`#00FF00`) or solid-color fallback!
  - Request `100% true transparent alpha background (native 4-channel RGBA PNG, no solid fill, no white/black background, no checkerboard)` for `L2..LN`.
  - Keep `L1_bg` opaque with ALL characters, props, and card UI/text completely removed and seamlessly inpainted.
  - Keep `L_hud` razor-sharp with ONLY borders, badges, cost icons, name bar, and effect text on transparent alpha.
- **Fail-Fast on Quota**: If any call returns `429 RESOURCE_EXHAUSTED` or `503 UNAVAILABLE`, stop immediately, save completed layers, and point the user to `<task_dir>/prompts.md`.

### Step 4 — Calibrate, Verify & Export (Zero-Python Node.js CLI)

#### Mode 1 (`paper-relief` — Default Lossless Paper Shadowbox)
Generate the pixel-aligned 4-color cutout stencil (`#000000` BG, `#0000FF` Mid, `#00FF00` Hero, `#FF0000` Front HUD/Badges/Text) as `<task_dir>/raw_paper_mask.png` and clean recessed background as `<task_dir>/raw_recessed_bg.png` (2 parallel calls), then cut 100% original pixels via:
```bash
node "<PLUGIN_ROOT>/dist/cli/bananatcg.mjs" process-paper-relief \
  --input "<path-to-original-card>" \
  --mask "<task_dir>/raw_paper_mask.png" \
  --bg "<task_dir>/raw_recessed_bg.png" \
  --out "<task_dir>" \
  --title "<Card Title>" \
  --export-html
```
*(Optional: pass `--back-image "<path-to-card-back>"` — white outer scan borders are automatically trimmed flush!)*

#### Mode A (`gbuffer`)
```bash
node "<PLUGIN_ROOT>/dist/cli/bananatcg.mjs" process-gbuffer \
  --input "<task_dir>/raw_sheet_2x2.png" \
  --albedo "<path-to-original-card>" \
  --out "<task_dir>" \
  --title "<Card Title>" \
  --foil "<sar-etch|dtcg-sp|opcg-manga|cosmos|gold|prism|pbr>" \
  --export-html
```
*(Optional: pass `--back-image "<path-to-card-back>"` if the user uploaded a real card back, and `--extended-art "<path-to-extended-art>"` if you generated a Nano Banana 3 Extended-Art acrylic border!)*
Check `<task_dir>/card.manifest.json` (`calibration.normalPolarity`) and visually inspect `<task_dir>/_verify_alignment.png` to confirm zero silhouette ghosting.

#### Mode B (`diorama`)
Save extracted layers as `<task_dir>/raw_layers/L1_bg.png`, `L2_mid.png`, `L3_hero.png`, `L4_hud.png` (etc.), then run:
```bash
node "<PLUGIN_ROOT>/dist/cli/bananatcg.mjs" process-diorama \
  --plan "<task_dir>/prompts.json" \
  --layers-dir "<task_dir>/raw_layers" \
  --original "<path-to-original-card>" \
  --out "<task_dir>" \
  --export-html
```
Visually inspect `<task_dir>/qa_layers_composite.png` and check `card.manifest.json` (`qa.hasGenuineTransparency`) to verify every non-background layer has true alpha transparency and clean painter's order.

### Step 5 — Open Live 3D Preview in the BananaTCG MCP App
Call the MCP tool `preview_card` (on server `bananatcg_viewer`) passing:
```json
{
  "cardDir": "<absolute-path-to-task-dir>",
  "title": "<Card Title>"
}
```
This opens the interactive WebGL `<banana-tcg>` card viewer right inside Antigravity's side pane (`aux_pane`) so the user can drag-to-orbit 360°, toggle Acrylic Grading Slab (`graded`/`obsidian`), cycle holographic finishes, play the 2D→3D awakening wave, record a 60fps WebM turnaround, or export a single-file offline `showcase.html`!

---

## Standalone Usage (Users Without Antigravity)
Users without Antigravity can run the exact same pipeline using their own Gemini API key (`GEMINI_API_KEY`) or OpenAI-compatible relay via:
- **Web Studio**: `npm run studio` (opens local BYOK workbench at `http://localhost:4390`)
- **CLI**: `npx bananatcg render ./my-card.png --mode gbuffer|diorama`
