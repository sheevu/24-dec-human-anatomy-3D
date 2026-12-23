# Human Almanac 3D · Lab explorer

Run `npm run build` and `npm start` from the repository root. Open http://127.0.0.1:3000/ or http://127.0.0.1:3000/?atlas. See README.md for Vercel setup.

## Review a report

1. Choose **Upload report**, drop a file on the upload area or open **Try a sample report**. On phones the bottom button opens the report drawer.
2. Compare every extracted row with the original. Correct the result, unit, reference interval and optional anatomy link. Remove spurious rows and add missing ones. Image recognition can change digits, punctuation and unit symbols.
3. Confirm your checks and choose **Visualize results**. Select a linked reading, organ or callout. Drag to rotate, pinch or scroll to zoom, and use **Isolate organ** for a close view. Return to **Body overview** for the whole map. Amber means outside the entered interval. Cyan is the default annotation color. Read the text status for each test.
4. **Review values** reopens the editor. **Clear report** removes the current report from the interface and releases its application references. Changing pages or reloading discards the report.

## Boundaries

The geometry is a general reference model. Color and opacity distinguish structures. Neither is a measurement of health. The map cannot locate damage, diagnose a disease, reconstruct patient anatomy or interpret imaging. Deep structures can project over nearer ones. Select a label to inspect its anatomy. Only a subset of structures is shown in Lab explorer. The original aligned meshes and catalog remain available in Anatomy atlas.

The parser accepts English text rows such as `ALT 58 U/L 7-45`. Supported inputs include text PDFs, image-only PDF pages, JPEG, PNG, CSV and TXT. Limits include 15 MB, 12 PDF pages, 500,000 extracted characters and 100 automatically imported rows. PDF text ordering varies. Hybrid scanned pages with selectable headers, unusual columns, scientific notation and multilingual reports may need manual entry or conversion to CSV. Unsupported tests may be skipped in unstructured text. Use the included CSV example for reliable column ordering. CSV rows without recognized associations remain unassigned. Unknown ranges, missing units and nonnumeric results are unrated. There is no unit conversion, population-specific range selection, diagnosis or urgency assessment. A clinician should interpret the original report.

## Technical notes

The upload workflow runs locally in browser memory. No file or result is sent to a report API or saved by this workflow to local storage. Libraries, workers and English OCR data are included locally and loaded on demand. The original atlas uses browser storage for study features. This is an educational prototype without clinical validation, jurisdictional compliance assessment, security certification or a physical-device performance benchmark.

The five visual references informed the blue silhouette shader, colored anatomy, leader lines, focused coronary and thoracic views, pelvic and kidney inspection and accompanying results panel. The app uses actual anatomy meshes, camera interpolation and surface-based detail anchors. It omits fabricated scans, time series, pathology, telemetry and physiological animations. The lab view loads five compressed model files totaling about 17 MiB. The source models do not contain authored animations or physiological rigs.

The original application and model notices are included in LICENSE, LICENSE-MODELS.md and THIRD_PARTY_NOTICES.md. See UPGRADE.md for the original atlas changes. The web extension uses Three.js r147 with local GLSL, PDF.js 5.4.624, Tesseract.js 6, the English fast data from @tesseract.js-data/eng, and Papa Parse. See vendor/ for license notices. The English model derives from the Tesseract trained data project (Apache 2.0). Inter and Lucide licenses accompany the web files.

## Inspect a structure

Choose a group in Lab explorer, then tap a visible structure or one of its callouts. The Explore parts menu also reaches structures hidden behind the surface. The camera moves closer and neighboring anatomy becomes translucent. Use Isolate part to hide the surroundings. Section sets a cutting plane facing the current camera. Drag the depth slider, then rotate to see the cut. Turn Section off and on again to align the plane to another viewpoint. Whole organ restores the group, and Body overview returns to the main view. These controls also work on a phone.

The listed parts reflect the supplied mesh boundaries. Some groups include nearby vessels and related anatomy, while others have only a single mesh. Clipping is an open cut through surfaces. It does not create new tissue, scan slices or microscopic detail. Lab results remain associated with the parent organ, even when a substructure is in focus. The full Anatomy atlas supports additional systems and automatically focuses on tapped structures outside the quiz.
