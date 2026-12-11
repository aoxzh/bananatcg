# BananaTCG Prompt Sheet — Chrono Astralis

- **Mode**: `diorama`
- **Generated**: 2026-12-11T11:46:19.675Z

## Mode B — Multi-Plane Pop-Out Diorama Layers

| # | Layer ID | Role | Z-Plane | Alpha | Foil Weight |
| :--- | :--- | :--- | ---: | :--- | ---: |
| 1 | `L1_bg` | background | -0.180 | Opaque | 0.92 |
| 2 | `L2_mid` | midground | -0.050 | Native RGBA | 0.9 |
| 3 | `L3_hero` | hero | 0.055 | Native RGBA | 0.56 |
| 4 | `L4_hud` | hud | 0.095 | Native RGBA | 0.8 |

### Layer 1: `L1_bg.png` (Cosmic Clocktower Sky)

```text
Using the attached reference TCG card (Chrono Astralis), extract Layer 1 (Cosmic Clocktower Sky) for a pixel-registered 3D parallax trading card diorama (aspect ratio 2:3 portrait).

STRICT PIXEL-LOCK INVARIANTS:
- Preserve the EXACT original framing, camera perspective, scale, brushwork, color palette, lighting, and exact pixel coordinates of the reference card.
- Do NOT crop, zoom, pan, rotate, re-pose, add borders, or shift any element by even a few pixels.
- Output a full-bleed opaque PNG filling 100% of the canvas edge-to-edge with no transparent holes, no borders, and no margins.

LAYER EXTRACTION & INPAINTING INSTRUCTIONS:
ONLY the distant midnight-violet cosmic clocktower observatory sky, nebula, stars, and glowing background astrolabe arcs. Completely REMOVE the spectral mechanical dragon, energy rings, the chronomancer character, hourglass, AND ALL card borders, cost/power badges, name banner, and effect text boxes. Seamlessly inpaint continuous starry nebula and observatory architecture across all removed regions.
```

### Layer 2: `L2_mid.png` (Spectral Mechanical Dragon & Rings)

```text
Using the attached reference TCG card (Chrono Astralis), extract Layer 2 (Spectral Mechanical Dragon & Rings) for a pixel-registered 3D parallax trading card diorama (aspect ratio 2:3 portrait).

STRICT PIXEL-LOCK INVARIANTS:
- Preserve the EXACT original framing, camera perspective, scale, brushwork, color palette, lighting, and exact pixel coordinates of the reference card.
- Do NOT crop, zoom, pan, rotate, re-pose, add borders, or shift any element by even a few pixels.
- Output a PNG with a 100% true transparent alpha background (native 4-channel RGBA PNG: NO solid color fill, NO white background, NO black background, NO green screen, NO checkerboard pattern).

LAYER EXTRACTION & INPAINTING INSTRUCTIONS:
ONLY the midground translucent sapphire-and-gold spectral mechanical dragon and its coiled glowing energy rings behind the chronomancer. Completely REMOVE the distant sky background, the foreground chronomancer character/hourglass, and ALL card UI/text/borders so everything outside the dragon and rings is 100% transparent alpha.
```

### Layer 3: `L3_hero.png` (Chronomancer & Golden Hourglass)

```text
Using the attached reference TCG card (Chrono Astralis), extract Layer 3 (Chronomancer & Golden Hourglass) for a pixel-registered 3D parallax trading card diorama (aspect ratio 2:3 portrait).

STRICT PIXEL-LOCK INVARIANTS:
- Preserve the EXACT original framing, camera perspective, scale, brushwork, color palette, lighting, and exact pixel coordinates of the reference card.
- Do NOT crop, zoom, pan, rotate, re-pose, add borders, or shift any element by even a few pixels.
- Output a PNG with a 100% true transparent alpha background (native 4-channel RGBA PNG: NO solid color fill, NO white background, NO black background, NO green screen, NO checkerboard pattern).

LAYER EXTRACTION & INPAINTING INSTRUCTIONS:
ONLY the foreground lavender-haired anime chronomancer in obsidian-and-gold coat, crystal monocle, outstretched armored gauntlet, and glowing golden hourglass, cleanly isolated (reconstruct any coat/torso parts behind overlaid card text). Completely REMOVE the background sky, the mechanical dragon, and ALL card borders, badges, banners, and text so everything outside the hero is 100% transparent alpha.
```

### Layer 4: `L4_hud.png` (Card Frame, Badges & Banner HUD)

```text
Using the attached reference TCG card (Chrono Astralis), extract Layer 4 (Card Frame, Badges & Banner HUD) for a pixel-registered 3D parallax trading card diorama (aspect ratio 2:3 portrait).

STRICT PIXEL-LOCK INVARIANTS:
- Preserve the EXACT original framing, camera perspective, scale, brushwork, color palette, lighting, and exact pixel coordinates of the reference card.
- Do NOT crop, zoom, pan, rotate, re-pose, add borders, or shift any element by even a few pixels.
- Output a PNG with a 100% true transparent alpha background (native 4-channel RGBA PNG: NO solid color fill, NO white background, NO black background, NO green screen, NO checkerboard pattern).

LAYER EXTRACTION & INPAINTING INSTRUCTIONS:
ONLY the trading card UI overlays: the outer engraved metallic frame corners, top-left crystal cost badge 6, top-right power badge 8500, split violet/gold CHRONO ASTRALIS name banner, and bottom effect text box, preserved razor-sharp at exact pixel positions. Completely REMOVE the character, hourglass, dragon, rings, and sky behind the UI so every non-UI pixel is 100% transparent alpha.
```
