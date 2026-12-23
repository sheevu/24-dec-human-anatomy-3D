# Lab Explorer and anatomy atlas

For education only — not for clinical/diagnostic use.

## Start

Run `npm run build` and `npm start` from the repository root. Open http://127.0.0.1:3000/ or http://127.0.0.1:3000/?atlas. See README.md for Vercel setup.

## Implementation

The original web client is static JavaScript using Three.js r147. Its ten GLB system files, mesh identifiers, Flutter bridge, learning storage, quiz engine, study content and local report handling remain in place. The lab and atlas are separate views. Changing pages discards an open report. No report upload service or new runtime dependency was introduced. See LAB-EXPLORER.md for report parsing constraints.

The 12 registered Z-Anatomy surfaces from sheevu/human-anatomy-3d increase their combined geometry from 9,248 to 21,690 triangles. The 3 edited files grew by approximately 0.50 MiB in total. The package retains original buffers for compatibility, and the viewer uses the updated primitives. See LICENSE-SHEEVU.md. The named visceral export is preferable to the donor's generic organ files because its manifest documents origins and a shared coordinate frame. Other donor meshes with fewer triangles were not substituted.

The lab starts with five model files totaling approximately 18 MiB. Selecting Brain loads the existing nervous-system file on demand, approximately 7.6 MiB. The full atlas has about 43 MiB of model data. The catalog groups existing urogenital meshes for endocrine, reproductive and urinary exploration. No artificial surface geometry, fat layer or microscopic tissue was added. Detail settings change pixel density and desktop atlas shadows, not mesh topology. Auto can reduce pixel density under sustained load. The renderer uses on-demand frames and shared materials with lighter shaders on mobile or software rendering. The lab uses a translucent Fresnel silhouette, tissue roughness variation and view-dependent edges. Hologram displays actual mesh edges. X-ray is a teaching preset. Contrast is not a measurement.

## Manual verification procedure

- Start on a wide screen and at phone width. Drag, right-drag, scroll over a landmark, pinch and two-finger pan. Choose Front, Left, Right, Top, Back and Full body under View. Check reset, F presentation, Escape, V controls, fullscreen if available and Save 3D image. The image is a transparent canvas capture without UI or report labels.
- Open a sample report, check and confirm rows, inspect the liver from a result and then clear the report. Check the reference interval and unassigned rows. Run node tool/test_lab_report.cjs in the source checkout for parser tests.
- In Lab explorer choose each organ. Tap a mesh or label, adjust opacity, isolate, move Section, restore the whole organ, then return to body overview. Repeat for a tiny vessel and a brain structure. Verify zoom, labels and interaction on a phone.
- In View choose each guided tour. Check the caption, pause, resume, scrub, previous, next, drag takeover and exit. Confirm each step selects real geometry. The brain and airway tours end at modeled structures. Use a pulse highlight with a loaded system and turn it off. This is a visual cue, not a physiological animation.
- In Anatomy atlas open Browse structures, select each group and press Solo system. Inspect individual entries. Check the eye toggles, the system opacity control, fascia, peel and reversible separation. Search liver, livr, pancreas, trachea, kidney, hippocampus and left ventricle. Use the navigator for group names such as Heart or Brain.
- Check each anatomical plane and independent slider. Turn on clipping for all three axes, then disable the planes. Hide, undo, pin, isolate, fade and restore. Open Study and test both the pinpoint and multiple-choice quiz. Quiz content and legacy study material retain upstream Turkish and Latin.
- Verify that clearing a report removes displayed results. Use a non-sensitive synthetic report to test OCR. Do not rely on extraction without checking the original document.

## Limits

Only the original male reference is available. There is no sex switch, clinical scan reconstruction, validated tissue motion, simulated pathology, true blood-flow model, navigable lumen, audio, AR or VR. No source for clinically verified female geometry or validated motion rigs was identified. The app has no hardware performance guarantee. The WebGL path uses anti-aliasing, procedural studio lighting and existing clipping surfaces. It does not implement WebGPU, HDR photography, SSAO, bloom, depth-of-field, capped cuts, a geometric LOD chain, true subsurface scattering or microscopic anatomy. Some labels project approximate structure centers and can be occluded. Separate and peel are model exploration tools, not clinical sections. The atlas retains its existing dissection and study card placement. Test on target hardware before teaching or public deployment.

## Verification record

Headless Chromium with software WebGL was used. The system browser exposed 12 nonempty groups, including 10 endocrine, 6 urinary and 14 reproductive entries. All 10 GLBs loaded. Each group was activated individually, and the three plane controls produced three active clipping planes together. A multiple-choice response and a click on a skeletal mesh both produced feedback. Tests checked the 47% opacity setting and the previously verified reversible group separation. Search matched a misspelled liver query. Browser tests also checked the 10 original lab groups, the additional brain view, pause and step controls and all 21 target lookups across the four tours, including the pulmonary valve leaflet and nasal lining.

A 390 × 844 touch-emulated browser opened the sample review, produced five linked result callouts, switched to wireframe and exercised pointer rotation and mouse-wheel input. The existing report tests passed. Synthetic PDF, CSV and image import were tested in the earlier build. OCR made a unit error on one sample. Review is required. Some concurrent software-rendered runs timed out. Separate reruns completed. No 50–60 FPS result is asserted.

The manual procedure is not a certification of every combination. Physical phones, simultaneous multitouch, keyboard-only navigation through every dialog, all 2,903 individual selections, native fullscreen and the downloaded screenshot file were not exhaustively verified. No male/female switch or physiological animation is available to test.
