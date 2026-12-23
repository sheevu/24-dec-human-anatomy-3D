# Human Almanac 3D · Web viewer upgrade

The project is based on [Human Almanac 3D](https://github.com/Ahmetreis4666/human-almanac-3d) at 59384e8. Its working browser dissection, ten aligned systems, study data and published model terms made it the strongest fit among the projects reviewed on [3d-anatomy](https://github.com/topics/3d-anatomy). [OpenAnato](https://github.com/hobby-programmer-5000/open-anato) offers more advanced joint articulation. [Bodymap](https://github.com/Lyrapower/bodymap) focuses on symptom recording.

## Run locally

Run `npm run build` and `npm start` from the repository root. Open http://127.0.0.1:3000/ or http://127.0.0.1:3000/?atlas. See README.md for Vercel setup.



## Explore

The opening view shows muscles and bones with fascia hidden. Select a system name to show it and adjust its opacity. Use the eye to hide it. For the upstream starting layers, enable Skeletal, Cardiovascular and Integumentary and hide Muscular. Use the camera menu for a full-body view. Drag to orbit, right-drag to pan and scroll to zoom. Tap a landmark or search by name. Use the right tools to isolate a structure, pin it, hide it or view sections. The separation control offsets entire visible systems sideways for comparison. Restore alignment before interpreting spatial relationships.

## Review

- public/index.html retains the existing viewer bridge, study screens and local storage. public/studio.js and public/studio.css adapt controls and layout for the web. Notes, explanations and quizzes retain upstream Turkish and Latin content.
- assets/viewer/viewer_app.js retains Three.js r147, compressed GLBs, identifiers, demand-based rendering, clipping and camera interpolation. Changes include tissue-specific materials, optional fascia visibility, directional shadows, cool rim lighting, camera presets, rotation speed, reversible separation and resolution controls. Software and mobile rendering use lighter material paths.
- Opening GLBs total 12.76 MiB versus 17.18 MiB previously. This excludes libraries, data and thumbnails. The gain comes from loading a different set of systems. Higher shadow resolution and physical materials cost GPU time. No 60 FPS guarantee.
- All ten source GLBs are unchanged. None contain rigging or authored animation clips. No anatomical shape changes, simulated physiology, new texture maps, dynamic mesh LOD, clinical validation or internal fly-throughs are claimed. Labels use projected mesh bounds and can be occluded. Use isolation to verify a selection. Educational use only.

## Credits

Original application copyright 2026 Ahmetreis4666, MIT. See LICENSE, LICENSE-MODELS.md and THIRD_PARTY_NOTICES.md. The ten new system PNG thumbnails are cropped camera renders of the corresponding Z-Anatomy and BodyParts3D / DBCLS models from this distribution. The renders are shared under CC BY-SA 4.0 with the same upstream attributions as the source models. Inter and Lucide licenses accompany their files.
