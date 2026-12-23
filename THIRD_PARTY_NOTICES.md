# Third Party Notices — 3D Anatomy Models & Libraries

This application bundles open-licensed 3D human anatomy models and JavaScript
rendering libraries. Keep this file (and the in-app **Lisanslar & Atıflar**
screen) intact whenever distributing the application.

---

## 1. Z-Anatomy — Unified 3D Human Anatomy Atlas (CC BY-SA 4.0)

Files: `assets/models/systems/skeletal.glb`, `joints.glb`, `muscular.glb`,
`cardiovascular.glb`, `lymphatic.glb`, `nervous.glb`, `respiratory.glb`,
`digestive.glb`, `urogenital.glb` (except kidneys — see Section 2).

- **Original Atlas:** Z-Anatomy — *The libre 3D atlas of anatomy*
  (https://www.z-anatomy.com/, https://github.com/Z-Anatomy/Models-of-human-anatomy)
- **WebGL-decimated system exports:** Derived from Z-Anatomy `Startup.blend` via
  `DrMuratAltun/anatomi-simulatoru` (CC BY-SA 4.0,
  https://github.com/DrMuratAltun/anatomi-simulatoru) — geometry decimated for
  real-time 60 FPS WebGL rendering; no trademarked brand marks or logos included.
- **License Hygiene (Non-Commercial Removal):** All upstream objects originating
  from non-commercial (`CC BY-NC` / `CC BY-NC-SA`) contributors in
  `Startup.blend` (University of Dundee Inner Ear meshes and Lissie Cowley
  Kidney meshes) are **automatically stripped** by `tool/sync_z_anatomy.mjs` and
  verified absent prior to bundling.
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (**CC BY-SA 4.0** — https://creativecommons.org/licenses/by-sa/4.0/).
  - Attribution required.
  - Commercial use permitted.
  - **ShareAlike:** Derivative works of these 3D model files must also be
    distributed under CC BY-SA 4.0 (or a compatible license).

---

## 2. BodyParts3D — Skin & Kidneys + Upstream Foundation (CC BY-SA 2.1 Japan)

Files: `assets/models/systems/integumentary.glb` (`Human skin`) and the `Left
kidney` / `Right kidney` meshes embedded in `assets/models/systems/urogenital.glb`,
as well as the foundational anatomical geometry underlying Z-Anatomy.

- **Attribution:** *BodyParts3D, © The Database Center for Life Science (DBCLS)*
  (https://lifesciencedb.jp/bp3d/)
- **License:** Creative Commons Attribution-ShareAlike 2.1 Japan
  (**CC BY-SA 2.1 JP** — https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en).

---

## 3. 3D Rendering Libraries (MIT / Apache-2.0)

Files in `assets/viewer/`:
- **three.js** (`three.min.js`, `OrbitControls.js`, `GLTFLoader.js`) — MIT License
  (https://github.com/mrdoob/three.js)
- **meshoptimizer** (`meshopt_decoder.js`) — MIT License
  (https://github.com/zeux/meshoptimizer)
- **Google Draco** (`draco_decoder.js`) — Apache License 2.0
  (https://github.com/google/draco)
