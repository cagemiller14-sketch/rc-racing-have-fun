# RC Rush — Asset Sources & Licenses

This file tracks provenance and licensing for all assets in `assets/` and runtime-generated media.

## 1. Procedural / First-Party Assets (RC Rush Original)
- **3D Vehicles (`js/cars.js`), Tracks (`js/world.js`, `js/places.js`), Garage (`js/garage.js`), Prizes (`js/prize.js`), VFX (`js/fx.js`, `js/weather.js`):** Procedurally generated in Three.js at runtime.
- **Audio (`js/audio.js`, `js/weather.js`):** 100% synthesized at runtime via Web Audio API; no third-party audio samples.
- **UI Icons & Brand SVG (`index.html`, `assets/ui/favicon.svg`, `icon-*.png`, `apple-touch-icon.png`):** Original RC Rush UI assets.
- **Shop & Crate Renders (`assets/ui/*.webp`):** Rendered from RC Rush's own procedural 3D models.

## 2. Third-Party Assets
- **Driver / Crowd Avatars (`assets/people/`):**
  - Source: [Microsoft Rocketbox Avatars](https://github.com/microsoft/Microsoft-Rocketbox) (simplified, posed, and repacked for RC Rush).
  - License: **MIT License** — full license text preserved in `assets/people/LICENSE.txt`.

## 3. Texture, Nature & Sky Asset Checklist (Owner Verification)
The following folders contain static `.webp` image textures. Before any commercial/app-store distribution, verify each file's original download source/license (e.g., CC0 / Poly Haven / AmbientCG / custom photo):
- `assets/tex/` (26 files): Ground, dirt, asphalt, grass, wood, metal, and track surface textures.
- `assets/nature/` (62 files): Trees, palms, bushes, dry brush, and foliage billboards + normal/specular maps.
- `assets/sky/` (9 files): Skybox / equirectangular environment plates.
