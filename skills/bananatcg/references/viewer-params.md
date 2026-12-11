# `<banana-tcg>` Attributes, Presets & Manifest Reference

## HTML Attributes

| Attribute | Values / Range | Default | Description |
| :--- | :--- | :--- | :--- |
| `src` | URL / Data URI | — | Load a 2×2 G-Buffer PNG sheet (Mode A) |
| `manifest` | URL | — | Load a `card.manifest.json` (auto-switches G-Buffer or Diorama mode) |
| `flat-src` | URL / Data URI | — | Zero-API-key instant local emboss preview from any plain flat TCG PNG |
| `foil-mode` | `sar-etch \| dtcg-sp \| opcg-manga \| cosmos \| gold \| prism \| pbr` | `sar-etch` | Authentic TCG collector finish (PTCG SAR, DTCG SP, OPCG Manga, Cosmos Swirl, etc.) |
| `etch` | `0.0` – `1.5` | `0.85` | Tactile contour-following fingerprint relief groove depth (レリーフ / 指纹压纹) |
| `foil` | `0.0` – `1.6` | `0.88` | Holographic foil intensity |
| `depth` | `0.0` – `0.14` | `0.068` | POM depth amplitude (G-Buffer mode) |
| `normal-scale` | `0.0` – `2.2` | `1.32` | Surface relief sharpness |
| `metallic` | `0.0` – `1.5` | `0.92` | Cook-Torrance GGX metallic specular boost |
| `shadow` | `0.0` – `1.0` | `0.58` | Heightfield / inter-layer cast shadow strength |
| `slab` | `none \| onetouch \| ars \| bgs-black \| psa \| extended` | `none` | Collector display case (default `none` = pure unobstructed card) |
| `slab-grade` | string | `10` | Grade number shown on labeled slabs (`ars`, `bgs-black`, `psa`) |
| `slab-title` | string | card title | Engraved title on labeled slabs |
| `slab-set` | string | `COLLECTOR ARCHIVE` | Engraved subtitle on labeled slabs |
| `back-style` | `dtcg-main \| dtcg-egg \| ptcg-jp \| ptcg-en \| opcg-nautical \| ygo-vortex \| mtg-pentagon \| banana-prism` | `dtcg-main` | Built-in copyright-safe TCG collector card backs |
| `back-src` | URL / Data URI | — | Custom user-uploaded real card back image (persisted in manifest / ZIP / HTML) |
| `fx` | `none \| stars \| feathers \| embers \| sparks` | `stars` | 3D parallax atmospheric particle overlay |
| `debug-mode` | `final \| albedo \| depth \| normal \| mask \| sheet2x2 \| clay \| exploded` | `final` | X-Ray & Clay inspection view |
| `spin-mode` | `none \| float \| turntable \| showcase` | `none` | Automatic motion preset |
| `gyro` | boolean attr | off | Mobile gyroscope tilt linkage |
