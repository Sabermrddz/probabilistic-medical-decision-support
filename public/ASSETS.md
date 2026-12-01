# Asset credits

## 3D human body — `public/models/body.glb`

- **Source model:** "CesiumMan" from the Khronos Group glTF Sample Assets.
  https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan
- **Author:** Cesium (Analytical Graphics, Inc.)
- **License:** Creative Commons Attribution 4.0 International (CC-BY 4.0) — https://creativecommons.org/licenses/by/4.0/
- **Changes made for MediBayes:** the walk animation and the 512×512 JPEG texture were removed, unused accessors were pruned,
  and the mesh was quantized and compressed with meshopt (`EXT_meshopt_compression`, `KHR_mesh_quantization`).
  File size went from 438 KB to 79 KB. The in-app look (glass shell, wireframe, glowing organs) is applied at runtime in
  `src/components/home/BodyScene.tsx`; the organ glows are procedural and are not part of the model.

## Fonts (bundled through npm, SIL Open Font License 1.1)

- Fraunces — Undercase Type (`@fontsource-variable/fraunces`)
- Inter — Rasmus Andersson (`@fontsource-variable/inter`)
- JetBrains Mono — JetBrains (`@fontsource-variable/jetbrains-mono`)

## Icons

All icons are custom SVGs drawn for this project (`src/components/icons.tsx`).
