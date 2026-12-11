# BananaTCG Prompt Playbook (Gemini Nano Banana 3)

## Mode A — TCG-Aware 2×2 G-Buffer Extraction (1 Shot)

Attach the user's flat TCG card image and use `2:3` portrait aspect ratio:

```text
Using the attached reference TCG card ([CARD_TITLE]), generate a single high-resolution 2x2 technical G-Buffer extraction sheet (aspect ratio 2:3 portrait).

CRITICAL LAYOUT & ALIGNMENT RULES:
- Exact 2x2 grid splitting the full image into 4 mathematically equal quadrants (each exactly 50% width x 50% height).
- EDGE-TO-EDGE seamless quadrants: ZERO white margins, ZERO outer borders, ZERO dividing lines or black gutters between quadrants, ZERO extra labels, ZERO annotations, ZERO watermarks.
- PIXEL-PERFECT ALIGNMENT: All four quadrants must match the exact composition, camera angle, framing, silhouette, character pose, and card layout of the reference card down to every pixel.
- TCG TEXT & FRAME PINNING: Treat all card frames, stat badges, cost icons, name banners, and effect text overlays as a crisp, flat embossed upper glass/foil plane (uniform bright gray #C8C8C8 in Depth, crisp beveled embossed relief in Normal, and bright white #FFFFFF in Foil Mask where metallic/gold) so text never warps like rubber during 3D parallax.

EXACT 4 QUADRANTS:
- TOP-LEFT QUADRANT (RGB Albedo): Faithful pixel-exact copy of the attached reference trading card with balanced illumination.
- TOP-RIGHT QUADRANT (Metric Depth Map): Strictly PURE GRAYSCALE depth map aligned pixel-for-pixel with Top-Left (R=G=B, zero color tint). Closest foreground protruding elements (hands, weapons, energy blasts, foreground feathers/petals) = pure bright white (#FFFFFF); main hero character head/torso/armor = bright light gray (#D8D8D8 to #989898); midground secondary subjects/auras = medium gray (#606060 to #484848); distant background sky/environment = near black (#0A0A0A). Smooth continuous volumetric transitions with zero noise or grain.
- BOTTOM-LEFT QUADRANT (OpenGL Tangent-Space 3D Normal Map): Classic OpenGL tangent-space RGB normal map aligned pixel-for-pixel with Top-Left. Flat neutral surface = lavender-blue (#8080FF); right-facing bevels = pink-red (+X); left-facing bevels = cyan-blue (-X); upward-facing slopes = bright green-cyan (+Y); downward-facing slopes = magenta-purple (-Y). Crisp sculptural 3D relief carving every armor edge, feather, weapon ridge, energy ring, gemstone facet, and embossed card badge. Pure tangent-space normals only, NO baked shadows or albedo colors.
- BOTTOM-RIGHT QUADRANT (Subject & Foil Mask): Strictly PURE BLACK-AND-WHITE segmentation and foil priority mask aligned pixel-for-pixel with Top-Left. Main hero subject, close foreground props, and high-priority foil areas ([FOIL_FOCUS]) = crisp bright white (#FFFFFF); secondary metallic accents = light gray (#B0B0B0); deep background = pure jet black (#000000). Clean sharp silhouette edges.
```

---

## Mode B — Multi-Plane Pop-Out TCG Diorama (3–5 Native RGBA Layers)

Dynamically pick **3 to 5 layers** based on the card's actual depth structure:

1. **`L1_bg` (Opaque, `z = -0.18`)**: Distant sky/backdrop/environment with **ALL characters, effects, borders, badges, and text completely removed and seamlessly inpainted**.
2. **`L2_mid` (Optional Native RGBA, `z = -0.05`)**: Secondary flanking characters, energy rings, ribbons, or distant wings behind the hero.
3. **`L3_hero` (Native RGBA, `z = +0.05`)**: Main foreground hero character/monster cleanly isolated, **reconstructing any torso/armor areas previously obscured by floating card effect text**.
4. **`L4_hud` (Native RGBA, `z = +0.085`, `pinFlat: true`)**: ONLY the card frame, cost/DP/HP badges, name banner, keyword pills, and effect text kept razor-sharp on transparent alpha.
5. **`L5_popout` (Optional Native RGBA, `z = +0.135`, `popout: true`)**: Extreme foreshortened foreground hand, weapon tip, or energy arrow placed **in front of** the HUD plane for true break-the-frame TCG pop-out!

### Mandatory Native RGBA Invariants
- Never ask for green screen (`#00FF00`) or solid-color fallback.
- Always state: `Output a PNG with a 100% true transparent alpha background (native 4-channel RGBA PNG: NO solid color fill, NO white background, NO black background, NO green screen, NO checkerboard pattern).`
- Always state: `Preserve the EXACT original framing, camera perspective, scale, brushwork, lighting, and exact pixel coordinates—do not crop, zoom, pan, rotate, add borders, or shift any element.`
